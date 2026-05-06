// All Polymarket API base URLs and shared constants

export const POLYMARKET_URLS = {
  GAMMA: "https://gamma-api.polymarket.com",

  CLOB: "https://clob.polymarket.com",

  DATA: "https://data-api.polymarket.com",

  WSS: "wss://ws-subscriptions-clob.polymarket.com/ws",
} as const;

export const POLYGON_CHAIN_ID = 137;
export const AMOY_CHAIN_ID = 80002;

export const REQUEST_TIMEOUT_MS = 10_000;

export const DEFAULT_PAGE_LIMIT = 20;
