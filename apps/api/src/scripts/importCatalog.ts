import fs from "node:fs";
import path from "node:path";
import type { PoolClient } from "pg";
import pool from "../services/pool";

interface CatalogFile {
    generatedAt: string;
    source: string;
    categories: { slug: string; name: string; sortOrder: number }[];
    attributeDefs: {
        slug: string;
        name: string;
        type: "enum" | "number" | "boolean" | "string";
        unit: string | null;
    }[];
    categoryAttributeLinks: Record<
        string,
        { slug: string; isFilter: boolean; isVariant: boolean }[]
    >;
    products: {
        icecatId: string;
        slug: string;
        name: string;
        categorySlug: string;
        brand: { name: string; slug: string };
        description: string;
        variant: {
            sku: string;
            barcode: string | null;
            price: number;
            oldPrice: number | null;
            stock: number;
        };
        images: { url: string; alt: string; sortOrder: number }[];
        attributes: {
            slug: string;
            isVariant: boolean;
            optionSlug?: string;
            optionLabel?: string;
            valueNum?: number;
            valueText?: string;
            valueBool?: boolean;
        }[];
    }[];
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs() {
    const args = process.argv.slice(2);
    const dryRun = args.includes("--dry-run");
    const limitArg = args.find((a) => a.startsWith("--limit="));
    const fileArg = args.find((a) => a.startsWith("--file="));
    const storageArg = args.find((a) => a.startsWith("--storage-dir="));

    const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined;
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
        throw new Error("Invalid --limit value");
    }

    const storageDir = storageArg ? storageArg.split("=")[1] : "/app/storage";
    const filePath = fileArg
        ? fileArg.split("=")[1]
        : path.join(storageDir, "catalog.normalized.json");

    return { dryRun, limit, filePath, storageDir };
}

function validateProduct(
    p: CatalogFile["products"][number],
    storageDir: string,
): string | null {
    if (!p.name?.trim()) return "Empty product name";
    if (!SLUG_RE.test(p.slug)) return `Invalid product slug: ${p.slug}`;
    if (!SLUG_RE.test(p.brand?.slug))
        return `Invalid brand slug: ${p.brand?.slug}`;
    if (!p.variant?.sku?.trim()) return "Empty SKU";
    if (!Number.isFinite(p.variant.price) || p.variant.price < 0)
        return "Invalid price";
    if (p.variant.oldPrice !== null && p.variant.oldPrice < p.variant.price) {
        return "oldPrice < price";
    }
    if (!Number.isInteger(p.variant.stock) || p.variant.stock < 0)
        return "Invalid stock";
    if (!Array.isArray(p.images) || p.images.length === 0) return "No images";

    for (const img of p.images) {
        const rel = img.url.replace(/^\/+/, "");
        const diskPath = path.join(storageDir, rel);
        if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
            return `Missing image file on disk: ${img.url}`;
        }
    }
    return null;
}

async function runDryRun(
    data: CatalogFile,
    items: CatalogFile["products"],
    storageDir: string,
) {
    const existingCats = new Set(
        (
            await pool.query<{ slug: string }>("SELECT slug FROM categories")
        ).rows.map((r) => r.slug),
    );
    const existingBrands = new Set(
        (
            await pool.query<{ slug: string }>("SELECT slug FROM brands")
        ).rows.map((r) => r.slug),
    );
    const existingProducts = new Set(
        (
            await pool.query<{ slug: string }>("SELECT slug FROM products")
        ).rows.map((r) => r.slug),
    );
    const skuOwners = new Map(
        (
            await pool.query<{ sku: string; slug: string }>(
                `SELECT pv.sku, p.slug FROM product_variants pv JOIN products p ON p.id = pv.product_id`,
            )
        ).rows.map((r) => [r.sku, r.slug]),
    );

    const newCats = data.categories
        .filter((c) => !existingCats.has(c.slug))
        .map((c) => c.slug);
    const newBrands = new Set<string>();
    let wouldCreate = 0;
    let wouldUpdate = 0;
    let totalImages = 0;
    const errors: { slug: string; reason: string }[] = [];

    for (const p of items) {
        const err = validateProduct(p, storageDir);
        if (err) {
            errors.push({ slug: p.slug, reason: err });
            continue;
        }
        const skuOwner = skuOwners.get(p.variant.sku);
        if (skuOwner && skuOwner !== p.slug) {
            errors.push({
                slug: p.slug,
                reason: `SKU ${p.variant.sku} already belongs to ${skuOwner}`,
            });
            continue;
        }
        if (!existingBrands.has(p.brand.slug)) newBrands.add(p.brand.slug);
        if (existingProducts.has(p.slug)) wouldUpdate++;
        else wouldCreate++;
        totalImages += p.images.length;
    }

    console.log("=== DRY RUN REPORT (no database changes made) ===");
    console.log(`Source file items : ${items.length}`);
    console.log(
        `New categories    : ${newCats.length} (${newCats.join(", ") || "none"})`,
    );
    console.log(
        `New brands        : ${newBrands.size} (${[...newBrands].join(", ") || "none"})`,
    );
    console.log(`Products to create: ${wouldCreate}`);
    console.log(`Products to update: ${wouldUpdate}`);
    console.log(`Verified images   : ${totalImages}`);
    console.log(`Validation errors : ${errors.length}`);
    for (const e of errors) {
        console.warn(`  [ERR] ${e.slug}: ${e.reason}`);
    }
}

async function ensureTaxonomy(data: CatalogFile) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        for (const cat of data.categories) {
            await client.query(
                `INSERT INTO categories (name, slug, sort_order, is_active)
                 VALUES ($1, $2, $3, true)
                 ON CONFLICT (slug) DO NOTHING`,
                [cat.name, cat.slug, cat.sortOrder],
            );
        }

        for (const attr of data.attributeDefs) {
            await client.query(
                `INSERT INTO attributes (name, slug, type, unit)
                 VALUES ($1, $2, $3::attribute_type, $4)
                 ON CONFLICT (slug) DO NOTHING`,
                [attr.name, attr.slug, attr.type, attr.unit],
            );
        }

        const catRows = (
            await client.query<{ id: string; slug: string }>(
                "SELECT id, slug FROM categories",
            )
        ).rows;
        const attrRows = (
            await client.query<{ id: string; slug: string; type: string }>(
                "SELECT id, slug, type FROM attributes",
            )
        ).rows;

        const catIdBySlug = new Map(catRows.map((r) => [r.slug, Number(r.id)]));
        const attrBySlug = new Map(
            attrRows.map((r) => [r.slug, { id: Number(r.id), type: r.type }]),
        );

        for (const [catSlug, links] of Object.entries(
            data.categoryAttributeLinks,
        )) {
            const catId = catIdBySlug.get(catSlug);
            if (!catId) continue;

            for (let i = 0; i < links.length; i++) {
                const attr = attrBySlug.get(links[i].slug);
                if (!attr) continue;
                await client.query(
                    `INSERT INTO category_attributes (category_id, attribute_id, sort_order, is_filter, is_variant)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (category_id, attribute_id) DO NOTHING`,
                    [
                        catId,
                        attr.id,
                        i + 1,
                        links[i].isFilter,
                        links[i].isVariant,
                    ],
                );
            }
        }

        // Читаем фактические правила is_variant из БД (источник истины)
        const caRows = (
            await client.query<{
                category_id: string;
                attribute_id: string;
                is_variant: boolean;
            }>(
                "SELECT category_id, attribute_id, is_variant FROM category_attributes",
            )
        ).rows;
        const catAttrVariant = new Map(
            caRows.map((r) => [
                `${r.category_id}:${r.attribute_id}`,
                r.is_variant,
            ]),
        );

        await client.query("COMMIT");
        return { catIdBySlug, attrBySlug, catAttrVariant };
    } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
    } finally {
        client.release();
    }
}

async function importSingleProduct(
    client: PoolClient,
    p: CatalogFile["products"][number],
    taxonomy: Awaited<ReturnType<typeof ensureTaxonomy>>,
): Promise<"created" | "updated"> {
    const categoryId = taxonomy.catIdBySlug.get(p.categorySlug);
    if (!categoryId) throw new Error(`Unknown category: ${p.categorySlug}`);

    // 1. Brand upsert
    const brandRes = await client.query<{ id: string }>(
        `INSERT INTO brands (name, slug, is_active)
         VALUES ($1, $2, true)
         ON CONFLICT (slug) DO UPDATE SET name = brands.name
         RETURNING id`,
        [p.brand.name, p.brand.slug],
    );
    const brandId = Number(brandRes.rows[0].id);

    // 2. Product upsert
    const prodRes = await client.query<{ id: string; inserted: boolean }>(
        `INSERT INTO products (category_id, brand_id, name, slug, description, status)
         VALUES ($1, $2, $3, $4, $5, 'active')
         ON CONFLICT (slug) DO UPDATE SET
             category_id = EXCLUDED.category_id,
             brand_id    = EXCLUDED.brand_id,
             name        = EXCLUDED.name,
             description = EXCLUDED.description,
             status      = 'active'
         RETURNING id, (xmax = 0) AS inserted`,
        [categoryId, brandId, p.name, p.slug, p.description],
    );
    const productId = Number(prodRes.rows[0].id);
    const action = prodRes.rows[0].inserted ? "created" : "updated";

    // 3. Variant upsert с защитой частичного индекса product_variants_one_default_idx
    const existingSku = await client.query<{ id: string; product_id: string }>(
        `SELECT id, product_id FROM product_variants WHERE sku = $1 FOR UPDATE`,
        [p.variant.sku],
    );
    if (
        existingSku.rows[0] &&
        Number(existingSku.rows[0].product_id) !== productId
    ) {
        throw new Error(`SKU ${p.variant.sku} belongs to another product`);
    }

    const otherDefault = await client.query<{ id: string }>(
        `SELECT id FROM product_variants
         WHERE product_id = $1 AND is_default = TRUE AND sku <> $2
         LIMIT 1`,
        [productId, p.variant.sku],
    );
    const isDefault = otherDefault.rows.length === 0;

    let variantId: number;
    if (existingSku.rows[0]) {
        const upd = await client.query<{ id: string }>(
            `UPDATE product_variants
             SET price = $2, old_price = $3, stock = $4, barcode = $5, is_default = $6
             WHERE id = $1
             RETURNING id`,
            [
                Number(existingSku.rows[0].id),
                p.variant.price,
                p.variant.oldPrice,
                p.variant.stock,
                p.variant.barcode,
                isDefault,
            ],
        );
        variantId = Number(upd.rows[0].id);
    } else {
        const ins = await client.query<{ id: string }>(
            `INSERT INTO product_variants (product_id, sku, price, old_price, stock, is_default, barcode)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id`,
            [
                productId,
                p.variant.sku,
                p.variant.price,
                p.variant.oldPrice,
                p.variant.stock,
                isDefault,
                p.variant.barcode,
            ],
        );
        variantId = Number(ins.rows[0].id);
    }

    // 4. Idempotent product-level images
    for (const img of p.images) {
        const existingImg = await client.query<{ id: string }>(
            `SELECT id FROM product_images
             WHERE product_id = $1 AND variant_id IS NULL AND url = $2
             LIMIT 1`,
            [productId, img.url],
        );
        if (existingImg.rows[0]) {
            await client.query(
                `UPDATE product_images SET alt = $2, sort_order = $3 WHERE id = $1`,
                [Number(existingImg.rows[0].id), img.alt, img.sortOrder],
            );
        } else {
            await client.query(
                `INSERT INTO product_images (product_id, variant_id, url, alt, sort_order)
                 VALUES ($1, NULL, $2, $3, $4)`,
                [productId, img.url, img.alt, img.sortOrder],
            );
        }
    }

    // 5. EAV attributes (product-level и variant-level согласно category_attributes в БД)
    for (const attr of p.attributes) {
        const attrDef = taxonomy.attrBySlug.get(attr.slug);
        if (!attrDef) continue;

        const isVariant = taxonomy.catAttrVariant.get(
            `${categoryId}:${attrDef.id}`,
        );
        if (isVariant === undefined) continue;

        let optionId: number | null = null;
        let valueNum: number | null = null;
        let valueText: string | null = null;
        let valueBool: boolean | null = null;

        if (attrDef.type === "enum") {
            if (!attr.optionSlug || !attr.optionLabel) continue;
            const optRes = await client.query<{ id: string }>(
                `INSERT INTO attribute_options (attribute_id, label, slug, sort_order)
                 VALUES ($1, $2, $3, 0)
                 ON CONFLICT (attribute_id, slug) DO UPDATE SET label = attribute_options.label
                 RETURNING id`,
                [attrDef.id, attr.optionLabel, attr.optionSlug],
            );
            optionId = Number(optRes.rows[0].id);
        } else if (attrDef.type === "number") {
            if (
                typeof attr.valueNum !== "number" ||
                !Number.isFinite(attr.valueNum)
            )
                continue;
            valueNum = attr.valueNum;
        } else if (attrDef.type === "string") {
            if (!attr.valueText?.trim()) continue;
            valueText = attr.valueText.trim();
        } else if (attrDef.type === "boolean") {
            if (typeof attr.valueBool !== "boolean") continue;
            valueBool = attr.valueBool;
        }

        if (isVariant) {
            await client.query(
                `INSERT INTO variant_attribute_values
                     (variant_id, attribute_id, option_id, value_num, value_text, value_bool)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (variant_id, attribute_id) DO UPDATE SET
                     option_id  = EXCLUDED.option_id,
                     value_num  = EXCLUDED.value_num,
                     value_text = EXCLUDED.value_text,
                     value_bool = EXCLUDED.value_bool`,
                [
                    variantId,
                    attrDef.id,
                    optionId,
                    valueNum,
                    valueText,
                    valueBool,
                ],
            );
        } else {
            await client.query(
                `INSERT INTO product_attribute_values
                     (product_id, attribute_id, option_id, value_num, value_text, value_bool)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (product_id, attribute_id) DO UPDATE SET
                     option_id  = EXCLUDED.option_id,
                     value_num  = EXCLUDED.value_num,
                     value_text = EXCLUDED.value_text,
                     value_bool = EXCLUDED.value_bool`,
                [
                    productId,
                    attrDef.id,
                    optionId,
                    valueNum,
                    valueText,
                    valueBool,
                ],
            );
        }
    }

    return action;
}

async function printVerificationReport() {
    const counts = await pool.query<{ tbl: string; count: string }>(`
        SELECT 'categories' AS tbl, COUNT(*) FROM categories
        UNION ALL SELECT 'brands', COUNT(*) FROM brands
        UNION ALL SELECT 'products', COUNT(*) FROM products
        UNION ALL SELECT 'product_variants', COUNT(*) FROM product_variants
        UNION ALL SELECT 'product_images', COUNT(*) FROM product_images
        UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
    `);

    const byCat = await pool.query<{ slug: string; count: string }>(`
        SELECT c.slug, COUNT(p.id) AS count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id AND p.status = 'active'
        GROUP BY c.slug, c.sort_order
        ORDER BY c.sort_order, c.slug
    `);

    const broken = await pool.query<{
        no_images: string;
        no_default_variant: string;
    }>(`
        SELECT
            (SELECT COUNT(*) FROM products p
             WHERE p.status = 'active'
               AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id)) AS no_images,
            (SELECT COUNT(*) FROM products p
             WHERE p.status = 'active'
               AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.is_default)) AS no_default_variant
    `);

    console.log("\n=== POST-IMPORT DB VERIFICATION ===");
    for (const r of counts.rows)
        console.log(`  ${r.tbl.padEnd(18)}: ${r.count}`);
    console.log("\nActive products per category:");
    for (const r of byCat.rows)
        console.log(`  ${r.slug.padEnd(14)}: ${r.count}`);
    console.log(
        `\nIntegrity checks -> active without images: ${broken.rows[0].no_images}, without default variant: ${broken.rows[0].no_default_variant}`,
    );
}

async function main() {
    const { dryRun, limit, filePath, storageDir } = parseArgs();
    if (!fs.existsSync(filePath)) {
        throw new Error(`Catalog file not found: ${filePath}`);
    }

    const data: CatalogFile = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const items = limit ? data.products.slice(0, limit) : data.products;

    if (dryRun) {
        await runDryRun(data, items, storageDir);
        return;
    }

    const taxonomy = await ensureTaxonomy(data);
    let created = 0;
    let updated = 0;
    const errors: { slug: string; sku: string; reason: string }[] = [];

    for (const p of items) {
        const validationErr = validateProduct(p, storageDir);
        if (validationErr) {
            errors.push({
                slug: p.slug,
                sku: p.variant?.sku ?? "",
                reason: validationErr,
            });
            console.warn(`[SKIP] ${p.slug} -> ${validationErr}`);
            continue;
        }

        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            const result = await importSingleProduct(client, p, taxonomy);
            await client.query("COMMIT");
            if (result === "created") created++;
            else updated++;
        } catch (err) {
            await client.query("ROLLBACK").catch(() => {});
            const reason = err instanceof Error ? err.message : String(err);
            errors.push({ slug: p.slug, sku: p.variant.sku, reason });
            console.error(`[FAIL] ${p.slug} -> ${reason}`);
        } finally {
            client.release();
        }
    }

    console.log(`\n=== IMPORT SUMMARY ===`);
    console.log(
        `Processed: ${items.length} | Created: ${created} | Updated: ${updated} | Errors: ${errors.length}`,
    );
    await printVerificationReport();
}

main()
    .catch((err) => {
        console.error(err);
        process.exit(1);
    })
    .finally(() => pool.end());
