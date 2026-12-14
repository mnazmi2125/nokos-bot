import "dotenv/config";
import { bzServices } from "../src/providers/buzzerpanel/client.js";
const main = async () => {
  const all = await bzServices();
  const cats = [...new Set(all.map((s) => s.category))]
    .filter((c) => /youtube/i.test(c));
  console.log(cats.join("\n"));
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
