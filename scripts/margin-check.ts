import "dotenv/config";
import { q1 } from "../src/db/index.js";
import { getMarginPct } from "../src/providers/buzzerpanel/catalog.js";
const main = async () => {
  const r = await q1<any>("SELECT * FROM tb_settings WHERE `key` LIKE '%margin%' OR `key` LIKE '%smm%'");
  console.log("tb_settings:", r);
  console.log("getMarginPct() =", await getMarginPct());
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
