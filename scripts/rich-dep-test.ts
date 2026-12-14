import { depositHistoryRichHtml, historyDepositRichHtml, depositSummary, historyDepositText } from "../src/ui.js";
const now = new Date().toISOString();
console.log(depositHistoryRichHtml({
  page: 1, totalPages: 2, total: 9, totalMasuk: 185000,
  summary: depositSummary({ PAID: 6, PENDING: 2, EXPIRED: 1 }),
  cards: [
    historyDepositRichHtml({ amount: 50000, externalId: "DEP-20261212-XYZ", status: "PAID", createdAt: now }),
    historyDepositRichHtml({ amount: 10000, externalId: "DEP-20261212-ABC", status: "PENDING", createdAt: now }),
    historyDepositRichHtml({ amount: 2000, externalId: "DEP-20261211-QQQ", status: "EXPIRED", createdAt: now }),
  ],
}));
console.log("\n--- fallback markdown ---\n");
console.log(historyDepositText({ idx: 0, amount: 50000, externalId: "DEP-1", status: "PAID", createdAt: now }));
