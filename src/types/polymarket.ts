// Market & Event Types
export interface PolymarketMarket {
  id: string;
  question: string;
  slug: string;
  conditionId: string;
  description: string;
  endDate: string;
  active: boolean;
  closed: boolean;
  tokens: MarketToken[];
  volume: string;
  liquidity: string;
  outcomes: string[];
  outcomePrices: string[];
  tags?: string[];
}

export interface MarketToken {
  token_id: string;
  outcome: string;
  price: number;
  winner: boolean;
}

export interface PolymarketEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  markets: PolymarketMarket[];
  startDate: string;
  endDate: string;
  volume: string;
  tags: string[];
}

// Orderbook & Pricing Types
export interface OrderbookSummary {
  market: string;
  asset_id: string;
  bids: PriceLevel[];
  asks: PriceLevel[];
  hash: string;
}

export interface PriceLevel {
  price: string;
  size: string;
}

export interface MarketPrice {
  market: string;
  price: string;
  bestBid: string;
  bestAsk: string;
  spread: string;
  lastTradePrice: string;
  midpoint: string;
}

// Order Types
export type OrderSide = "BUY" | "SELL";
export type OrderType = "GTC" | "FOK" | "GTD"; 

export interface CreateOrderParams {
  tokenId: string;
  price: number;
  size: number;
  side: OrderSide;
  orderType?: OrderType;
  expiration?: number;
}

export interface OrderResponse {
  orderId: string;
  status: "matched" | "delayed" | "unmatched" | "canceled";
  takerAmount?: string;
  makerAmount?: string;
  errorMsg?: string;
}

export interface OpenOrder {
  id: string;
  market: string;
  asset_id: string;
  side: OrderSide;
  price: string;
  original_size: string;
  size_matched: string;
  size_remaining: string;
  status: string;
  created_at: number;
  expiration?: number;
  outcome: string;
  question: string;
}

// Portfolio / Position Types
export interface UserPosition {
  asset: string;
  conditionId: string;
  market: PolymarketMarket;
  size: string;
  avgPrice: string;
  currentValue: string;
  outcome: string;
  cashBalance?: string;
}

export interface UserTrade {
  id: string;
  taker_order_id: string;
  market: string;
  asset_id: string;
  side: OrderSide;
  size: string;
  fee_rate_bps: string;
  price: string;
  status: string;
  match_time: string;
  last_update: string;
  outcome: string;
  bucket_index: number;
  owner: string;
  maker_orders: MakerOrder[];
  transaction_hash: string;
}

export interface MakerOrder {
  order_id: string;
  maker_address: string;
  matched_amount: string;
  fee: string;
}

// Auth Types
export interface ApiCredentials {
  key: string;
  secret: string;
  passphrase: string;
}

// Search Types
export interface SearchResult {
  markets: PolymarketMarket[];
  events: PolymarketEvent[];
  profiles: unknown[];
}

// Common Response Wrappers
export interface PaginatedResponse<T> {
  data: T[];
  next_cursor?: string;
  limit: number;
  count: number;
}

export interface ApiError {
  error: string;
  status: number;
  message: string;
}

// Solana & Cross-Chain Types
import type { Connection, Transaction } from "@solana/web3.js";

export interface SolanaCredentials {
  publicKey: string;
  secretKey: string;
}

export interface SolanaWallet {
  publicKey: string;
  isValid: boolean;
}

export interface SolanaWalletAdapter {
  publicKey: string;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
  signAllTransactions?: (transactions: Transaction[]) => Promise<Transaction[]>;
  sendTransaction?: (transaction: Transaction, connection: Connection) => Promise<string>;
}

export interface CrossChainDepositParams {
  sourceChain: "solana" | "ethereum";
  walletAddress: string;
  amount: number; // Decimal amount in SOL or ETH units
  destinationAddress: string;
  autoSwap?: boolean; // Auto-swap to USDC after bridging
  walletAdapter?: SolanaWalletAdapter; // optional connected Solana wallet adapter
}

export interface BridgeTransaction {
  bridgeTxId: string;
  sourceChain: string;
  destinationChain: string;
  tokenSymbol: string;
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
  status: "pending" | "confirmed" | "completed" | "failed";
  wrappedTokenAddress?: string;
  depositTxHash?: string;
  timestamp: number;
  estimatedCompletionTime?: number;
}

export interface SwapQuote {
  inputToken: string;
  outputToken: string;
  inputAmount: string;
  outputAmount: string;
  priceImpact: string;
  fee: string;
  route: string[];
}

export interface SwapTransaction {
  swapTxId: string;
  inputToken: string;
  outputToken: string;
  inputAmount: string;
  outputAmount: string;
  actualAmount: string;
  status: "pending" | "confirmed" | "completed" | "failed";
  hash: string;
  timestamp: number;
  slippage: string;
}

export interface DepositWithdrawalRecord {
  id: string;
  type: "deposit" | "withdrawal";
  sourceChain: "solana" | "ethereum";
  walletAddress: string;
  originalAmount: string;
  originalToken: string;
  usdcAmount: string;
  bridgeTransaction?: BridgeTransaction;
  swapTransaction?: SwapTransaction;
  status: "initiated" | "bridging" | "swapping" | "completed" | "failed";
  createdAt: number;
  completedAt?: number;
  errorMessage?: string;
}

export interface AutoSwapConfig {
  enabled: boolean;
  slippageTolerance: number; // In percentage (e.g., 0.5)
  maxPriceImpact: number;
  gasMultiplier: number;
}
