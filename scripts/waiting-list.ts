import "dotenv/config";
import { q } from "../src/db/index.js";
const main = async () => {
  const rows = await q<any>("SELECT id, status, bz_order_id, refunded, price_sell, quantity FROM tb_smm_orders ORDER BY id DESC LIMIT 8");
  console.table(rows);
  const w = await q<any>("SELECT id, status FROM tb_smm_orders WHERE status IN ('CREATED','WAITING_FUNDS')");
  console.log("antri/cre:", JSON.stringify(w));
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
