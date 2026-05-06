// Handles all trade execution: placing, canceling, and checking orders.
import { ClobClient, Side, OrderType } from "@polymarket/clob-client-v2";
import {
  CreateOrderParams,
  OrderResponse,
  OpenOrder,
  UserTrade,
} from "../types/polymarket";
import { createHttpClient, get } from "../httpClient";
import { POLYMARKET_URLS } from "../constants";

// Core Order Functions

  // SAFETY: Only call this AFTER the user has confirmed all details twice
 
export async function placeOrder(
  clobClient: ClobClient,
  params: CreateOrderParams
): Promise<OrderResponse> {
  if (params.price < 0.01 || params.price > 0.99) {
    throw new Error(
      `Invalid price: ${params.price}. Must be between 0.01 and 0.99.`
    );
  }
  if (params.size <= 0) {
    throw new Error(`Invalid size: ${params.size}. Must be greater than 0.`);
  }

  const side = params.side === "BUY" ? Side.BUY : Side.SELL;

  const response = await clobClient.createAndPostOrder(
    {
      tokenID: params.tokenId,
      price: params.price,
      size: params.size,
      side,
      expiration: params.expiration ?? 0,
    },
    {
      tickSize: "0.01",
      negRisk: false,
    },
    OrderType.GTC
  );

  return {
    orderId: (response as any).orderID ?? (response as any).id ?? "",
    status: (response as any).status ?? "unmatched",
    errorMsg: (response as any).errorMsg,
  };
}

// Cancels a single open order by its order ID.
export async function cancelOrder(
  clobClient: ClobClient,
  orderId: string
): Promise<void> {
  await clobClient.cancelOrder({ orderID: orderId });
}

// Cancels all open orders for the authenticated user.
export async function cancelAllOrders(clobClient: ClobClient): Promise<void> {
  await clobClient.cancelAll();
}

// Cancels all open orders for a specific market.
export async function cancelOrdersForMarket(
  clobClient: ClobClient,
  marketId: string
): Promise<void> {
  await clobClient.cancelMarketOrders({ market: marketId });
}

// Order Querying
export async function getOpenOrders(
  clobClient: ClobClient
): Promise<OpenOrder[]> {
  const response = await clobClient.getOrder({} as string);
  return (response ?? []) as unknown as OpenOrder[];
}


export async function getOrderById(
  clobClient: ClobClient,
  orderId: string
): Promise<OpenOrder> {
  const response = await clobClient.getOrder(orderId);
  return response as unknown as OpenOrder;
}

// Trade History
const dataClient = createHttpClient(POLYMARKET_URLS.DATA);

export async function getUserTrades(
  walletAddress: string,
  limit = 20
): Promise<UserTrade[]> {
  return get<UserTrade[]>(dataClient, "/trades", {
    maker_address: walletAddress,
    limit,
  });
}

// Confirmation Helpers
export function buildTradeConfirmationMessage(
  params: CreateOrderParams,
  marketQuestion: string
): string {
  const totalCost = (params.price * params.size).toFixed(2);
  const priceInCents = Math.round(params.price * 100);
  const dollars = Math.floor(parseFloat(totalCost));
  const cents = Math.round((parseFloat(totalCost) - dollars) * 100);

  const costStr =
    dollars > 0
      ? `${dollars} dollar${dollars !== 1 ? "s" : ""} and ${cents} cents`
      : `${cents} cents`;

  return (
    `You are about to ${params.side} ${params.size} ` +
    `${params.side === "BUY" ? "Yes" : "No"} shares ` +
    `on "${marketQuestion}". ` +
    `Price is ${priceInCents} cents per share. ` +
    `Total ${params.side === "BUY" ? "cost" : "proceeds"} is approximately ${costStr}. ` +
    `Say confirm to proceed, or cancel to abort.`
  );
}

// Generates a spoken result message after an order is placed.
 
export function buildTradeResultMessage(
  result: OrderResponse,
  params: CreateOrderParams
): string {
  if (result.status === "matched") {
    return (
      `Your order was filled successfully. ` +
      `You ${params.side === "BUY" ? "bought" : "sold"} ${params.size} shares.`
    );
  }
  if (result.status === "unmatched") {
    return (
      `Your order has been placed and is waiting to be matched. ` +
      `Order ID: ${result.orderId.slice(0, 8)}.`
    );
  }
  if (result.status === "canceled") {
    return `Your order was canceled. ${result.errorMsg ?? ""}`.trim();
  }
  return `Order placed with status: ${result.status}.`;
}