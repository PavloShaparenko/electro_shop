import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import zlib from "node:zlib";
import readline from "node:readline";

const ROOT = path.resolve(__dirname, "../../..");
const RAW_DIR = path.join(ROOT, "storage/icecat-raw");

const username = process.env.ICECAT_USERNAME;
const password = process.env.ICECAT_PASSWORD;

if (!username || !password) {
    throw new Error(
        "Missing ICECAT_USERNAME or ICECAT_PASSWORD in tools/catalog-etl/.env",
    );
}

const authHeader =
    "Basic " + Buffer.from(`${username}:${password}`).toString("base64");

async function downloadIfMissing(
    url: string,
    targetPath: string,
): Promise<void> {
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 0) {
        console.log(`[SKIP] Already exists: ${path.basename(targetPath)}`);
        return;
    }

    console.log(`[GET]  ${url}`);
    const response = await fetch(url, {
        headers: { Authorization: authHeader },
    });

    if (!response.ok || !response.body) {
        throw new Error(`Failed ${url}: HTTP ${response.status}`);
    }

    // Write to a temporary file so that if the network is interrupted, we don't end up with a corrupted .gz
    const tmpPath = `${targetPath}.tmp`;
    await pipeline(
        Readable.fromWeb(response.body as WebReadableStream),
        fs.createWriteStream(tmpPath),
    );
    fs.renameSync(tmpPath, targetPath);
    console.log(`[DONE] Saved: ${path.basename(targetPath)}`);
}

async function readFirstLinesGz(
    filePath: string,
    limit: number,
): Promise<string[]> {
    const lines: string[] = [];
    const rl = readline.createInterface({
        input: fs.createReadStream(filePath).pipe(zlib.createGunzip()),
        crlfDelay: Infinity,
    });

    for await (const line of rl) {
        lines.push(line);
        if (lines.length >= limit) {
            rl.close();
            break;
        }
    }
    return lines;
}

async function main() {
    fs.mkdirSync(RAW_DIR, { recursive: true });

    const indexPath = path.join(RAW_DIR, "files.index.csv.gz");
    const categoriesPath = path.join(RAW_DIR, "CategoriesList.xml.gz");

    await downloadIfMissing(
        "https://data.icecat.biz/export/freexml/EN/files.index.csv.gz",
        indexPath,
    );
    await downloadIfMissing(
        "https://data.icecat.biz/export/freexml/refs/CategoriesList.xml.gz",
        categoriesPath,
    );

    console.log("\n--- files.index.csv.gz (first 3 lines) ---");
    for (const line of await readFirstLinesGz(indexPath, 3)) {
        console.log(line);
    }

    console.log("\n--- CategoriesList.xml.gz (first 25 lines) ---");
    for (const line of await readFirstLinesGz(categoriesPath, 25)) {
        console.log(line);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
