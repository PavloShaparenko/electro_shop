import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import readline from "node:readline";

const RAW_DIR = path.resolve(__dirname, "../../../storage/icecat-raw");
const INDEX_FILE = path.join(RAW_DIR, "files.index.csv.gz");
const CATEGORIES_FILE = path.join(RAW_DIR, "CategoriesList.xml.gz");

function decodeXml(value: string): string {
    return value
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

async function loadEnglishCategoryNames(): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    const rl = readline.createInterface({
        input: fs.createReadStream(CATEGORIES_FILE).pipe(zlib.createGunzip()),
        crlfDelay: Infinity,
    });

    let currentCatId: string | null = null;

    for await (const line of rl) {
        const catMatch = line.match(/<Category\b[^>]*\bID="(\d+)"/i);
        if (catMatch) {
            currentCatId = catMatch[1];
        }

        if (
            currentCatId &&
            /<Name\b/i.test(line) &&
            /\blangid="1"/i.test(line)
        ) {
            const valMatch = line.match(/\bValue="([^"]+)"/i);
            if (valMatch && !names.has(currentCatId)) {
                names.set(currentCatId, decodeXml(valMatch[1]));
            }
        }

        if (/<\/Category>/i.test(line)) {
            currentCatId = null;
        }
    }

    return names;
}

async function main() {
    if (!fs.existsSync(INDEX_FILE) || !fs.existsSync(CATEGORIES_FILE)) {
        throw new Error(
            "Missing .gz files in storage/icecat-raw/. Run 01-sync-index.ts first.",
        );
    }

    const catNames = await loadEnglishCategoryNames();
    console.log(`Loaded ${catNames.size} English category names.`);

    const rl = readline.createInterface({
        input: fs.createReadStream(INDEX_FILE).pipe(zlib.createGunzip()),
        crlfDelay: Infinity,
    });

    let sep = "\t";
    const idx: Record<string, number> = {};
    let totalRows = 0;
    let eligibleRows = 0;
    const countsByCat = new Map<string, number>();

    for await (const line of rl) {
        if (totalRows === 0) {
            sep = line.includes("\t") ? "\t" : ",";
            const headers = line.split(sep).map((h) => h.trim().toLowerCase());
            headers.forEach((h, i) => {
                idx[h] = i;
            });
            console.log("CSV separator:", sep === "\t" ? "TAB" : "COMMA");
            console.log("Headers:", headers.join(" | "));
            totalRows++;
            continue;
        }

        const cols = line.split(sep);
        if (totalRows === 1) {
            console.log("Sample row:", cols.slice(0, 14).join(" | "));
        }
        totalRows++;

        const onMarket = cols[idx["on_market"]]?.trim();
        const quality = cols[idx["quality"]]?.trim().toUpperCase();
        const highPic = cols[idx["high_pic"]]?.trim();
        const catId = cols[idx["catid"]]?.trim();

        if (
            onMarket === "1" &&
            (quality === "ICECAT" || quality === "SUPPLIER") &&
            highPic &&
            catId
        ) {
            eligibleRows++;
            countsByCat.set(catId, (countsByCat.get(catId) ?? 0) + 1);
        }
    }

    console.log(`\nScanned ${totalRows - 1} rows. Eligible: ${eligibleRows}`);

    const sorted = [...countsByCat.entries()].sort((a, b) => b[1] - a[1]);

    console.log("\n--- TOP 35 CATEGORIES IN OPEN ICECAT ---");
    for (const [catId, count] of sorted.slice(0, 35)) {
        console.log(
            `${catId.padStart(6)} | ${String(count).padStart(6)} | ${catNames.get(catId) ?? "(unknown)"}`,
        );
    }

    const targetRe =
        /smartphone|mobile phone|notebook|laptop|pc|desktop|workstation|monitor|television|tv|tablet|headphone|headset|earphone|mouse|mice|keyboard|charger|power adapter|router|solid state|ssd|graphic|memory|motherboard|power supply/i;

    console.log("\n--- MATCHING ELECTRONICS CATEGORIES (>= 20 items) ---");
    for (const [catId, count] of sorted) {
        const name = catNames.get(catId) ?? "";
        if (count >= 20 && targetRe.test(name)) {
            console.log(
                `${catId.padStart(6)} | ${String(count).padStart(6)} | ${name}`,
            );
        }
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
