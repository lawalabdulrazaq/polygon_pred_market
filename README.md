# Polymarket API Module

> Part of the **Voice-First Prediction Market App** backend.  
> This module handles all Polymarket API communication: market discovery, real-time pricing, trade execution, and portfolio tracking.

---

## 🎯 What This Entire Codebase Does

This is a **complete TypeScript SDK** that wraps the Polymarket prediction market platform. It allows your backend to:

1. **Discover & Browse Markets** – Search trending prediction markets (sports, crypto, politics, weather, etc.)
2. **Get Real-Time Pricing** – Fetch current bid/ask spreads, order books, and price history
3. **Execute Trades** – Buy and sell shares in prediction markets (with safety confirmations)
4. **Track Portfolios** – View user positions, P&L, and trade history
5. **Handle Authentication** – Manage wallet signing and API credential generation

The code is **modular, type-safe, and production-ready**, designed to respond to backend requests with complete market data and execution capabilities.

---

## What This Module Does

| Feature | What it does | Auth needed? |
|---|---|---|
| **Market Discovery** | List, search, and browse markets/events | ❌ No |
| **Pricing & Orderbook** | Real-time prices, bid/ask spreads, history | ❌ No |
| **Trade Execution** | Place and cancel orders | ✅ Yes |
| **Portfolio Tracking** | View positions and trade history | ❌ No |
| **Solana Integration** | Deposit/withdraw SOL with automatic bridge & swap | ✅ Yes* |

*Solana integration: Requires Solana wallet + auto-handles bridging & swapping

---

## 🌉 NEW: Solana Integration (Cross-Chain Deposits/Withdrawals)

This module now supports **Solana users**! Deposits and withdrawals are fully automated:

```
SOL Wallet (Solana)
    ↓
[Automatic: Bridge to Polygon via Wormhole]
    ↓
wSOL (Polygon)
    ↓
[Automatic: Swap wSOL → USDC via Uniswap V3]
    ↓
USDC Ready for Trading 🎉
```

**Features:**
- ✅ Connected wallet support (Phantom, Backpack, Magic Eden, etc.)
- ✅ Automatic cross-chain bridging (Wormhole protocol)
- ✅ Automatic token swapping (Uniswap V3)
- ✅ Real-time quote validation
- ✅ Configurable slippage & price impact limits
- ✅ Complete transaction tracking
- ✅ Error recovery & monitoring

**See [`SOLANA_INTEGRATION.md`](./SOLANA_INTEGRATION.md) for complete documentation including Phantom wallet setup.**

Quick start with connected wallet:
```typescript
import { processAutoSwapDeposit } from "polymarket-api";

// User connects Phantom or other Solana wallet
const walletAdapter = {
  publicKey: userPublicKey,
  signTransaction: (tx) => provider.signTransaction(tx),
  sendTransaction: (tx, conn) => provider.signAndSendTransaction(tx),
};

// Deposit 10 SOL - wallet signs & sends the transaction
const deposit = await processAutoSwapDeposit({
  sourceChain: "solana",
  walletAddress: userPublicKey,
  amount: 10, // SOL
  destinationAddress: "0x742d...", // Polygon address
  autoSwap: true,
  walletAdapter, // Connected wallet
});

console.log(`Status: ${deposit.status}`);
console.log(`Received: ${deposit.usdcAmount} USDC`);
console.log(`Bridge TX: ${deposit.bridgeTransaction?.depositTxHash}`);
```

Or without adapter (mock flow):
```typescript
// User deposits 10 SOL → automatically converted to USDC
const deposit = await processAutoSwapDeposit({
  sourceChain: "solana",
  walletAddress: "EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc",
  amount: 10, // SOL
  destinationAddress: "0x742d...", // Polygon address
  autoSwap: true
});

console.log(`Status: ${deposit.status}`);
console.log(`Received: ${deposit.usdcAmount} USDC`);
```

---

## The 3 Polymarket APIs

Polymarket uses 3 separate API servers. This module connects to all of them:

```
Gamma API  (https://gamma-api.polymarket.com)   ← Market/event data (public)
Data API   (https://data-api.polymarket.com)    ← User positions/trades (public)
CLOB API   (https://clob.polymarket.com)         ← Orderbook + trading (mix of public + auth)
```

---

## Project Structure & What Each File Does

```
polymarket-api/
├── src/
│   ├── constants.ts              # Shared constants (API URLs, timeouts, pagination limits)
│   ├── types/
│   │   └── polymarket.ts         # TypeScript interfaces for all API response shapes (+ Solana types)
│   ├── httpClient.ts             # Reusable axios HTTP client with error handling
│   ├── auth/
│   │   ├── setupCredentials.ts   # CLI script to generate L2 API credentials (one-time)
│   │   ├── setupSolanaCredentials.ts  # CLI script to generate Solana keypair
│   │   └── (authService.ts is in modules/)
│   ├── modules/
│   │   ├── authService.ts          # L1/L2 authentication: wallet signing + API credential setup
│   │   ├── solanaAuthService.ts    # NEW: Solana wallet management & validation
│   │   ├── bridgeService.ts        # NEW: Cross-chain bridging (Wormhole protocol)
│   │   ├── swapService.ts          # NEW: Token swapping (Uniswap V3 on Polygon)
│   │   ├── depositWithdrawalService.ts # NEW: End-to-end deposit/withdrawal orchestration
│   │   ├── marketsService.ts       # Market discovery: list, search, fetch markets & events
│   │   ├── pricingService.ts       # Price data: orderbooks, bid/ask, history, spreads
│   │   ├── ordersService.ts        # Trade execution: place, cancel, and query orders + confirmations
│   │   └── portfolioService.ts     # Portfolio management: positions, trades, and portfolio value
│   ├── examples/
│   │   └── solanaIntegrationExample.ts  # NEW: Usage examples for Solana integration
│   └── index.ts                  # Main export barrel (what the backend imports)
├── .env.example                  # Template for environment variables
├── .env                          # Your actual secrets (in .gitignore)
├── package.json                  # Dependencies and build scripts
├── tsconfig.json                 # TypeScript configuration
├── README.md                     # This file
├── SOLANA_INTEGRATION.md         # NEW: Complete Solana integration guide
└── docs/
    └── [additional docs]
```

---

## 🧩 Module Breakdown: What Each File Does

### **1. `constants.ts`** – Configuration Hub
```typescript
// What it does:
// - Defines all 3 Polymarket API URLs (Gamma, CLOB, Data)
// - Sets request timeout (10 seconds)
// - Defines default pagination limit (20 results)
// - Specifies Polygon network chain ID

// Used by: All other modules when making HTTP requests
// Example: const client = createHttpClient(POLYMARKET_URLS.GAMMA);
```

### **2. `types/polymarket.ts`** – Data Schemas
```typescript
// What it does:
// - Defines TypeScript interfaces for ALL API responses
// - Ensures type safety throughout the codebase
// - Documents the shape of markets, orders, positions, prices, etc.

// Key interfaces:
// - PolymarketMarket      → A single market with question, prices, tokens
// - OrderbookSummary     → Bid/ask levels for a market
// - CreateOrderParams    → Parameters for placing a trade
// - UserPosition         → Shares held in a market
// - UserTrade           → Historical trade record
// - ApiCredentials      → L2 API key/secret/passphrase
```

### **3. `httpClient.ts`** – HTTP Abstraction Layer
```typescript
// What it does:
// - Creates reusable axios HTTP clients for any API endpoint
// - Handles request/response interceptors
// - Normalizes and logs errors consistently
// - Provides generic GET/POST/DELETE helpers with type safety

// Exports:
// - createHttpClient()  → Create a pre-configured axios instance
// - get<T>()           → Type-safe GET request
// - post<T>()          → Type-safe POST request
// - del<T>()           → Type-safe DELETE request
// - PolymarketApiError → Custom error class for API failures

// Used by: Every service module for making requests
```

### **4. `modules/authService.ts`** – Wallet & API Authentication

**Purpose**: Handle both L1 (wallet signing) and L2 (API credentials) authentication.

**Functions**:
```typescript
buildSigner()
// Returns: viem wallet signer + account
// Does: Creates a signer from your PRIVATE_KEY env var
// Usage: Internal – used by buildAuthenticatedClient()
// Example: const { signer, account } = buildSigner();

setupApiCredentials()
// Returns: ApiCredentials { key, secret, passphrase }
// Does: Signs a message with your wallet, sends to Polymarket to generate L2 creds
// Usage: Run once via setupCredentials.ts CLI script
// Example: const creds = await setupApiCredentials();

loadCredentialsFromEnv()
// Returns: ApiCredentials loaded from .env
// Does: Validates that POLY_API_KEY, POLY_SECRET, POLY_PASSPHRASE are set
// Usage: Internal – used by buildAuthenticatedClient()
// Example: const creds = loadCredentialsFromEnv();

buildAuthenticatedClient(signatureType = 0)
// Returns: ClobClient ready for authenticated trading
// Does: Combines L1 signer + L2 credentials into one authenticated client
// Usage: Call before placing trades
// Example: const client = buildAuthenticatedClient(0); // 0 = EOA wallet
```

### **5. `modules/marketsService.ts`** – Market Discovery & Browsing

**Purpose**: Find, search, and fetch prediction markets.

**Functions**:
```typescript
listMarkets(limit, cursor, tag)
// Returns: PaginatedResponse<PolymarketMarket>
// Does: Fetches active markets, sorted by volume (most traded first)
// Params: limit (how many), cursor (for pagination), tag (filter by category)
// Example: const markets = await listMarkets(10, undefined, "sports");

getTrendingMarkets(limit)
// Returns: PolymarketMarket[]
// Does: Returns the TOP X most-traded markets right now
// Usage: For "what's popular?" voice queries
// Example: const hot = await getTrendingMarkets(5);

getMarketById(marketId)
// Returns: PolymarketMarket
// Does: Fetches a specific market by its ID
// Example: const market = await getMarketById("0x123abc");

getMarketBySlug(slug)
// Returns: PolymarketMarket
// Does: Fetches a market by human-readable slug (URL-safe name)
// Example: const market = await getMarketBySlug("will-biden-win-2024");

listEvents(limit, cursor)
// Returns: PaginatedResponse<PolymarketEvent>
// Does: Lists prediction event categories (e.g., "2024 Elections")
// Example: const events = await listEvents(20);

getEventById(eventId)
// Returns: PolymarketEvent
// Does: Fetches a specific event + all its markets
// Example: const event = await getEventById("elections-2024");

searchMarkets(query)
// Returns: SearchResult
// Does: Full-text search across all markets
// Example: const results = await searchMarkets("bitcoin");

formatMarketForVoice(market)
// Returns: string (human-readable sentence)
// Does: Converts market data into spoken description
// Example: "Will Bitcoin hit 100k? Yes shares are at 65 cents."

formatMarketsListForVoice(markets)
// Returns: string (full spoken list)
// Does: Formats multiple markets for voice output
// Example: "Here are 3 popular markets: 1. Will X... 2. Will Y..."
```

### **6. `modules/pricingService.ts`** – Real-Time Market Prices & Orderbooks

**Purpose**: Get current prices, spreads, bid/ask levels, and historical pricing.

**Functions**:
```typescript
getOrderbook(tokenId)
// Returns: OrderbookSummary { bids, asks, hash }
// Does: Fetches all open buy/sell orders for a market outcome
// Bids: Sorted descending (highest buyers first)
// Asks: Sorted ascending (lowest sellers first)
// Example: const book = await getOrderbook("0xtoken123");

getOrderbooks(tokenIds)
// Returns: OrderbookSummary[] (batch version)
// Does: Fetches orderbooks for multiple tokens at once (more efficient)
// Example: const books = await getOrderbooks([tokenId1, tokenId2]);

getMarketPrice(tokenId)
// Returns: MarketPrice { price, bestBid, bestAsk, spread, lastTradePrice }
// Does: Gets best bid, best ask, and calculated midpoint
// Usage: To show "Yes is trading at 65 cents, bid 64/ask 66"
// Example: const price = await getMarketPrice("0xtoken123");

getMarketPrices(tokenIds)
// Returns: MarketPrice[] (batch version)
// Does: Fetches prices for multiple tokens efficiently
// Example: const prices = await getMarketPrices([tokenId1, tokenId2]);

getPriceHistory(tokenId, limit)
// Returns: Array of historical price points
// Does: Fetches past prices for charting or analysis
// Example: const history = await getPriceHistory("0xtoken123", 100);

getFeeRate(tokenId)
// Returns: number (fee as decimal, e.g., 0.002 = 0.2%)
// Does: Gets the trading fee for a specific market
// Example: const fee = await getFeeRate("0xtoken123");

getTickSize(tokenId)
// Returns: string (minimum price increment, e.g., "0.01")
// Does: Returns minimum price step for this market
// Example: const tick = await getTickSize("0xtoken123");

formatPriceForVoice(price)
// Returns: string (spoken price description)
// Does: Converts price data to natural language
// Example: "Yes shares are trading at 65 cents. Spread is 2 cents."

formatOrderbookForVoice(book)
// Returns: string (spoken orderbook summary)
// Does: Describes top bids and asks in natural language
// Example: "Top bid is at 64 cents, top ask is at 66 cents."
```

### **7. `modules/ordersService.ts`** – Trade Execution

**Purpose**: Place, cancel, and track orders with safety confirmations.

**Functions**:
```typescript
placeOrder(clobClient, params)
// Returns: OrderResponse { orderId, status }
// Does: Places a limit order on the market
// Safety: Only call AFTER user double-confirms
// Validates: Price (0.01-0.99), size (>0)
// Example:
//   const result = await placeOrder(client, {
//     tokenId: "0x123",
//     price: 0.65,
//     size: 10,
//     side: "BUY"
//   });

cancelOrder(clobClient, orderId)
// Returns: void
// Does: Cancels a single open order
// Example: await cancelOrder(client, "order123");

cancelAllOrders(clobClient)
// Returns: void
// Does: Cancels EVERY open order (use carefully!)
// Example: await cancelAllOrders(client);

cancelOrdersForMarket(clobClient, marketId)
// Returns: void
// Does: Cancels all orders in a specific market
// Example: await cancelOrdersForMarket(client, "0xmarket123");

getOpenOrders(clobClient)
// Returns: OpenOrder[]
// Does: Lists all unfilled orders waiting to be matched
// Example: const orders = await getOpenOrders(client);

getOrderById(clobClient, orderId)
// Returns: OpenOrder
// Does: Fetches details of a single order
// Example: const order = await getOrderById(client, "order123");

getUserTrades(walletAddress, limit)
// Returns: UserTrade[]
// Does: Fetches completed trade history for a wallet
// Note: No auth needed (public data)
// Example: const trades = await getUserTrades("0xwallet", 50);

buildTradeConfirmationMessage(params, marketQuestion)
// Returns: string (spoken confirmation for user approval)
// Does: Creates a natural language confirmation before placing a trade
// Example: "You are about to BUY 10 Yes shares on 'Will Bitcoin...?'
//           Price is 65 cents per share. Total cost is $6.50.
//           Say confirm to proceed or cancel to abort."

buildTradeResultMessage(result, params)
// Returns: string (spoken outcome)
// Does: Describes the result after order placement
// Example: "Your order was filled successfully. You bought 10 shares."
```

### **8. `modules/portfolioService.ts`** – Portfolio & Position Tracking

**Purpose**: View user positions, closed trades, and portfolio value.

**Functions**:
```typescript
getCurrentPositions(walletAddress)
// Returns: UserPosition[]
// Does: Lists all open positions (shares held) for a wallet
// Note: No auth needed
// Example: const positions = await getCurrentPositions("0xwallet");

getClosedPositions(walletAddress, limit)
// Returns: UserPosition[]
// Does: Lists resolved/closed positions for P&L calculation
// Example: const closed = await getClosedPositions("0xwallet", 100);

getTotalPortfolioValue(walletAddress)
// Returns: { value: string } (in USDC)
// Does: Calculates total current value of all open positions
// Example: const pv = await getTotalPortfolioValue("0xwallet");

formatPositionForVoice(position)
// Returns: string (spoken position description)
// Does: Describes a single position in natural language
// Example: "You hold 50 Yes shares worth $32.50"

formatPortfolioForVoice(positions, totalValue)
// Returns: string (full portfolio summary)
// Does: Summarizes entire portfolio for voice output
// Example: "Your portfolio is worth $500. You have 5 open positions."
```

### **9. `index.ts`** – Main Export Barrel

**Purpose**: Central export point that the backend imports from.

**What it does**: Re-exports all public functions from every module in one clean interface.

```typescript
// Backend imports like this:
import { 
  listMarkets, 
  getTrendingMarkets,
  getMarketPrice,
  placeOrder,
  getCurrentPositions
} from "polymarket-api";

// All functions are now available!
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      BACKEND REQUEST                         │
│              (e.g., "Show me trending markets")              │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
          ┌────────────────────────────┐
          │   index.ts (main export)   │
          └────────────────┬───────────┘
                           │
              ┌────────────┴────────────┬──────────────┬────────────┐
              │                        │              │            │
              ▼                        ▼              ▼            ▼
     ┌──────────────────┐    ┌─────────────────┐  ┌─────────────┐  ┌──────────────┐
     │ markets Service  │    │ pricing Service │  │orders Service  │portfolio Service
     │                  │    │                 │  │                │
     │ - listMarkets()  │    │ - getOrderbook()│  │-placeOrder()   │-getCurrentPos()
     │ - search()       │    │ - getPrice()    │  │-cancelOrder()  │-getTotalValue()
     │ - getMarketById()│    │ - history()     │  │-getOpenOrders()│-getClosedPos()
     └────────┬─────────┘    └────────┬────────┘  └────────┬───────┘  └──────┬──────┘
              │                       │                    │                 │
              └───────────┬───────────┴────────────┬───────┴─────────┬──────┘
                          │                        │                 │
                          ▼                        ▼                 ▼
                 ┌──────────────────────┐  ┌──────────────────┐  ┌──────────────┐
                 │  httpClient.ts       │  │  authService.ts  │  │constants.ts  │
                 │ (axios wrapper)      │  │(wallet signing)  │  │(API URLs)    │
                 │                      │  │                  │  │              │
                 │ - get<T>()           │  │-buildSigner()    │  │POLYMARKET_   │
                 │ - post<T>()          │  │-setupCreds()     │  │URLS.GAMMA    │
                 │ - error handling     │  │                  │  │URLS.CLOB     │
                 └────────┬─────────────┘  └──────────────────┘  │URLS.DATA     │
                          │                                        └──────────────┘
                          ▼
              ┌────────────────────────┐
              │   Polymarket APIs      │
              │                        │
              │ Gamma API              │ (market data)
              │ CLOB API               │ (trading + prices)
              │ Data API               │ (positions/trades)
              └────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────┐
        │    Polymarket Blockchain        │
        │    (Polygon Network, USDC)      │
        └─────────────────────────────────┘
```

---


## Complete API Reference: All Functions by Use Case

### **Use Case 1: Discover Markets (No Auth Needed)**

```typescript
import { listMarkets, getTrendingMarkets, searchMarkets, formatMarketsListForVoice } from "polymarket-api";

// Get trending markets
const trending = await getTrendingMarkets(5);
console.log(formatMarketsListForVoice(trending));

// Search for specific markets
const results = await searchMarkets("bitcoin price");

// List all active markets with pagination
const allMarkets = await listMarkets(20, undefined, "crypto");
```

### **Use Case 2: Get Pricing & Orderbook (No Auth Needed)**

```typescript
import { getMarketPrice, getOrderbook, formatPriceForVoice } from "polymarket-api";

// Get current price for a market outcome
const price = await getMarketPrice(tokenId);
console.log(formatPriceForVoice(price));
// Output: "Yes shares are trading at 65 cents. Best bid is 64, best ask is 66."

// Get full order book (all bids and asks)
const book = await getOrderbook(tokenId);
console.log(book.bids); // [{ price: "0.65", size: "100" }, ...]
console.log(book.asks); // [{ price: "0.66", size: "50" }, ...]
```

### **Use Case 3: Place a Trade (Requires Auth)**

```typescript
import {
  buildAuthenticatedClient,
  buildTradeConfirmationMessage,
  placeOrder,
  buildTradeResultMessage
} from "polymarket-api";

const client = buildAuthenticatedClient(0); // 0 = EOA wallet

// Step 1: Build confirmation message and speak to user
const confirmation = buildTradeConfirmationMessage(
  { tokenId: "0x123", price: 0.65, size: 10, side: "BUY" },
  "Will Bitcoin reach $100,000?"
);
// Spoken: "You are about to BUY 10 Yes shares on 'Will Bitcoin...?'
//         Price is 65 cents per share. Total cost is 6 dollars and 50 cents.
//         Say confirm to proceed or cancel to abort."

// Step 2: After user says "confirm", execute the trade
const result = await placeOrder(client, {
  tokenId: "0x123",
  price: 0.65,
  size: 10,
  side: "BUY"
});

// Step 3: Speak the result back to user
const resultMsg = buildTradeResultMessage(result, params);
// Spoken: "Your order was filled successfully. You bought 10 shares."
```

### **Use Case 4: Manage Orders (Requires Auth)**

```typescript
import { 
  buildAuthenticatedClient, 
  getOpenOrders, 
  cancelOrder,
  getOrderById 
} from "polymarket-api";

const client = buildAuthenticatedClient(0);

// View all open orders
const orders = await getOpenOrders(client);

// Get details of one order
const order = await getOrderById(client, "order-id-123");

// Cancel a specific order
await cancelOrder(client, "order-id-123");

// Cancel all orders (use carefully!)
await cancelAllOrders(client);
```

### **Use Case 5: View Portfolio & Positions (No Auth Needed)**

```typescript
import {
  getCurrentPositions,
  getTotalPortfolioValue,
  getClosedPositions,
  formatPortfolioForVoice
} from "polymarket-api";

const walletAddress = "0x3C8C3D021C6bC927C06b00acC747B01B4eF8AE8a";

// Get all open positions
const positions = await getCurrentPositions(walletAddress);

// Get portfolio value
const portfolio = await getTotalPortfolioValue(walletAddress);
console.log(`Your portfolio is worth $${portfolio.value}`);

// Get closed positions (for P&L)
const closedPositions = await getClosedPositions(walletAddress, 100);

// Format for voice output
const spoken = formatPortfolioForVoice(positions, portfolio.value);
// Spoken: "Your portfolio is worth $500. You have 5 open positions..."
```

### **Use Case 6: Check Trade History (No Auth Needed)**

```typescript
import { getUserTrades } from "polymarket-api";

const walletAddress = "0x3C8C3D021C6bC927C06b00acC747B01B4eF8AE8a";

// Get recent trades
const trades = await getUserTrades(walletAddress, 50);

// Each trade shows:
// - Market traded
// - Side (BUY/SELL)
// - Size
// - Price
// - Timestamp
```

---

## Step-by-Step Setup

### Step 1 – Prerequisites

Make sure you have these installed:

```bash
node --version   # Must be v18 or higher
npm --version    # v9 or higher recommended
```

If you don't have Node, download it from: https://nodejs.org

---

### Step 2 – Create the Project Folder and Install Dependencies

Run these commands in your terminal:

```bash
# Navigate to wherever you keep your projects
cd ~/projects   # or wherever you want this

# Create and enter the project folder
# (if you cloned/copied this already, just cd into it)
mkdir polymarket-api && cd polymarket-api

# Install all dependencies
npm install
```

This installs:
- `@polymarket/clob-client-v2` – Official Polymarket TypeScript SDK
- `axios` – HTTP client for API calls
- `viem` – Ethereum wallet utilities (for signing)
- `dotenv` – Environment variable loading
- `zod` – Runtime type validation
- `ws` – WebSocket support (Phase 3)
- TypeScript toolchain

---

### Step 3 – Set Up Your Environment Variables

```bash
# Copy the example env file
cp .env.example .env
```

Open `.env` in your editor and fill in these values:

```env
# Your Polygon wallet private key (starts with 0x)
# This is your EOA wallet – keep it secret!
PRIVATE_KEY=0x_your_private_key_here

# Your proxy/funder wallet address from polymarket.com/settings
# Log into polymarket.com, go to Settings, copy your wallet address
WALLET_ADDRESS=0x_your_wallet_address_here

# Leave these blank for now – Step 4 fills them in automatically
POLY_API_KEY=
POLY_SECRET=
POLY_PASSPHRASE=
POLY_NONCE=0

CHAIN_ID=137
NODE_ENV=development
```

> ⚠️ **Never commit your `.env` file.** It's already in `.gitignore`.

---

### Step 4 – Generate Your L2 API Credentials (One-Time Setup)

Polymarket uses two levels of auth:

- **L1** – Your private key signs messages to prove wallet ownership (handled by viem)
- **L2** – API key/secret/passphrase for making trade requests (generated from L1)

You only need to generate L2 credentials **once**. Run this:

```bash
npx ts-node src/modules/auth/setupCredentials.ts
```

You'll see output like this:

```
✅ API credentials generated successfully.
📋 Add these to your .env file:

POLY_API_KEY=550e8400-e29b-41d4-a716-446655440000
POLY_SECRET=base64EncodedSecretString==
POLY_PASSPHRASE=randomPassphrase123

⚠️  Never share or commit these values.
```

Copy those 3 values into your `.env` file.

> **Save your POLY_NONCE too.** The default is `0`. If you ever need to re-derive credentials, you must use the same nonce. Write it down somewhere safe.

---

### Step 5 – Run the Demo to Test Everything

```bash
npx ts-node src/examples/basicUsage.ts
```

Expected output:
```
=== Polymarket API Demo ===

📊 Fetching top 3 trending markets...

Market: Will X happen before Y date?
Voice:  "Will X happen? Yes is trading at 65 cents. This market resolves on January 1st, 2026."
---
💰 Fetching price for: Will X...
Voice: "Yes shares are trading at 65 cents. The spread is 2 cents. Last trade was at 64 cents."

🔒 Example trade confirmation message:
"You are about to BUY 10 shares of Yes on 'Will Bitcoin reach $100,000?'
 Price is 65 cents per share. Total cost is approximately 6 dollars and 50 cents.
 Please say confirm to proceed, or cancel to abort."

✅ Demo complete.
```

---

### Step 6 – Run the Tests

```bash
npm test
```

The tests hit the real Polymarket API (which is public) so you'll need an internet connection. They verify that market fetching, pricing, and voice formatting all work correctly.

---

### Step 7 – Build for Production

```bash
npm run build
```

Output goes to `/dist`. The main entry is `dist/index.js`.

## How Authentication Works (Explained Simply)

```
Your Private Key (L1)
        │
        ▼
   viem wallet client ──► Signs EIP-712 message
        │
        ▼
  POST /auth/api-key ──► Polymarket CLOB API
        │
        ▼
  Returns: { apiKey, secret, passphrase }  ← L2 credentials
        │
        ▼
  All trade requests include POLY_* headers signed with HMAC-SHA256
```

For read-only operations (market data, prices, portfolio), **no auth is needed at all**.

---

## How to Use This Module in the Backend

### Fetch markets (no auth):
```typescript
import { getTrendingMarkets, formatMarketsListForVoice } from "./polymarket-api/src";

const markets = await getTrendingMarkets(5);
const spokenResponse = formatMarketsListForVoice(markets);
// → "Here are 3 active markets: 1. Will X... 2. Will Y..."
```

### Get price info (no auth):
```typescript
import { getMarketPrice, formatPriceForVoice } from "./polymarket-api/src";

const price = await getMarketPrice(tokenId);
const spoken = formatPriceForVoice(price);
// → "Yes shares are trading at 65 cents. The spread is 2 cents."
```

### Place a trade (requires auth + double confirmation):
```typescript
import {
  buildAuthenticatedClient,
  buildTradeConfirmationMessage,
  placeOrder,
  buildTradeResultMessage
} from "./polymarket-api/src";

// 1. Build the confirmation message and speak it to the user
const confirmation = buildTradeConfirmationMessage(
  { tokenId, price: 0.65, size: 10, side: "BUY" },
  market.question
);
// Speak this to the user, wait for "confirm"

// 2. After user confirms, execute the trade
const client = buildAuthenticatedClient(0); // 0 = EOA wallet
const result = await placeOrder(client, { tokenId, price: 0.65, size: 10, side: "BUY" });

// 3. Speak the result
const resultMsg = buildTradeResultMessage(result, params);
// → "Your order was filled successfully. You bought 10 shares."
```

### View portfolio (no auth):
```typescript
import {
  getCurrentPositions,
  getTotalPortfolioValue,
  formatPortfolioForVoice
} from "./polymarket-api/src";

const [positions, value] = await Promise.all([
  getCurrentPositions(walletAddress),
  getTotalPortfolioValue(walletAddress),
]);
const spoken = formatPortfolioForVoice(positions, value.value);
```

---

## 🏗️ Architecture: How Everything Works Together

### The Big Picture

This module is a **bridge between your backend and Polymarket**. Here's the flow:

```
Your Voice App Backend
    │
    ├─────► "Show me trending markets"
    │
    ▼
┌─────────────────────────────────────┐
│   polymarket-api/index.ts           │
│   (Central export point)            │
└────────────┬────────────────────────┘
             │
             ├──► getTrendingMarkets()
             │         │
             │         ▼
             │    ┌─────────────────────────┐
             │    │ marketsService.ts       │
             │    │ Creates Gamma API call  │
             │    └────────────┬────────────┘
             │                 │
             │                 ▼
             │            ┌──────────────────┐
             │            │ httpClient.ts    │
             │            │ Makes HTTP GET   │
             │            └────────────┬─────┘
             │                         │
             │                         ▼
             │                ┌────────────────────────┐
             │                │ Gamma API endpoint     │
             │                │ Returns market data    │
             │                └────────────┬───────────┘
             │                             │
             │                             ▼
             │                    ┌────────────────┐
             │                    │ JSON response  │
             │                    └────────────┬───┘
             │                                 │
             └─────────────────┬───────────────┘
                               │
                               ▼
                    ┌────────────────────────┐
                    │ formatMarketsListForVoice() │
                    │ Converts to spoken text     │
                    └────────────┬────────────┘
                                 │
                                 ▼
                    Your Voice App Backend
                    Gets: "Here are 3 popular markets..."
```

### What Happens at Each Layer

| Layer | Component | Responsibility |
|-------|-----------|-----------------|
| **Presentation** | Backend/Voice App | Receives instructions, calls polymarket-api functions |
| **API Layer** | index.ts + Service Modules | Orchestrates which function to call, validates inputs |
| **Business Logic** | authService, marketsService, etc. | Implements the specific Polymarket operations |
| **HTTP Layer** | httpClient.ts | Handles HTTP requests, retries, error handling |
| **Utilities** | constants.ts, types/ | Shared configuration and type definitions |
| **External** | Polymarket APIs (Gamma, CLOB, Data) | The actual blockchain-backed prediction market data |
| **Blockchain** | Polygon Network | Stores transactions immutably |

### Authentication Flow (for trading)

```
Step 1: Backend calls buildAuthenticatedClient()
    ├─ Reads PRIVATE_KEY from .env
    ├─ Creates viem wallet signer (L1 authentication)
    ├─ Reads POLY_API_KEY, POLY_SECRET, POLY_PASSPHRASE from .env (L2 authentication)
    └─ Returns ClobClient object that includes all auth info

Step 2: Backend calls placeOrder(client, orderParams)
    ├─ Validates order params (price, size, side)
    ├─ httpClient signs request with HMAC-SHA256 using POLY_SECRET
    ├─ Sends POST /order to CLOB API with signed headers
    ├─ CLOB API validates your wallet (L1) and API key (L2)
    ├─ Order lands on blockchain
    └─ Returns confirmation

Result: User has bought/sold shares on Polymarket
```

### Non-Auth Flow (for data queries)

```
Step 1: Backend calls listMarkets()
    ├─ httpClient creates request to Gamma API
    ├─ NO authentication headers added (public endpoint)
    └─ Sends GET /markets

Step 2: Gamma API returns market data
    ├─ Parsed by types/polymarket.ts (PolymarketMarket interface)
    └─ Returned to backend

Step 3: Backend can call formatMarketsListForVoice()
    ├─ Converts structured data to natural language
    └─ Sends spoken response to user

Result: User hears market information without needing a wallet
```

---

## 🎛️ Configuration & Environment

### What `.env` Variables Do

| Variable | Purpose | Generated? |
|----------|---------|-----------|
| `PRIVATE_KEY` | Your Polygon wallet's signing key | Manual – from MetaMask/wallet |
| `WALLET_ADDRESS` | Your Polymarket funder address | Manual – from polymarket.com/settings |
| `POLY_API_KEY` | L2 authentication key | Generated by setupCredentials.ts |
| `POLY_SECRET` | L2 authentication secret | Generated by setupCredentials.ts |
| `POLY_PASSPHRASE` | L2 authentication passphrase | Generated by setupCredentials.ts |
| `POLY_NONCE` | Replay protection | Start at 0, increment for new credential generations |
| `CHAIN_ID` | Polygon network (137 = mainnet) | Manual – 137 for production |
| `NODE_ENV` | Environment mode | Manual – "development" or "production" |

### How to Get These Values

**PRIVATE_KEY & WALLET_ADDRESS:**
1. Export your wallet private key from MetaMask (Settings → Account Details)
2. Your WALLET_ADDRESS is your Polygon wallet address
3. ⚠️ **KEEP PRIVATE_KEY SECRET** – Never share or commit it

**POLY_* credentials:**
1. Run `npx ts-node src/auth/setupCredentials.ts`
2. Copy the generated values into `.env`
3. Save POLY_NONCE for future reference

---

## 🔄 State Management & Caching

Currently, this module does **not cache data**. Every call to the API makes a fresh HTTP request.

For production, consider adding:
- **Redis cache** for market data (refresh every 5-10 seconds)
- **In-memory cache** for prices (refresh every second)
- **Rate limiting** to avoid hitting Polymarket API limits

---

## 🚨 Error Handling

All functions throw `PolymarketApiError` on failure. Catch and handle it:

```typescript
import { PolymarketApiError, listMarkets } from "polymarket-api";

try {
  const markets = await listMarkets();
} catch (err) {
  if (err instanceof PolymarketApiError) {
    if (err.status === 404) {
      console.log("Market not found");
    } else if (err.status === 403) {
      console.log("You're in a geo-blocked region");
    } else if (err.status === 429) {
      console.log("Rate limited – too many requests");
    } else {
      console.log(`API error: ${err.message}`);
    }
  }
}
```

---

## Development Phases (from Architecture Doc)

| Phase | What to build | Status |
|---|---|---|
| **Phase 1** | Markets, pricing, and read-only data | ✅ Complete |
| **Phase 2** | Trade execution + confirmation flow | ✅ Complete |
| **Phase 3** | Real-time WebSocket price streaming | 🔄 In Planning |
| **Phase 4** | Caching, rate limiting, monitoring | 🔄 In Planning |

---

## Important Notes

- **Geographic Restrictions**: Polymarket is not available in all countries. Check https://docs.polymarket.com/api-reference/geoblock
- **Prices are in USDC**: All amounts are in US dollars (USDC stablecoin on Polygon)
- **Minimum trade size**: Typically $1 worth of shares
- **Token IDs**: Each market has YES and NO tokens, each with their own `token_id`. You trade the token that represents the outcome you believe in.
- **Polygon Network**: All transactions happen on Polygon (not Ethereum mainnet). You need POL (Polygon's native token) for gas fees if using an EOA wallet.

---

## Troubleshooting

**`PRIVATE_KEY is not set`**  
→ Make sure your `.env` file exists and has the PRIVATE_KEY value.

**`Missing Polymarket API credentials`**  
→ Run `npx ts-node src/modules/auth/setupCredentials.ts` to generate them.

**`Error: INVALID_SIGNATURE`**  
→ Your private key might be in the wrong format. It must start with `0x` and be 64 hex characters.

**`Error: Invalid Funder Address`**  
→ Your WALLET_ADDRESS must be the address shown on polymarket.com/settings, not just any address.

**API returns 403**  
→ You might be in a geo-blocked region. See https://docs.polymarket.com/api-reference/geoblock

---

## Resources

- [Polymarket API Docs](https://docs.polymarket.com/api-reference/introduction)
- [Official TypeScript SDK](https://github.com/Polymarket/clob-client-v2)
- [Polygon Network Info](https://polygon.technology)
- [viem Documentation](https://viem.sh)
