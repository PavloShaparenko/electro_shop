export interface CategoryMapping {
    slug: string;
    name: string;
    sortOrder: number;
    icecatCatIds: string[];
    /** Approximate range of demo prices in PLN (as in the current seed_catalog.sql) */
    demoPricePln: { min: number; max: number };
}

export const CATEGORY_MAPPINGS: CategoryMapping[] = [
    {
        slug: "phones",
        name: "Phones",
        sortOrder: 1,
        icecatCatIds: ["1893"],
        demoPricePln: { min: 1199, max: 4999 },
    },
    {
        slug: "laptops",
        name: "Laptops",
        sortOrder: 2,
        icecatCatIds: ["151"],
        demoPricePln: { min: 2499, max: 7999 },
    },
    {
        slug: "pcs",
        name: "PCs",
        sortOrder: 3,
        icecatCatIds: ["153", "2282"],
        demoPricePln: { min: 2799, max: 8499 },
    },
    {
        slug: "headphones",
        name: "Headphones",
        sortOrder: 4,
        icecatCatIds: ["1637"],
        demoPricePln: { min: 199, max: 1499 },
    },
    {
        slug: "mice",
        name: "Mice",
        sortOrder: 5,
        icecatCatIds: ["195"],
        demoPricePln: { min: 99, max: 549 },
    },
    {
        slug: "keyboards",
        name: "Keyboards",
        sortOrder: 6,
        icecatCatIds: ["194"],
        demoPricePln: { min: 149, max: 799 },
    },
    {
        slug: "chargers",
        name: "Chargers",
        sortOrder: 7,
        icecatCatIds: ["1399"],
        demoPricePln: { min: 79, max: 399 },
    },
    {
        slug: "monitors",
        name: "Monitors",
        sortOrder: 8,
        icecatCatIds: ["222"],
        demoPricePln: { min: 699, max: 3499 },
    },
    {
        slug: "tvs",
        name: "TVs",
        sortOrder: 9,
        icecatCatIds: ["1584"],
        demoPricePln: { min: 1799, max: 6999 },
    },
    {
        slug: "tablets",
        name: "Tablets",
        sortOrder: 10,
        icecatCatIds: ["897"],
        demoPricePln: { min: 899, max: 3999 },
    },
    {
        slug: "components",
        name: "PC Components",
        sortOrder: 11,
        icecatCatIds: ["1563", "170", "989", "164", "911", "963"],
        demoPricePln: { min: 249, max: 3699 },
    },
    {
        slug: "networking",
        name: "Networking",
        sortOrder: 12,
        icecatCatIds: ["3982"],
        demoPricePln: { min: 199, max: 1299 },
    },
];
