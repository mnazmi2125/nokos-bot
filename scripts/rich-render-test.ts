import {
  orderHistoryRichHtml,
  historyOrderRichHtml,
  historySmmOrderRichHtml,
  historySummary,
  orderCardRichHtml,
  suntikOrderCardRichHtml,
  suntikOrderStatusRichHtml,
} from "../src/ui.js";

const otp = historyOrderRichHtml({
  serviceName: "Telegram <OTP>",
  phone: "6281234567890",
  priceSell: 5000,
  status: "OTP_RECEIVED",
  otpCode: "123456",
  createdAt: new Date().toISOString(),
});
const smm = historySmmOrderRichHtml({
  serviceName: "IG Followers Indo Instant (Murah)",
  target: "@username",
  quantity: 1000,
  priceSell: 2950,
  status: "SENT",
  bz_status: "In progress",
  refunded: 0,
  delivered: 600,
  createdAt: new Date().toISOString(),
});
const page = orderHistoryRichHtml({
  page: 1,
  totalPages: 2,
  total: 15,
  summary: historySummary({ COMPLETED: 8, ACTIVE: 2 }, { COMPLETED: 4, SENT: 1 }),
  cards: [otp, smm],
});
console.log("=== HISTORY ===\n" + page);
console.log("\n=== KARTU OTP ===\n" + orderCardRichHtml({
  serviceName: "Telegram",
  countryEmoji: "🇮🇩",
  countryName: "Indonesia",
  phone: "6281234567890",
  priceSell: 5000,
  balanceAfter: 2017096,
  expiresAt: new Date(Date.now() + 300000).toISOString(),
  status: "OTP_RECEIVED",
  otpCode: "123456",
}));
console.log("\n=== KARTU SUNTIK BARU ===\n" + suntikOrderCardRichHtml({
  bzOrderId: 82324030,
  name: "IG Followers Indo Instant (Murah)",
  target: "@username",
  qty: 1000,
  price: 2950,
  balanceAfter: 2019146,
}));
console.log("\n=== KARTU STATUS AKHIR ===\n" + suntikOrderStatusRichHtml({
  bzOrderId: 82324030,
  name: "IG Followers Indo Instant (Murah)",
  target: "@username",
  qty: 1000,
  price: 2950,
  status: "PARTIAL",
  delivered: 600,
  refund: 1180,
  balanceAfter: 2020326,
}));
