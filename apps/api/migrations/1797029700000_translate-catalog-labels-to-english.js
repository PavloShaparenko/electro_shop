/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 */
export const up = (pgm) => {
    pgm.sql(`
        UPDATE categories AS c
        SET name = labels.name
        FROM (VALUES
            ('phones', 'Phones'),
            ('laptops', 'Laptops'),
            ('pcs', 'PCs'),
            ('headphones', 'Headphones'),
            ('mice', 'Mice'),
            ('keyboards', 'Keyboards'),
            ('chargers', 'Chargers')
        ) AS labels(slug, name)
        WHERE c.slug = labels.slug;

        UPDATE attributes AS a
        SET name = labels.name,
            unit = COALESCE(labels.unit, a.unit)
        FROM (VALUES
            ('brand', 'Brand', NULL::TEXT),
            ('color', 'Color', NULL::TEXT),
            ('screen_size', 'Screen size', 'in'),
            ('ram', 'RAM', NULL::TEXT),
            ('storage', 'Storage', NULL::TEXT),
            ('cpu', 'Processor', NULL::TEXT),
            ('gpu', 'Graphics card', NULL::TEXT),
            ('type', 'Type', NULL::TEXT),
            ('connector', 'Connector', NULL::TEXT),
            ('wattage', 'Power', NULL::TEXT),
            ('backlight', 'Backlight', NULL::TEXT),
            ('wireless', 'Wireless', NULL::TEXT)
        ) AS labels(slug, name, unit)
        WHERE a.slug = labels.slug;

        UPDATE attribute_options AS ao
        SET label = labels.label
        FROM attributes AS a,
             (VALUES
                ('color', 'black', 'Black'),
                ('color', 'white', 'White'),
                ('color', 'blue', 'Blue'),
                ('color', 'silver', 'Silver'),
                ('type', 'on-ear', 'On-ear'),
                ('type', 'mech', 'Mechanical'),
                ('type', 'membrane', 'Membrane')
             ) AS labels(attribute_slug, option_slug, label)
        WHERE ao.attribute_id = a.id
          AND a.slug = labels.attribute_slug
          AND ao.slug = labels.option_slug;
    `);
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 */
export const down = (pgm) => {
    pgm.sql(`
        UPDATE categories AS c
        SET name = labels.name
        FROM (VALUES
            ('phones', 'Telefony'),
            ('laptops', 'Laptopy'),
            ('pcs', 'Komputery PC'),
            ('headphones', 'Słuchawki'),
            ('mice', 'Myszy'),
            ('keyboards', 'Klawiatury'),
            ('chargers', 'Ładowarki')
        ) AS labels(slug, name)
        WHERE c.slug = labels.slug;

        UPDATE attributes AS a
        SET name = labels.name,
            unit = COALESCE(labels.unit, a.unit)
        FROM (VALUES
            ('brand', 'Marka', NULL::TEXT),
            ('color', 'Kolor', NULL::TEXT),
            ('screen_size', 'Przekątna', 'cal'),
            ('ram', 'Pamięć RAM', NULL::TEXT),
            ('storage', 'Pamięć', NULL::TEXT),
            ('cpu', 'Procesor', NULL::TEXT),
            ('gpu', 'Karta graficzna', NULL::TEXT),
            ('type', 'Typ', NULL::TEXT),
            ('connector', 'Złącze', NULL::TEXT),
            ('wattage', 'Moc', NULL::TEXT),
            ('backlight', 'Podświetlenie', NULL::TEXT),
            ('wireless', 'Bezprzewodowy', NULL::TEXT)
        ) AS labels(slug, name, unit)
        WHERE a.slug = labels.slug;

        UPDATE attribute_options AS ao
        SET label = labels.label
        FROM attributes AS a,
             (VALUES
                ('color', 'black', 'Czarny'),
                ('color', 'white', 'Biały'),
                ('color', 'blue', 'Niebieski'),
                ('color', 'silver', 'Srebrny'),
                ('type', 'on-ear', 'Nauszne'),
                ('type', 'mech', 'Mechaniczna'),
                ('type', 'membrane', 'Membranowa')
             ) AS labels(attribute_slug, option_slug, label)
        WHERE ao.attribute_id = a.id
          AND a.slug = labels.attribute_slug
          AND ao.slug = labels.option_slug;
    `);
};
