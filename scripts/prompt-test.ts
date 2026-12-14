import {
  suntikTargetPromptRichHtml, suntikQtyPromptRichHtml, suntikSummaryRichHtml,
} from "../src/ui.js";
console.log(suntikTargetPromptRichHtml({
  name: "Instagram Likes Indonesia | Max 1K 🇮🇩",
  sell: 21600, min: 10, max: 1000,
  targetHint: "Instagram: @username atau link post https://www.instagram.com/p/xxxx",
}));
console.log("\n---\n");
console.log(suntikQtyPromptRichHtml({ target: "@username", sell: 21600, min: 10, max: 1000 }));
console.log("\n---\n");
console.log(suntikSummaryRichHtml({ name: "Instagram Likes Indonesia | Max 1K 🇮🇩", sell: 21600, target: "@username", qty: 500, price: 10800 }));
