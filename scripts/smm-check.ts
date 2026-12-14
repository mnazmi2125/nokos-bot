import "dotenv/config";
import { q } from "../src/db/index.js";
const main = async () => {
  const rows = await q<any>(
    "SELECT id, status, bz_status, start_count, remains, quantity, updated_at FROM tb_smm_orders ORDER BY id DESC LIMIT 5"
  );
  console.table(rows);
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
