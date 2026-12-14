import { suntikDetailRichHtml, suntikDetailText } from "../src/ui.js";
const o = {
  name: "IG Followers Indo Instant (Murah)",
  category: "Instagram Followers Indonesia",
  sell: 18000, min: 10, max: 100000,
  refill: false, refillDays: null, cancel: false,
  avgTime: "3 jam 50 menit",
};
console.log(suntikDetailRichHtml(o));
console.log("\n--- refill & cancel true ---\n");
console.log(suntikDetailRichHtml({ ...o, refill: true, refillDays: 30, cancel: true }));
console.log("\n--- fallback markdown ---\n" + suntikDetailText(o));
