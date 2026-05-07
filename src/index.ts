// src/index.ts
// Main entry point – exports everything the backend (or LLM orchestrator)
// will call to interact with Polymarket.

import dotenv from "dotenv";
dotenv.config();

// Auth
export {
  buildSigner,
  buildAuthenticatedClient,
  loadCredentialsFromEnv,
  setupApiCredentials,
} from "./modules/authService";

// Markets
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

// Pricing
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

// Orders 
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

// Solana Integration
export {
  getSolanaConnection,
  generateSolanaKeypair,
  loadSolanaKeypairFromEnv,
  isValidSolanaAddress,
  getSolanaWallet,
  getSolBalance,
  deriveSolanaAddress,
  validateTransactionSignature,
  sendSolanaTransferWithAdapter,
} from "./modules/solanaAuthService";

// Cross-Chain Bridge
export {
  initiateBridgeTransfer,
  checkBridgeStatus,
  getWrappedTokenAddress,
  calculateBridgeFee,
  simulateBridgeTransfer,
  getBridgeHistory,
} from "./modules/bridgeService";

// Automated Swaps
export {
  getSwapQuote,
  validateSwapQuote,
  executeSwap,
  checkSwapStatus,
  getSwapHistory,
  estimateSwapGas,
  getTokenPrice,
  buildSwapRoute,
} from "./modules/swapService";

// Deposit/Withdrawal Orchestration
export {
  processAutoSwapDeposit,
  processAutoSwapWithdrawal,
  getDepositRecord,
  getWalletRecords,
  getWalletStats,
} from "./modules/depositWithdrawalService";

// Types 
export * from "./types/polymarket";

// Config 
export { POLYMARKET_URLS, POLYGON_CHAIN_ID } from "./constants";
