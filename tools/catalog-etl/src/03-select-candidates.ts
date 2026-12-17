import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import readline from "node:readline";
import { CATEGORY_MAPPINGS } from "./catalogConfig";

export interface SelectedCandidate {
    categorySlug: string;
    icecatCatId: string;
    productId: string;
    supplierId: string;
    supplierName: string;
    prodId: string;
    modelName: string;
    ean: string;
    updated: string;
    views: number;
    highPic: string;
}

const ROOT = path.resolve(__dirname, "../../..");
const INDEX_FILE = path.join(ROOT, "storage/icecat-raw/files.index.csv.gz");
const OUT_FILE = path.join(ROOT, "storage/candidates.json");

function parsePerCategoryArg(): number {
    const arg = process.argv.find((a) => a.startsWith("--per-category="));
    const value = arg ? Number(arg.split("=")[1]) : 1;
    if (!Number.isInteger(value) || value < 1 || value > 100) {
        throw new Error(
            "Invalid --per-category value (expected integer 1..100)",
        );
    }
    return value;
}

function modelFamilyKey(supplierId: string, modelName: string): string {
    const tokens = modelName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .trim()
        .split(/\s+/)
        .slice(0, 2);
    return `${supplierId}:${tokens.join("-")}`;
}

function col(
    cols: string[],
    idx: Record<string, number>,
    name: string,
): string {
    const pos = idx[name];
    return pos === undefined ? "" : (cols[pos] ?? "").trim();
}

async function main() {
    const perCategory = parsePerCategoryArg();
    const targetIcecatCats = new Map<string, string>();
    for (const cat of CATEGORY_MAPPINGS) {
        for (const id of cat.icecatCatIds) {
            targetIcecatCats.set(id, cat.slug);
        }
    }

    // Pool for each Icecat catid is limited in size (Streaming Top-K)

    const poolLimit = Math.max(perCategory * 25, 120);
    const pools = new Map<string, SelectedCandidate[]>();
    for (const id of targetIcecatCats.keys()) {
        pools.set(id, []);
    }

    const rl = readline.createInterface({
        input: fs.createReadStream(INDEX_FILE).pipe(zlib.createGunzip()),
        crlfDelay: Infinity,
    });

    let sep = "\t";
    const idx: Record<string, number> = {};
    let lineNum = 0;

    for await (const line of rl) {
        if (lineNum === 0) {
            sep = line.includes("\t") ? "\t" : ",";
            line.split(sep).forEach((h, i) => {
                idx[h.trim().toLowerCase()] = i;
            });
            for (const req of [
                "product_id",
                "catid",
                "on_market",
                "quality",
                "high_pic",
            ]) {
                if (idx[req] === undefined) {
                    throw new Error(
                        `Missing column "${req}". Actual headers: ${Object.keys(idx).join(", ")}`,
                    );
                }
            }
            lineNum++;
            continue;
        }
        lineNum++;

        const cols = line.split(sep);
        const catId = col(cols, idx, "catid");
        const categorySlug = targetIcecatCats.get(catId);
        if (!categorySlug) continue;

        const onMarket = col(cols, idx, "on_market");
        const quality = col(cols, idx, "quality").toUpperCase();
        const highPic = col(cols, idx, "high_pic");
        if (
            onMarket !== "1" ||
            (quality !== "ICECAT" && quality !== "SUPPLIER") ||
            !highPic.startsWith("http")
        ) {
            continue;
        }

        const updated = col(cols, idx, "updated");
        // We take relevant models updated since 2023
        if (/^\d{8}/.test(updated) && updated.slice(0, 4) < "2023") continue;

        const width = Number(col(cols, idx, "high_pic_width")) || 0;
        const height = Number(col(cols, idx, "high_pic_height")) || 0;
        if ((width > 0 && width < 400) || (height > 0 && height < 400))
            continue;

        const productId = col(cols, idx, "product_id");
        const modelName = col(cols, idx, "model_name");
        const supplierId = col(cols, idx, "supplier_id");
        if (!productId || !modelName || !supplierId) continue;

        // We filter out outdated models (auto-increment ID < 90M — releases until ~2021)
        if (Number(productId) < 90_000_000) continue;

        // In the headphones category, we exclude VR headsets
        if (
            categorySlug === "headphones" &&
            /\b(vr|vive|oculus|quest|pico|virtual reality)\b/i.test(modelName)
        ) {
            continue;
        }

        const views = Number(col(cols, idx, "product_view")) || 0;
        const pool = pools.get(catId)!;
        pool.push({
            categorySlug,
            icecatCatId: catId,
            productId,
            supplierId,
            supplierName: col(cols, idx, "m_supplier_name"),
            prodId: col(cols, idx, "prod_id"),
            modelName,
            ean: col(cols, idx, "ean_upc"),
            updated,
            views,
            highPic,
        });

        // Periodically trim the pool to keep RAM usage minimal
        if (pool.length >= poolLimit * 3) {
            pool.sort(
                (a, b) =>
                    b.views - a.views || b.updated.localeCompare(a.updated),
            );
            pool.length = poolLimit;
        }
    }

    const selected: SelectedCandidate[] = [];
    const seenProductIds = new Set<string>();

    for (const cat of CATEGORY_MAPPINGS) {
        // Sort each Icecat catid pool by popularity and freshness
        const subPools = cat.icecatCatIds.map((id) => {
            const p = pools.get(id)!;
            p.sort(
                (a, b) =>
                    b.views - a.views || b.updated.localeCompare(a.updated),
            );
            return p;
        });

        const picked: SelectedCandidate[] = [];
        const brandCounts = new Map<string, number>();
        const seenFamilies = new Set<string>();
        const maxPerBrand = Math.max(1, Math.ceil(perCategory / 4));

        // Round-robin across subcategories (to include SSD, GPU, CPU, etc. in components)
        const cursors = subPools.map(() => 0);
        let progress = true;
        while (picked.length < perCategory && progress) {
            progress = false;
            for (
                let s = 0;
                s < subPools.length && picked.length < perCategory;
                s++
            ) {
                const pool = subPools[s];
                while (cursors[s] < pool.length) {
                    const cand = pool[cursors[s]++];
                    const family = modelFamilyKey(
                        cand.supplierId,
                        cand.modelName,
                    );
                    const bCount = brandCounts.get(cand.supplierId) ?? 0;

                    if (seenProductIds.has(cand.productId)) continue;
                    if (seenFamilies.has(family)) continue;
                    if (bCount >= maxPerBrand) continue;

                    seenProductIds.add(cand.productId);
                    seenFamilies.add(family);
                    brandCounts.set(cand.supplierId, bCount + 1);
                    picked.push(cand);
                    progress = true;
                    break;
                }
            }
        }

        if (picked.length < perCategory) {
            for (const pool of subPools) {
                for (const cand of pool) {
                    if (picked.length >= perCategory) break;
                    const family = modelFamilyKey(
                        cand.supplierId,
                        cand.modelName,
                    );
                    if (
                        seenProductIds.has(cand.productId) ||
                        seenFamilies.has(family)
                    ) {
                        continue;
                    }
                    seenProductIds.add(cand.productId);
                    seenFamilies.add(family);
                    picked.push(cand);
                }
            }
        }

        selected.push(...picked);
    }

    fs.writeFileSync(OUT_FILE, JSON.stringify(selected, null, 2), "utf8");
    console.log(
        `Selected ${selected.length} candidates -> storage/candidates.json\n`,
    );

    for (const item of selected) {
        console.log(
            `${item.categorySlug.padEnd(11)} | id:${item.productId.padEnd(9)} | views:${String(item.views).padStart(7)} | ${item.updated.slice(0, 8)} | ${(item.supplierName || item.supplierId).padEnd(14)} | ${item.modelName}`,
        );
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
