import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { CATEGORY_MAPPINGS, type CategoryMapping } from "./catalogConfig";
import type { SelectedCandidate } from "./03-select-candidates";

export interface AttributeDef {
    slug: string;
    name: string;
    type: "enum" | "number" | "boolean" | "string";
    unit: string | null;
    isFilter: boolean;
    isVariant: boolean;
}

export interface ExtractedAttribute {
    slug: string;
    isVariant: boolean;
    optionSlug?: string;
    optionLabel?: string;
    valueNum?: number;
    valueText?: string;
    valueBool?: boolean;
}

export interface NormalizedProduct {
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
    attributes: ExtractedAttribute[];
}

const ROOT = path.resolve(__dirname, "../../..");
const CANDIDATES_FILE = path.join(ROOT, "storage/candidates.json");
const CACHE_DIR = path.join(ROOT, "storage/icecat-cache");
const IMAGES_DIR = path.join(ROOT, "storage/images/products");
const OUT_FILE = path.join(ROOT, "storage/catalog.normalized.json");
const ERRORS_FILE = path.join(ROOT, "storage/reports/build-errors.json");

const SHOPNAME = process.env.ICECAT_USERNAME;
if (!SHOPNAME)
    throw new Error("Missing ICECAT_USERNAME in tools/catalog-etl/.env");

// Attribute reference (existing slugs from migration 1795535959817 are preserved 1-to-1;
// new slugs are strictly in kebab-case for compatibility with catalogService.ts)
export const ATTRIBUTE_DEFS: Record<
    string,
    Omit<AttributeDef, "isFilter" | "isVariant">
> = {
    color: { slug: "color", name: "Color", type: "enum", unit: null },
    ram: { slug: "ram", name: "RAM", type: "enum", unit: "GB" },
    storage: { slug: "storage", name: "Storage", type: "enum", unit: "GB" },
    screen_size: {
        slug: "screen_size",
        name: "Screen size",
        type: "number",
        unit: "in",
    },
    cpu: { slug: "cpu", name: "Processor", type: "string", unit: null },
    gpu: { slug: "gpu", name: "Graphics card", type: "string", unit: null },
    type: { slug: "type", name: "Type", type: "enum", unit: null },
    connector: {
        slug: "connector",
        name: "Connector",
        type: "enum",
        unit: null,
    },
    wattage: { slug: "wattage", name: "Power", type: "number", unit: "W" },
    backlight: {
        slug: "backlight",
        name: "Backlight",
        type: "boolean",
        unit: null,
    },
    wireless: {
        slug: "wireless",
        name: "Wireless",
        type: "boolean",
        unit: null,
    },
    "panel-type": {
        slug: "panel-type",
        name: "Panel type",
        type: "enum",
        unit: null,
    },
    resolution: {
        slug: "resolution",
        name: "Resolution",
        type: "enum",
        unit: null,
    },
    "refresh-rate": {
        slug: "refresh-rate",
        name: "Refresh rate",
        type: "number",
        unit: "Hz",
    },
    "smart-tv": {
        slug: "smart-tv",
        name: "Smart TV",
        type: "boolean",
        unit: null,
    },
    "component-type": {
        slug: "component-type",
        name: "Component type",
        type: "enum",
        unit: null,
    },
    "wifi-standard": {
        slug: "wifi-standard",
        name: "Wi-Fi standard",
        type: "enum",
        unit: null,
    },
    os: { slug: "os", name: "Operating system", type: "string", unit: null },
    weight: { slug: "weight", name: "Weight", type: "string", unit: null },

    interface: {
        slug: "interface",
        name: "Interface",
        type: "string",
        unit: null,
    },
    "form-factor": {
        slug: "form-factor",
        name: "Form factor",
        type: "string",
        unit: null,
    },
    "fast-charging": {
        slug: "fast-charging",
        name: "Fast charging",
        type: "boolean",
        unit: null,
    },
    "ethernet-lan": {
        slug: "ethernet-lan",
        name: "Ethernet LAN",
        type: "boolean",
        unit: null,
    },
};

export const CATEGORY_ATTR_LINKS: Record<
    string,
    { slug: string; isFilter: boolean; isVariant: boolean }[]
> = {
    phones: [
        { slug: "color", isFilter: true, isVariant: true },
        { slug: "ram", isFilter: true, isVariant: true },
        { slug: "storage", isFilter: true, isVariant: true },
        { slug: "screen_size", isFilter: true, isVariant: false },
        { slug: "cpu", isFilter: false, isVariant: false },
        { slug: "os", isFilter: false, isVariant: false },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    laptops: [
        { slug: "cpu", isFilter: true, isVariant: false },
        { slug: "ram", isFilter: true, isVariant: true },
        { slug: "storage", isFilter: true, isVariant: true },
        { slug: "gpu", isFilter: true, isVariant: false },
        { slug: "screen_size", isFilter: true, isVariant: false },
        { slug: "os", isFilter: false, isVariant: false },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    pcs: [
        { slug: "cpu", isFilter: true, isVariant: false },
        { slug: "ram", isFilter: true, isVariant: true },
        { slug: "storage", isFilter: true, isVariant: true },
        { slug: "gpu", isFilter: true, isVariant: false },
        { slug: "os", isFilter: false, isVariant: false },
    ],
    headphones: [
        { slug: "type", isFilter: true, isVariant: false },
        { slug: "connector", isFilter: true, isVariant: false },
        { slug: "wireless", isFilter: true, isVariant: false },
        { slug: "color", isFilter: true, isVariant: true },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    mice: [
        { slug: "wireless", isFilter: true, isVariant: false },
        { slug: "color", isFilter: true, isVariant: true },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    keyboards: [
        { slug: "type", isFilter: true, isVariant: false },
        { slug: "backlight", isFilter: true, isVariant: false },
        { slug: "wireless", isFilter: true, isVariant: false },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    chargers: [
        { slug: "connector", isFilter: true, isVariant: false },
        { slug: "wattage", isFilter: true, isVariant: true },
        { slug: "fast-charging", isFilter: true, isVariant: false },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    monitors: [
        { slug: "panel-type", isFilter: true, isVariant: false },
        { slug: "resolution", isFilter: true, isVariant: false },
        { slug: "screen_size", isFilter: false, isVariant: false },
        { slug: "refresh-rate", isFilter: false, isVariant: false },
        { slug: "color", isFilter: true, isVariant: true },
    ],
    tvs: [
        { slug: "resolution", isFilter: true, isVariant: false },
        { slug: "panel-type", isFilter: true, isVariant: false },
        { slug: "smart-tv", isFilter: true, isVariant: false },
        { slug: "screen_size", isFilter: false, isVariant: false },
        { slug: "refresh-rate", isFilter: false, isVariant: false },
    ],
    tablets: [
        { slug: "color", isFilter: true, isVariant: true },
        { slug: "ram", isFilter: true, isVariant: true },
        { slug: "storage", isFilter: true, isVariant: true },
        { slug: "screen_size", isFilter: false, isVariant: false },
        { slug: "cpu", isFilter: false, isVariant: false },
        { slug: "os", isFilter: false, isVariant: false },
    ],
    components: [
        { slug: "component-type", isFilter: true, isVariant: false },
        { slug: "interface", isFilter: false, isVariant: false },
        { slug: "form-factor", isFilter: false, isVariant: false },
        { slug: "storage", isFilter: false, isVariant: false },
        { slug: "ram", isFilter: false, isVariant: false },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
    networking: [
        { slug: "wifi-standard", isFilter: true, isVariant: false },
        { slug: "ethernet-lan", isFilter: true, isVariant: false },
        { slug: "color", isFilter: true, isVariant: true },
        { slug: "weight", isFilter: false, isVariant: false },
    ],
};

function toSlug(input: string, maxLen = 110): string {
    const clean = input
        .replace(/[łŁ]/g, "l")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, maxLen)
        .replace(/-+$/g, "");
    return clean || "item";
}

function cleanDisplayName(
    brandName: string,
    prodName: string,
    rawTitle: string,
): string {
    if (rawTitle.length <= 58) return rawTitle;

    const cutMatch = rawTitle.match(
        /\s+(?:\d+(?:[.,]\d+)?\s*(?:cm|mm|in\b|"|''|cd\/m)|(?:Dual SIM|Single SIM|Office|Universal|Head-band|In-ear|On-ear|USB Type-C|Android|Windows)\b)/i,
    );
    let candidate =
        cutMatch && cutMatch.index && cutMatch.index >= 12
            ? rawTitle.slice(0, cutMatch.index).trim()
            : rawTitle;

    if (candidate.length > 72) {
        const sliced = candidate.slice(0, 72);
        const lastSpace = sliced.lastIndexOf(" ");
        candidate = (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim();
    }

    if (candidate.length < 8 && prodName) {
        candidate = prodName.toLowerCase().startsWith(brandName.toLowerCase())
            ? prodName
            : `${brandName} ${prodName}`;
    }

    return candidate.replace(/[-–,/]+$/, "").trim();
}

function stripHtml(text: string): string {
    return text
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
}

async function fetchIcecatJson(icecatId: string): Promise<any> {
    const cacheFile = path.join(CACHE_DIR, `${icecatId}.json`);
    if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 0) {
        return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    }

    const url = `https://live.icecat.biz/api?shopname=${encodeURIComponent(SHOPNAME!)}&lang=en&content=&icecat_id=${encodeURIComponent(icecatId)}`;

    for (let attempt = 1; attempt <= 3; attempt++) {
        const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
        if (res.ok) {
            const json = await res.json();
            const tmp = `${cacheFile}.tmp`;
            fs.writeFileSync(tmp, JSON.stringify(json), "utf8");
            fs.renameSync(tmp, cacheFile);
            await sleep(350);
            return json;
        }
        if ((res.status === 429 || res.status >= 500) && attempt < 3) {
            await sleep(1000 * attempt);
            continue;
        }
        throw new Error(`Icecat API HTTP ${res.status} for id=${icecatId}`);
    }
}

async function downloadAndConvertImage(
    url: string,
    targetPath: string,
): Promise<boolean> {
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 0) {
        return true;
    }

    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return false;

    const len = Number(res.headers.get("content-length") || "0");
    if (len > 15 * 1024 * 1024) return false;

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength === 0 || buffer.byteLength > 15 * 1024 * 1024)
        return false;

    const meta = await sharp(buffer).metadata();
    if (!meta.format || (meta.width ?? 0) < 250 || (meta.height ?? 0) < 250) {
        return false;
    }

    const tmpPath = `${targetPath}.tmp`;
    await sharp(buffer)
        .rotate()
        .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(tmpPath);
    fs.renameSync(tmpPath, targetPath);
    return true;
}

function buildFeatureMap(data: any): Map<string, string> {
    const map = new Map<string, string>();
    for (const group of data.FeaturesGroups ?? []) {
        for (const f of group.Features ?? []) {
            const key = f?.Feature?.Name?.Value?.trim()?.toLowerCase();
            const val = String(f?.PresentationValue ?? f?.Value ?? "").trim();
            if (key && val && !map.has(key)) {
                map.set(key, val);
            }
        }
    }
    return map;
}

function getFeature(
    fmap: Map<string, string>,
    keys: string[],
): string | undefined {
    for (const k of keys) {
        const v = fmap.get(k);
        if (v && v.toLowerCase() !== "not available" && v !== "-") return v;
    }
    return undefined;
}

function parseInches(raw?: string): number | undefined {
    if (!raw) return undefined;
    const inchMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:"|''|in\b)/i);
    if (inchMatch) return Number(inchMatch[1].replace(",", "."));
    const cmMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
    if (cmMatch)
        return (
            Math.round((Number(cmMatch[1].replace(",", ".")) / 2.54) * 10) / 10
        );
    return undefined;
}

function parseGb(raw?: string): number | undefined {
    if (!raw) return undefined;
    const tb = raw.match(/(\d+(?:[.,]\d+)?)\s*tb/i);
    if (tb) return Math.round(Number(tb[1].replace(",", ".")) * 1024);
    const gb = raw.match(/(\d+(?:[.,]\d+)?)\s*gb/i);
    if (gb) return Math.round(Number(gb[1].replace(",", ".")));
    return undefined;
}

function parseColor(raw?: string): { slug: string; label: string } | undefined {
    if (!raw) return undefined;
    const lower = raw.toLowerCase();
    const palette: [RegExp, string, string][] = [
        [/black|graphite|midnight|obsidian|charcoal/, "black", "Black"],
        [/white|pearl|starlight|ivory/, "white", "White"],
        [/silver|platinum|titanium/, "silver", "Silver"],
        [/gr[ae]y|space/, "grey", "Grey"],
        [/blue|navy|cyan|cobalt/, "blue", "Blue"],
        [/green|olive|mint|emerald/, "green", "Green"],
        [/red|crimson|burgundy/, "red", "Red"],
        [/gold|bronze|champagne|beige/, "gold", "Gold"],
        [/purple|violet|lavender/, "purple", "Purple"],
        [/pink|rose/, "pink", "Pink"],
    ];
    for (const [re, slug, label] of palette) {
        if (re.test(lower)) return { slug, label };
    }
    return undefined;
}

function parseYesNo(raw?: string): boolean | undefined {
    if (!raw) return undefined;
    if (/^(y|yes|true)$/i.test(raw)) return true;
    if (/^(n|no|false)$/i.test(raw)) return false;
    return undefined;
}

const COMPONENT_BY_CATID: Record<string, { slug: string; label: string }> = {
    "1563": { slug: "ssd", label: "SSD" },
    "170": { slug: "gpu", label: "Graphics Card" },
    "989": { slug: "cpu", label: "Processor" },
    "164": { slug: "motherboard", label: "Motherboard" },
    "911": { slug: "memory", label: "RAM" },
    "963": { slug: "psu", label: "Power Supply" },
};

function extractAttributes(
    categorySlug: string,
    icecatCatId: string,
    fmap: Map<string, string>,
): ExtractedAttribute[] {
    const links = CATEGORY_ATTR_LINKS[categorySlug] ?? [];
    const out: ExtractedAttribute[] = [];

    for (const link of links) {
        const s = link.slug;
        if (s === "color") {
            const c = parseColor(
                getFeature(fmap, ["product colour", "colour of product"]),
            );
            if (c)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: c.slug,
                    optionLabel: c.label,
                });
        } else if (s === "ram") {
            const gb = parseGb(
                getFeature(fmap, ["internal memory", "ram capacity"]),
            );
            if (gb && gb >= 2 && gb <= 256) {
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: String(gb),
                    optionLabel: `${gb} GB`,
                });
            }
        } else if (s === "storage") {
            const gb = parseGb(
                getFeature(fmap, [
                    "total storage capacity",
                    "internal storage capacity",
                    "ssd capacity",
                ]),
            );
            if (gb && gb >= 32 && gb <= 8192) {
                const label =
                    gb >= 1024 && gb % 1024 === 0
                        ? `${gb / 1024} TB`
                        : `${gb} GB`;
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: String(gb),
                    optionLabel: label,
                });
            }
        } else if (s === "screen_size") {
            const inches = parseInches(getFeature(fmap, ["display diagonal"]));
            if (inches && inches >= 4 && inches <= 100) {
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueNum: inches,
                });
            }
        } else if (s === "cpu") {
            const fam = getFeature(fmap, ["processor family"]);
            const mod = getFeature(fmap, ["processor model"]);
            const text =
                fam && mod && !mod.toLowerCase().includes(fam.toLowerCase())
                    ? `${fam} ${mod}`
                    : mod || fam;
            if (text)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: text.slice(0, 120),
                });
        } else if (s === "gpu") {
            const gpu = getFeature(fmap, [
                "discrete graphics card model",
                "on-board graphics card model",
            ]);
            if (gpu && !/^(no|n)$/i.test(gpu))
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: gpu.slice(0, 120),
                });
        } else if (s === "wireless") {
            const conn = getFeature(fmap, [
                "connectivity technology",
                "device interface",
            ]);
            if (conn)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueBool: /wireless|bluetooth|rf/i.test(conn),
                });
        } else if (s === "backlight") {
            const b = parseYesNo(getFeature(fmap, ["backlight"]));
            if (b !== undefined)
                out.push({ slug: s, isVariant: link.isVariant, valueBool: b });
        } else if (s === "connector") {
            const usbC = getFeature(fmap, [
                "usb type-c ports quantity",
                "usb connector type",
                "device interface",
                "connectivity technology",
            ]);
            const aux = parseYesNo(getFeature(fmap, ["3.5 mm connector"]));
            if (usbC && /type-c|usb-c/i.test(usbC)) {
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: "usb-c",
                    optionLabel: "USB-C",
                });
            } else if (aux === true) {
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: "aux",
                    optionLabel: "3.5 mm",
                });
            } else if (usbC && /usb/i.test(usbC)) {
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: "usb-a",
                    optionLabel: "USB-A",
                });
            }
        } else if (s === "wattage") {
            const raw = getFeature(fmap, [
                "maximum power",
                "output power",
                "total power",
            ]);
            const m = raw?.match(/(\d+(?:[.,]\d+)?)/);
            if (m)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueNum: Math.round(Number(m[1].replace(",", "."))),
                });
        } else if (s === "type") {
            if (categorySlug === "headphones") {
                const style = getFeature(fmap, [
                    "wearing style",
                    "ear coupling",
                ]);
                if (style && /in-ear|earbud/i.test(style)) {
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: "tws",
                        optionLabel: "In-ear / TWS",
                    });
                } else if (style) {
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: "on-ear",
                        optionLabel: "On-ear",
                    });
                }
            } else if (categorySlug === "keyboards") {
                const sw = getFeature(fmap, [
                    "keyboard key switch",
                    "keyboard technology",
                ]);
                if (sw && /mech/i.test(sw)) {
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: "mech",
                        optionLabel: "Mechanical",
                    });
                } else if (sw) {
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: "membrane",
                        optionLabel: "Membrane",
                    });
                }
            }
        } else if (s === "panel-type") {
            const raw = getFeature(fmap, ["panel type", "display technology"]);
            const m = raw?.match(
                /\b(QD-OLED|OLED|QLED|Mini LED|IPS|VA|TN|LED|LCD)\b/i,
            );
            if (m) {
                const label =
                    m[1].toUpperCase() === "MINI LED"
                        ? "Mini LED"
                        : m[1].toUpperCase();
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: toSlug(label),
                    optionLabel: label,
                });
            }
        } else if (s === "resolution") {
            const raw = getFeature(fmap, ["hd type", "display resolution"]);
            if (raw) {
                let opt: [string, string] | null = null;
                if (/4k|3840\s*x\s*2160/i.test(raw))
                    opt = ["4k-uhd", "4K Ultra HD"];
                else if (/quad hd|qhd|2560\s*x\s*1440|wqhd/i.test(raw))
                    opt = ["qhd", "Quad HD"];
                else if (/full hd|1920\s*x\s*1080/i.test(raw))
                    opt = ["fhd", "Full HD"];
                else if (/\bhd\b|1366\s*x\s*768/i.test(raw)) opt = ["hd", "HD"];
                if (opt)
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: opt[0],
                        optionLabel: opt[1],
                    });
            }
        } else if (s === "refresh-rate") {
            const raw = getFeature(fmap, [
                "maximum refresh rate",
                "native refresh rate",
            ]);
            const m = raw?.match(/(\d+)/);
            if (m)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueNum: Number(m[1]),
                });
        } else if (s === "smart-tv") {
            const b = parseYesNo(getFeature(fmap, ["smart tv"]));
            if (b !== undefined)
                out.push({ slug: s, isVariant: link.isVariant, valueBool: b });
        } else if (s === "component-type") {
            const comp = COMPONENT_BY_CATID[icecatCatId];
            if (comp)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    optionSlug: comp.slug,
                    optionLabel: comp.label,
                });
        } else if (s === "wifi-standard") {
            const raw = getFeature(fmap, [
                "top wi-fi standard",
                "wi-fi standards",
            ]);
            if (raw) {
                let opt: [string, string] | null = null;
                if (/wi-fi 7|802\.11be/i.test(raw)) opt = ["wifi-7", "Wi-Fi 7"];
                else if (/wi-fi 6e/i.test(raw)) opt = ["wifi-6e", "Wi-Fi 6E"];
                else if (/wi-fi 6|802\.11ax/i.test(raw))
                    opt = ["wifi-6", "Wi-Fi 6"];
                else if (/wi-fi 5|802\.11ac/i.test(raw))
                    opt = ["wifi-5", "Wi-Fi 5"];
                else if (/wi-fi 4|802\.11n/i.test(raw))
                    opt = ["wifi-4", "Wi-Fi 4"];
                if (opt)
                    out.push({
                        slug: s,
                        isVariant: link.isVariant,
                        optionSlug: opt[0],
                        optionLabel: opt[1],
                    });
            }
        } else if (s === "os") {
            const os = getFeature(fmap, ["operating system installed"]);
            if (os)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: os.slice(0, 120),
                });
        } else if (s === "weight") {
            const w = getFeature(fmap, ["weight"]);
            if (w)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: w.slice(0, 60),
                });
        } else if (s === "interface") {
            const val = getFeature(fmap, [
                "interface",
                "device interface",
                "motherboard chipset",
                "processor socket",
            ]);
            if (val)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: val.slice(0, 120),
                });
        } else if (s === "form-factor") {
            const val = getFeature(fmap, [
                "ssd form factor",
                "motherboard form factor",
                "memory form factor",
                "power supply unit (psu) form factor",
            ]);
            if (val)
                out.push({
                    slug: s,
                    isVariant: link.isVariant,
                    valueText: val.slice(0, 80),
                });
        } else if (s === "fast-charging") {
            const b = parseYesNo(getFeature(fmap, ["fast charging"]));
            if (b !== undefined)
                out.push({ slug: s, isVariant: link.isVariant, valueBool: b });
        } else if (s === "ethernet-lan") {
            const b = parseYesNo(getFeature(fmap, ["ethernet lan"]));
            if (b !== undefined)
                out.push({ slug: s, isVariant: link.isVariant, valueBool: b });
        }
    }

    return out;
}

function computeDemoPricing(
    icecatId: string,
    cat: CategoryMapping,
): { price: number; oldPrice: number | null; stock: number } {
    const hash = [...icecatId].reduce(
        (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 10000,
        7,
    );
    const ratio = hash / 10000;
    const raw =
        cat.demoPricePln.min +
        ratio * (cat.demoPricePln.max - cat.demoPricePln.min);
    const price = Math.max(49, Math.round(raw / 50) * 50 - 1);
    const hasDiscount = hash % 3 === 0;
    const oldPrice = hasDiscount
        ? Math.round((price * 1.12) / 50) * 50 - 1
        : null;
    const stock = 3 + (hash % 18);
    return {
        price,
        oldPrice: oldPrice && oldPrice > price ? oldPrice : null,
        stock,
    };
}

async function main() {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(ERRORS_FILE), { recursive: true });

    const candidates: SelectedCandidate[] = JSON.parse(
        fs.readFileSync(CANDIDATES_FILE, "utf8"),
    );
    const catBySlug = new Map(CATEGORY_MAPPINGS.map((c) => [c.slug, c]));

    const products: NormalizedProduct[] = [];
    const errors: {
        icecatId: string;
        categorySlug: string;
        modelName: string;
        reason: string;
    }[] = [];
    const usedSlugs = new Set<string>();
    const usedSkus = new Set<string>();

    for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        const cat = catBySlug.get(cand.categorySlug)!;

        try {
            const payload = await fetchIcecatJson(cand.productId);
            const data = payload?.data;
            const info = data?.GeneralInfo;
            if (!info?.Brand || !info?.Title) {
                throw new Error("Missing Brand or Title in Icecat response");
            }

            const brandName = String(info.Brand).trim();
            const brandSlug = toSlug(brandName, 80);

            const rawTitle = String(info.Title).trim();
            const prodName = String(info.ProductName ?? "").trim();
            const slugBase =
                rawTitle.length <= 85
                    ? rawTitle
                    : prodName.length >= 6
                      ? (prodName
                            .toLowerCase()
                            .startsWith(brandName.toLowerCase())
                            ? prodName
                            : `${brandName} ${prodName}`
                        ).slice(0, 120)
                      : rawTitle.slice(0, 85).trim();
            const displayName = cleanDisplayName(
                brandName,
                prodName,
                rawTitle,
            );

            let slug = toSlug(slugBase, 95);
            if (usedSlugs.has(slug)) {
                slug = toSlug(`${slug}-${cand.productId}`, 110);
            }
            usedSlugs.add(slug);

            let sku = String(info.BrandPartCode ?? cand.prodId ?? "")
                .trim()
                .slice(0, 80);
            if (!sku || usedSkus.has(sku.toLowerCase())) {
                sku = `IC-${cand.productId}`;
            }
            usedSkus.add(sku.toLowerCase());

            const gtinList = Array.isArray(info.GTIN) ? info.GTIN : [];
            const barcode =
                typeof gtinList[0] === "string" && gtinList[0].trim()
                    ? gtinList[0].trim()
                    : null;

            const descRaw =
                info.SummaryDescription?.LongSummaryDescription ||
                info.SummaryDescription?.ShortSummaryDescription ||
                info.Description?.ShortDesc ||
                rawTitle;
            const description = stripHtml(String(descRaw)).slice(0, 2000);

            const candidateUrls: string[] = [];
            const addUrl = (u?: unknown) => {
                if (
                    typeof u === "string" &&
                    u.startsWith("http") &&
                    !candidateUrls.includes(u)
                ) {
                    candidateUrls.push(u);
                }
            };
            addUrl(data?.Image?.HighPic);
            addUrl(data?.Image?.Pic500x500);
            for (const g of data?.Gallery ?? []) {
                addUrl(g?.Pic);
                if (candidateUrls.length >= 6) break;
            }

            const images: { url: string; alt: string; sortOrder: number }[] =
                [];
            for (const imgUrl of candidateUrls) {
                if (images.length >= 3) break;
                const fileName = `${slug}-${images.length + 1}.webp`;
                const filePath = path.join(IMAGES_DIR, fileName);
                try {
                    const ok = await downloadAndConvertImage(imgUrl, filePath);
                    if (ok) {
                        images.push({
                            url: `/images/products/${fileName}`,
                            alt: displayName,
                            sortOrder: images.length,
                        });
                    }
                } catch {}
            }

            if (images.length === 0) {
                throw new Error(
                    "No valid product image passed sharp verification",
                );
            }

            const fmap = buildFeatureMap(data);
            const attributes = extractAttributes(
                cand.categorySlug,
                cand.icecatCatId,
                fmap,
            );
            const pricing = computeDemoPricing(cand.productId, cat);

            products.push({
                icecatId: cand.productId,
                slug,
                name: displayName,
                categorySlug: cand.categorySlug,
                brand: { name: brandName, slug: brandSlug },
                description,
                variant: {
                    sku,
                    barcode,
                    ...pricing,
                },
                images,
                attributes,
            });

            console.log(
                `[${String(i + 1).padStart(3)}/${candidates.length}] OK   | ${cand.categorySlug.padEnd(10)} | imgs:${images.length} | attrs:${String(attributes.length).padStart(2)} | ${displayName}`,
            );
        } catch (err) {
            const reason = err instanceof Error ? err.message : String(err);
            errors.push({
                icecatId: cand.productId,
                categorySlug: cand.categorySlug,
                modelName: cand.modelName,
                reason,
            });
            console.warn(
                `[${String(i + 1).padStart(3)}/${candidates.length}] FAIL | ${cand.categorySlug.padEnd(10)} | ${cand.modelName} -> ${reason}`,
            );
        }
    }

    const output = {
        generatedAt: new Date().toISOString(),
        source: "Open Icecat (Open Content License)",
        pricingNote: "Demonstration prices in PLN for portfolio catalog",
        categories: CATEGORY_MAPPINGS.map(({ slug, name, sortOrder }) => ({
            slug,
            name,
            sortOrder,
        })),
        attributeDefs: Object.values(ATTRIBUTE_DEFS),
        categoryAttributeLinks: CATEGORY_ATTR_LINKS,
        products,
    };

    fs.writeFileSync(OUT_FILE, JSON.stringify(output, null, 2), "utf8");
    fs.writeFileSync(ERRORS_FILE, JSON.stringify(errors, null, 2), "utf8");

    console.log(
        `\nBuilt ${products.length} products (${errors.length} errors) -> storage/catalog.normalized.json`,
    );
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
