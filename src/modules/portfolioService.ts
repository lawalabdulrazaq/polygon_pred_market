// Fetches user positions, closed trades, and portfolio value.
// All endpoints use the public Data API – no auth required (just wallet address).

import { createHttpClient, get } from "../httpClient";
import { POLYMARKET_URLS } from "../constants";
import { UserPosition } from "../types/polymarket";

const dataClient = createHttpClient(POLYMARKET_URLS.DATA);

// Position Fetching
export async function getCurrentPositions(
  walletAddress: string
): Promise<UserPosition[]> {
  return get<UserPosition[]>(dataClient, "/positions", {
    user: walletAddress,
  });
}

export async function getClosedPositions(
  walletAddress: string,
  limit = 20
): Promise<UserPosition[]> {
  return get<UserPosition[]>(dataClient, "/closed-positions", {
    user: walletAddress,
    limit,
  });
}

/**
 * Gets the total estimated value of a user's current open positions in USDC.
 */
export async function getTotalPortfolioValue(
  walletAddress: string
): Promise<{ value: string }> {
  return get<{ value: string }>(dataClient, "/value", {
    user: walletAddress,
  });
}

// Voice-Friendly Helpers
export function formatPositionForVoice(position: UserPosition): string {
  const currentValue = parseFloat(position.currentValue ?? "0");
  const dollars = Math.floor(currentValue);
  const cents = Math.round((currentValue - dollars) * 100);
  const valueStr =
    dollars > 0
      ? `${dollars} dollar${dollars !== 1 ? "s" : ""} and ${cents} cents`
      : `${cents} cents`;

  return (
    `You hold ${position.size} ${position.outcome} shares ` +
    `in "${position.market?.question ?? "this market"}". ` +
    `Current estimated value is ${valueStr}.`
  );
}

export function formatPortfolioForVoice(
  positions: UserPosition[],
  totalValue: string
): string {
  if (positions.length === 0) {
    return "You currently have no open positions.";
  }

  const totalDollars = parseFloat(totalValue).toFixed(2);
  const topPositions = positions.slice(0, 3);

  const positionList = topPositions
    .map(
      (p) =>
        `${p.size} ${p.outcome} shares in "${p.market?.question?.slice(0, 40) ?? "market"}"`
    )
    .join("; ");

  return (
    `Your portfolio is worth approximately ${totalDollars} dollars. ` +
    `You have ${positions.length} open position${positions.length !== 1 ? "s" : ""}. ` +
    `Top holdings: ${positionList}.`
  );
}
