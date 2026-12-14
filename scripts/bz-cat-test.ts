import "dotenv/config";
import { listPlatforms, listCategories, listServices, sellPrice, getMarginPct } from "../src/providers/buzzerpanel/catalog.js";

const main = async () => {
  for (const p of listPlatforms()) {
    const cats = await listCategories(p.key);
    console.log(p.emoji, p.key, "->", cats.length, "kategori");
    for (const c of cats) {
      const svcs = await listServices(p.key, c);
      const s = svcs[0];
      console.log("   -", c, "|", svcs.length, "layanan | termurah rate", s.rate, "-> jual", await sellPrice(Number(s.rate)));
    }
  }
  console.log("margin:", await getMarginPct(), "%");
  const bogus = await listServices("instagram", "Telegram PREMIUM Members");
  console.log("lintas platform ditolak:", bogus.length === 0);
};
main().then(() => process.exit(0));
