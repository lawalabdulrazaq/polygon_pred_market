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
