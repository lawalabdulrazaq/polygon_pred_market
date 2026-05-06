// All market discovery and browsing functions (Gamma API – no auth required).

import { createHttpClient, get } from "../httpClient";
import { POLYMARKET_URLS, DEFAULT_PAGE_LIMIT } from "../constants";
import {
  PolymarketMarket,
  PolymarketEvent,
  PaginatedResponse,
  SearchResult,
} from "../types/polymarket";

const gammaClient = createHttpClient(POLYMARKET_URLS.GAMMA);

// Market Listing

/**
 * Fetches a list of active markets.
 *
 * @param limit  - Number of markets to return (default: 20)
 * @param cursor - Pagination cursor from a previous response
 * @param tag    - Filter by tag slug (e.g. "sports", "politics", "crypto")
 */
export async function listMarkets(
  limit = DEFAULT_PAGE_LIMIT,
  cursor?: string,
  tag?: string
): Promise<PaginatedResponse<PolymarketMarket>> {
  return get<PaginatedResponse<PolymarketMarket>>(gammaClient, "/markets", {
    limit,
    next_cursor: cursor,
    tag,
    active: true,
    closed: false,
    // Sort by trading volume so the most active markets come first
    order: "volume",
    ascending: false,
  });
}

export async function getTrendingMarkets(
  limit = 10
): Promise<PolymarketMarket[]> {
  const response = await listMarkets(limit);
  return response.data ?? [];
}

// Market Lookup
export async function getMarketById(
  marketId: string
): Promise<PolymarketMarket> {
  return get<PolymarketMarket>(gammaClient, `/markets/${marketId}`);
}

export async function getMarketBySlug(
  slug: string
): Promise<PolymarketMarket> {
  return get<PolymarketMarket>(gammaClient, `/markets/${slug}`, {
    slug: true,
  });
}

// Event Listing
export async function listEvents(
  limit = DEFAULT_PAGE_LIMIT,
  cursor?: string
): Promise<PaginatedResponse<PolymarketEvent>> {
  return get<PaginatedResponse<PolymarketEvent>>(gammaClient, "/events", {
    limit,
    next_cursor: cursor,
    active: true,
    order: "volume",
    ascending: false,
  });
}

export async function getEventById(eventId: string): Promise<PolymarketEvent> {
  return get<PolymarketEvent>(gammaClient, `/events/${eventId}`);
}

export async function searchMarkets(query: string): Promise<SearchResult> {
  return get<SearchResult>(gammaClient, "/search", { term: query });
}

// Voice-Friendly Helpers
export function formatMarketForVoice(market: PolymarketMarket): string {
  const yesToken = market.tokens?.find((t) => t.outcome === "Yes");
  const yesPrice = yesToken
    ? `${Math.round(yesToken.price * 100)} cents`
    : "unknown";

  const endDate = new Date(market.endDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    `${market.question} ` +
    `Yes is currently trading at ${yesPrice}. ` +
    `This market resolves on ${endDate}.`
  );
}

export function formatMarketsListForVoice(
  markets: PolymarketMarket[],
  maxItems = 3
): string {
  const items = markets.slice(0, maxItems);
  if (items.length === 0) return "No active markets found.";

  const list = items
    .map((m, i) => `${i + 1}. ${m.question}`)
    .join(" ");

  return `Here are ${items.length} active markets: ${list}`;
}
