"use strict";

// Countries and travel document types used to be stored by their Hungarian name, which could
// not be shown in another language. They are stored as codes now (ISO 3166-1 alpha-2 for the
// countries). A country the visitor typed in ("Egyéb") is not in the list and stays as it is.
const COUNTRY_CODES = {
  Albánia: "AL",
  Andorra: "AD",
  Ausztria: "AT",
  Azerbajdzsán: "AZ",
  Belarusz: "BY",
  Belgium: "BE",
  "Bosznia-Hercegovina": "BA",
  Bulgária: "BG",
  Ciprus: "CY",
  Csehország: "CZ",
  Dánia: "DK",
  Észtország: "EE",
  Finnország: "FI",
  Franciaország: "FR",
  Görögország: "GR",
  Grúzia: "GE",
  Hollandia: "NL",
  Horvátország: "HR",
  Írország: "IE",
  Izland: "IS",
  Kazahsztán: "KZ",
  Koszovó: "XK",
  Lengyelország: "PL",
  Lettország: "LV",
  Liechtenstein: "LI",
  Litvánia: "LT",
  Luxemburg: "LU",
  Macedónia: "MK",
  Magyarország: "HU",
  Málta: "MT",
  Moldova: "MD",
  Monaco: "MC",
  Montenegró: "ME",
  Németország: "DE",
  Norvégia: "NO",
  Olaszország: "IT",
  Oroszország: "RU",
  Portugália: "PT",
  Románia: "RO",
  "San Marino": "SM",
  Spanyolország: "ES",
  Svájc: "CH",
  Svédország: "SE",
  Szerbia: "RS",
  Szlovákia: "SK",
  Szlovénia: "SI",
  Törökország: "TR",
  Ukrajna: "UA",
  Vatikán: "VA",
};

const DOCUMENT_TYPE_CODES = {
  Útlevél: "passport",
  "Személyi igazolvány": "id_card",
  Diákigazolvány: "student_card",
};

async function replaceColumn(knex, table, column, codes) {
  if (!(await knex.schema.hasTable(table)) || !(await knex.schema.hasColumn(table, column))) return;

  for (const [name, code] of Object.entries(codes)) {
    await knex(table).where(column, name).update({ [column]: code });
  }
}

async function replaceInCompanions(knex) {
  const table = "event_signups";
  if (!(await knex.schema.hasTable(table)) || !(await knex.schema.hasColumn(table, "companions"))) return;

  const signups = await knex(table).select("id", "companions").whereNotNull("companions");
  for (const { id, companions: stored } of signups) {
    // SQLite returns the JSON as text, PostgreSQL already parsed
    const companions = typeof stored === "string" ? JSON.parse(stored) : stored;
    if (!Array.isArray(companions) || companions.length === 0) continue;

    const updated = companions.map((companion) => ({
      ...companion,
      birthCountry: COUNTRY_CODES[companion.birthCountry] ?? companion.birthCountry,
      documentType: DOCUMENT_TYPE_CODES[companion.documentType] ?? companion.documentType,
    }));
    await knex(table).where({ id }).update({ companions: JSON.stringify(updated) });
  }
}

module.exports = {
  async up(knex) {
    await replaceColumn(knex, "up_users", "country", COUNTRY_CODES);
    await replaceColumn(knex, "event_signups", "billing_country", COUNTRY_CODES);
    await replaceColumn(knex, "event_signups", "birth_country", COUNTRY_CODES);
    await replaceColumn(knex, "event_signups", "document_type", DOCUMENT_TYPE_CODES);
    await replaceInCompanions(knex);
  },
};
