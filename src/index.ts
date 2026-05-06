// src/index.ts
// Main entry point – exports everything the backend (or LLM orchestrator)
// will call to interact with Polymarket.

import dotenv from "dotenv";
dotenv.config();

// ─── Auth ─────────────────────────────────────────────────────────────────────
export {
  buildSigner,
  buildAuthenticatedClient,
  loadCredentialsFromEnv,
  setupApiCredentials,
} from "./modules/authService";

// ─── Markets ──────────────────────────────────────────────────────────────────
export {
  listMarkets,
  getTrendingMarkets,
  getMarketById,
  getMarketBySlug,
  listEvents,
  getEventById,
  searchMarkets,
  formatMarketForVoice,
  formatMarketsListForVoice,
} from "./modules/marketsService";

// ─── Pricing ──────────────────────────────────────────────────────────────────
export {
  getOrderbook,
  getOrderbooks,
  getMarketPrice,
  getMarketPrices,
  getPriceHistory,
  getFeeRate,
  getTickSize,
  formatPriceForVoice,
  formatOrderbookForVoice,
} from "./modules/pricingService";

// ─── Orders ───────────────────────────────────────────────────────────────────
export {
  placeOrder,
  cancelOrder,
  cancelAllOrders,
  cancelOrdersForMarket,
  getOpenOrders,
  getOrderById,
  getUserTrades,
  buildTradeConfirmationMessage,
  buildTradeResultMessage,
} from "./modules/ordersService";

// Portfolio 
export {
  getCurrentPositions,
  getClosedPositions,
  getTotalPortfolioValue,
  formatPositionForVoice,
  formatPortfolioForVoice,
} from "./modules/portfolioService";

// Types 
export * from "./types/polymarket";

// Config 
export { POLYMARKET_URLS, POLYGON_CHAIN_ID } from "./constants";
