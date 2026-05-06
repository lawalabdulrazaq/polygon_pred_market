// Fetches real-time prices, orderbooks, and spreads from the CLOB API.
// All endpoints here are PUBLIC – no authentication required.

import { createHttpClient, get, post } from "../httpClient";
import { POLYMARKET_URLS } from "../constants";
import { OrderbookSummary, MarketPrice, PriceLevel } from "../types/polymarket";

// The CLOB API client (public read endpoints – no auth needed)
const clobClient = createHttpClient(POLYMARKET_URLS.CLOB);

// Orderbook
export async function getOrderbook(tokenId: string): Promise<OrderbookSummary> {
  return get<OrderbookSummary>(clobClient, "/book", { token_id: tokenId });
}

export async function getOrderbooks(
  tokenIds: string[]
): Promise<OrderbookSummary[]> {
  return post<OrderbookSummary[]>(clobClient, "/books", {
    params: tokenIds.map((id) => ({ token_id: id })),
  });
}

// Prices
export async function getMarketPrice(tokenId: string): Promise<MarketPrice> {
  // Fetch price, midpoint, and spread in parallel for efficiency
  const [priceData, midpointData, spreadData, lastTradeData] =
    await Promise.all([
      get<{ market: string; price: string }>(clobClient, "/price", {
        token_id: tokenId,
        side: "buy",
      }),
      get<{ mid: string }>(clobClient, "/midpoint", { token_id: tokenId }),
      get<{ spread: string }>(clobClient, "/spread", { token_id: tokenId }),
      get<{ price: string }>(clobClient, "/last-trade-price", {
        token_id: tokenId,
      }),
    ]);

  return {
    market: tokenId,
    price: priceData.price,
    bestBid: priceData.price,
    bestAsk: priceData.price,
    spread: spreadData.spread,
    lastTradePrice: lastTradeData.price,
    midpoint: midpointData.mid,
  };
}


export async function getMarketPrices(
  tokenIds: string[]
): Promise<{ market: string; price: string }[]> {
  return post<{ market: string; price: string }[]>(clobClient, "/prices", {
    params: tokenIds.map((id) => ({ token_id: id })),
  });
}

// Price History

/**
 * Gets historical price data for charting or analysis.
 *
 * @param tokenId   - Token ID to get history for
 * @param startTs   - Start unix timestamp
 * @param endTs     - End unix timestamp (defaults to now)
 * @param interval  - Candle interval: "1m" | "5m" | "1h" | "6h" | "1d"
 */
export async function getPriceHistory(
  tokenId: string,
  startTs: number,
  endTs?: number,
  interval: "1m" | "5m" | "1h" | "6h" | "1d" = "1h"
): Promise<{ t: number; p: string }[]> {
  return get(clobClient, "/prices-history", {
    market: tokenId,
    startTs,
    endTs: endTs ?? Math.floor(Date.now() / 1000),
    fidelity: interval,
  });
}

// Fee & Tick Size
export async function getFeeRate(tokenId: string): Promise<number> {
  const data = await get<{ fee_rate_bps: number }>(clobClient, "/fee-rate", {
    token_id: tokenId,
  });
  return data.fee_rate_bps;
}


export async function getTickSize(tokenId: string): Promise<string> {
  const data = await get<{ minimum_tick_size: string }>(
    clobClient,
    "/tick-size",
    { token_id: tokenId }
  );
  return data.minimum_tick_size;
}

// Voice-Friendly Helpers

export function formatPriceForVoice(price: MarketPrice): string {
  const pricePercent = Math.round(parseFloat(price.midpoint) * 100);
  const spreadCents = Math.round(parseFloat(price.spread) * 100);

  return (
    `Yes shares are trading at ${pricePercent} cents. ` +
    `The spread is ${spreadCents} cents. ` +
    `Last trade was at ${Math.round(parseFloat(price.lastTradePrice) * 100)} cents.`
  );
}

export function formatOrderbookForVoice(book: OrderbookSummary): string {
  const topBid: PriceLevel | undefined = book.bids[0];
  const topAsk: PriceLevel | undefined = book.asks[0];

  const bidStr = topBid
    ? `Best buy offer is ${Math.round(parseFloat(topBid.price) * 100)} cents for ${topBid.size} shares`
    : "No buyers currently";

  const askStr = topAsk
    ? `Best sell offer is ${Math.round(parseFloat(topAsk.price) * 100)} cents for ${topAsk.size} shares`
    : "No sellers currently";

  return `${bidStr}. ${askStr}.`;
}
