// Mapping negara tiger-sms → ISO2 + emoji bendera.
// tiger-sms hanya mengirim { id, rus, eng, chn } (tanpa ISO), jadi kami
// petakan lewat nama Inggrisnya ke daftar ISO 3166-1 alpha-2 via Intl.

const ISO2 =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO " +
  "JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR " +
  "MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO " +
  "RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV " +
  "TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW";

const disp = new Intl.DisplayNames(["en"], { type: "region" });

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// nama normal (CLDR) → ISO2
const nameToIso = new Map<string, string>();
for (const iso of ISO2.split(" ")) {
  let name = "";
  try {
    name = disp.of(iso) ?? "";
  } catch {
    continue;
  }
  if (!name || /unknown/i.test(name)) continue;
  nameToIso.set(norm(name), iso);
}

// Alias: nama yang kemungkinan berbeda antara tiger-sms dan CLDR
const ALIASES: Record<string, string> = {
  usa: "US",
  "united states of america": "US",
  uk: "GB",
  "great britain": "GB",
  russia: "RU",
  "south korea": "KR",
  "north korea": "KP",
  vietnam: "VN",
  "czech republic": "CZ",
  "ivory coast": "CI",
  turkey: "TR",
  "turkiye": "TR",
  myanmar: "MM",
  "burma": "MM",
  laos: "LA",
  "bolivia plurinational state of": "BO",
  "venezuela bolivarian republic of": "VE",
  "iran islamic republic of": "IR",
  "syrian arab republic": "SY",
  "palestine state of": "PS",
  "moldova republic of": "MD",
  "tanzania united republic of": "TZ",
  "congo democratic republic of the": "CD",
  "korea republic of": "KR",
  "lao people s democratic republic": "LA",
  "brunei darussalam": "BN",
  "cabo verde": "CV",
  "swaziland": "SZ",
  "eswatini": "SZ",
  "macedonia north": "MK",
  "macao": "MO",
  "hong kong": "HK",
  "reunion": "RE",
  "curacao": "CW",
  "bonaire saint eustatius and saba": "BQ",
  "saint helena ascension and Tristan da Cunha": "SH",
  // Nama khusus tiger-sms (ditemukan dari data asli)
  argentinas: "AR",
  congo: "CG",
  "dr congo": "CD",
  "cote d ivoire ivory coast": "CI",
  korea: "KR",
  "lao people s": "LA",
  macau: "MO",
  macedonia: "MK",
  palestine: "PS",
  "saint kitts and nevis": "KN",
  "saint lucia": "LC",
  "saint vincent": "VC",
  "united states vip": "US",
  "united states virt": "US",
};

/** Cari ISO2 dari nama negara Inggris; null kalau tidak dikenal. */
export function iso2FromName(name: string): string | null {
  const k = norm(name);
  if (ALIASES[k]) return ALIASES[k];
  // coba juga tanpa kata sambung umum ("of", "the")
  const stripped = k.replace(/\b(of|the|and|republic|state)\b/g, " ").replace(/\s+/g, " ").trim();
  return nameToIso.get(k) ?? nameToIso.get(stripped) ?? null;
}

/** Emoji bendera dari ISO2 (regional indicator); fallback 🌐. */
export function flagFromIso(iso: string | null): string {
  if (!iso || iso.length !== 2) return "🌐";
  const cp = (c: number) => 0x1f1e6 + (c - 65);
  return String.fromCodePoint(cp(iso.charCodeAt(0)), cp(iso.charCodeAt(1)));
}
