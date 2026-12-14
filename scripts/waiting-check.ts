import "dotenv/config";
import { q1, qExec } from "../src/db/index.js";
const main = async () => {
  const r = await q1<any>("SHOW COLUMNS FROM tb_smm_orders WHERE Field='status'");
  console.log("status type:", r?.Type);
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
