# Solana Integration Guide

This document explains how the Polymarket prediction API now supports Solana users through automatic cross-chain deposit/withdrawal with real-time swapping.

## Overview

Users can now:
1. **Deposit SOL** from their Solana wallet
2. **Automatic bridge** to Polygon network (wSOL)
3. **Automatic swap** from wSOL → USDC
4. **Trade on Polymarket** with USDC
5. **Withdraw USDC** back to SOL with automatic reverse flow

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER WORKFLOW                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Solana Wallet (SOL)                                            │
│         ↓                                                       │
│  [Step 1: Receive SOL Deposit]                                 │
│         ↓                                                       │
│  [Step 2: Bridge via Wormhole]                                 │
│         ↓                                                       │
│  Polygon Network (wSOL)                                         │
│         ↓                                                       │
│  [Step 3: Swap wSOL → USDC via Uniswap V3]                     │
│         ↓                                                       │
│  Polygon Network (USDC)                                         │
│         ↓                                                       │
│  [Ready to Trade on Polymarket]                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Services

### 1. **Solana Auth Service** (`solanaAuthService.ts`)
Handles Solana wallet management and validation.

```typescript
import { 
  generateSolanaKeypair,
  loadSolanaKeypairFromEnv,
  getSolBalance,
  isValidSolanaAddress
} from "polymarket-api";

// Generate new keypair
const creds = generateSolanaKeypair();

// Check wallet balance
const balance = await getSolBalance("EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc");
console.log(`Balance: ${balance.sol} SOL`);
```

### 2. **Bridge Service** (`bridgeService.ts`)
Handles cross-chain transfers via Wormhole protocol.

```typescript
import { 
  initiateBridgeTransfer,
  checkBridgeStatus,
  calculateBridgeFee
} from "polymarket-api";

// Initiate SOL → wSOL bridge
const bridgeTx = await initiateBridgeTransfer({
  sourceChain: "solana",
  walletAddress: "EPx...",
  amount: 10, // 10 SOL
  destinationAddress: "0x123...", // Polygon address
});

// Check status
const status = await checkBridgeStatus(bridgeTx.bridgeTxId);
console.log(`Status: ${status.status}`);

// Calculate fees
const fee = calculateBridgeFee(10e9); // 10 SOL in lamports
console.log(`Fee: ${fee.feeInSol} SOL (${fee.percentage}%)`);
```

### 3. **Swap Service** (`swapService.ts`)
Automatic token swapping on Polygon DEX (Uniswap V3).

```typescript
import {
  getSwapQuote,
  executeSwap,
  validateSwapQuote,
  getTokenPrice
} from "polymarket-api";

// Get swap quote
const quote = await getSwapQuote(
  "10000000000", // 10 wSOL in smallest units
  "0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F", // wSOL
  "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174"  // USDC
);

// Validate swap parameters
const validation = validateSwapQuote(quote);
if (validation.isValid) {
  // Execute swap
  const swapTx = await executeSwap(quote, "0x742d...");
  console.log(`Swap executed: ${swapTx.hash}`);
}

// Check token prices
const solPrice = await getTokenPrice("0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F");
console.log(`SOL price: $${solPrice.priceUSD}`);
```

### 4. **Deposit/Withdrawal Orchestrator** (`depositWithdrawalService.ts`)
Main service that orchestrates the entire flow automatically.

```typescript
import {
  processAutoSwapDeposit,
  processAutoSwapWithdrawal,
  getWalletRecords,
  getWalletStats
} from "polymarket-api";

// Process SOL deposit with automatic swap
const deposit = await processAutoSwapDeposit({
  sourceChain: "solana",
  walletAddress: "EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc",
  amount: 10, // 10 SOL
  destinationAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f1BEDb",
  autoSwap: true // Enable automatic swap
});

console.log(`Deposit ${deposit.id}`);
console.log(`Status: ${deposit.status}`);
console.log(`Received USDC: ${deposit.usdcAmount}`);

// Process withdrawal
const withdrawal = await processAutoSwapWithdrawal({
  sourceChain: "solana",
  walletAddress: "EPx...",
  amount: 1000, // 1000 USDC
  destinationAddress: "0x123...",
});

// Get transaction history
const records = getWalletRecords("EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc");

// Get wallet statistics
const stats = getWalletStats("EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc");
console.log(`Total deposits: ${stats.completedCount}`);
console.log(`Total value: ${stats.totalDeposits} USDC`);
```

## Connected Wallet Adapters

Users can now connect their Solana wallets (Phantom, Backpack, Magic Eden, etc.) for direct transaction signing and sending.

### Using with Phantom Wallet (Browser)

```typescript
import { processAutoSwapDeposit } from "polymarket-api";

// Get Phantom provider (already injected in window by browser extension)
const provider = window.solana;

if (!provider) {
  throw new Error("Phantom wallet not installed");
}

// Connect wallet
await provider.connect();
const publicKey = provider.publicKey.toString();

// Create wallet adapter from Phantom provider
const walletAdapter = {
  publicKey,
  signTransaction: async (transaction) => {
    return provider.signTransaction(transaction);
  },
  sendTransaction: async (transaction, connection) => {
    const { signature } = await provider.signAndSendTransaction(transaction);
    return signature;
  },
};

// Process deposit - uses connected wallet to send SOL to bridge
const deposit = await processAutoSwapDeposit({
  sourceChain: "solana",
  walletAddress: publicKey,
  amount: 10, // 10 SOL
  destinationAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f1BEDb", // Polygon address
  autoSwap: true,
  walletAdapter, // Pass connected wallet adapter
});

console.log(`Deposit initiated: ${deposit.id}`);
console.log(`Transaction hash: ${deposit.bridgeTransaction?.depositTxHash}`);
```

### Using with Node.js / Backend (Keypair)

```typescript
import { Keypair } from "@solana/web3.js";
import { getSolanaConnection, processAutoSwapDeposit } from "polymarket-api";

const keypair = Keypair.fromSecretKey(Buffer.from(secretKeyBuffer));
const connection = getSolanaConnection();

const walletAdapter = {
  publicKey: keypair.publicKey.toString(),
  signTransaction: async (transaction) => {
    transaction.partialSign(keypair);
    return transaction;
  },
  sendTransaction: async (transaction, conn) => {
    const raw = transaction.serialize();
    return conn.sendRawTransaction(raw);
  },
};

const deposit = await processAutoSwapDeposit({
  sourceChain: "solana",
  walletAddress: keypair.publicKey.toString(),
  amount: 5,
  destinationAddress: "0x742d...",
  autoSwap: true,
  walletAdapter,
});
```

### Wallet Adapter Interface

```typescript
export interface SolanaWalletAdapter {
  publicKey: string;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
  signAllTransactions?: (transactions: Transaction[]) => Promise<Transaction[]>;
  sendTransaction?: (transaction: Transaction, connection: Connection) => Promise<string>;
}
```

When `walletAdapter` is provided:
1. **Deposit** uses adapter to send SOL from user's wallet to bridge contract
2. **Withdrawal** sends SOL back to user's original wallet address
3. All transactions are signed by the user's connected wallet

## Configuration

### Environment Variables

```bash
# Solana
SOLANA_RPC=https://api.mainnet-beta.solana.com
SOLANA_SECRET_KEY=base64_encoded_secret_key
SOLANA_PUBLIC_KEY=your_solana_public_key

# Existing Polymarket config
POLY_API_KEY=...
POLY_SECRET=...
POLY_PASSPHRASE=...
PRIVATE_KEY=...
WALLET_ADDRESS=...
```

### Auto-Swap Configuration

```typescript
const config: AutoSwapConfig = {
  enabled: true,           // Enable automatic swapping
  slippageTolerance: 0.5,  // 0.5% slippage allowed
  maxPriceImpact: 2.0,     // Maximum 2% price impact
  gasMultiplier: 1.1,      // 10% gas buffer
};

const deposit = await processAutoSwapDeposit(params, config);
```

## Transaction Flow Details

### Deposit Flow (SOL → USDC)

1. **Initiation** (Status: `initiated`)
   - Receive SOL in hot wallet
   - Validate amount and fees

2. **Bridging** (Status: `bridging`)
   - Send SOL to Wormhole bridge contract
   - Wait for VAA (Verifiable Action Approval)
   - ~5-15 minutes for finality
   - Receive wSOL on Polygon

3. **Swapping** (Status: `swapping`)
   - Get swap quote from Uniswap V3
   - Validate slippage/price impact
   - Execute swap: wSOL → USDC
   - ~2-5 minutes for confirmation

4. **Completion** (Status: `completed`)
   - USDC ready for trading
   - User can now place orders on Polymarket

### Withdrawal Flow (USDC → SOL)

1. **Swap Phase**
   - USDC → wSOL via Uniswap V3

2. **Bridge Phase**
   - wSOL bridged back to Solana
   - Received as SOL on user's wallet

## Fee Structure

### Bridge Fees
- **Wormhole Protocol**: 0.1-1% depending on size
- **Variable gas costs** on both chains

### Swap Fees
- **Uniswap V3**: 0.01-1% depending on pool tier
- **Slippage**: Configurable, default 0.5%

### Example Cost for 10 SOL Deposit
```
Input: 10 SOL ($1,405.00 at $140.50/SOL)
├─ Bridge Fee: 0.05 SOL ($7.03)
├─ Swap Fee: ~5.6 USDC ($5.60)
├─ Gas Costs: ~2-5 USDC
└─ Total Cost: ~$15-20

Output: ~$1,380 USDC (98.2% received)
```

## Error Handling

All functions include comprehensive error handling:

```typescript
try {
  const deposit = await processAutoSwapDeposit(params);
  
  if (deposit.status === "failed") {
    console.error(`Deposit failed: ${deposit.errorMessage}`);
    // Handle error - funds may still be in bridge or swap contract
  }
} catch (error) {
  console.error(`Transaction failed: ${error.message}`);
}
```

## Testing

Setup Solana credentials for testing:

```bash
ts-node src/auth/setupSolanaCredentials.ts
```

This generates a keypair and provides instructions for getting testnet SOL.

Run examples:

```bash
# View the example file
cat src/examples/solanaIntegrationExample.ts

# Execute examples (uncomment runExamples() call first)
ts-node src/examples/solanaIntegrationExample.ts
```

## Limitations & Notes

1. **Bridging Delays**: Cross-chain transfers take 5-15 minutes
2. **SOL Trading**: Cannot trade directly with SOL on Polymarket
3. **Slippage**: Actual received amounts depend on network conditions
4. **RPC Rates**: Heavy usage may hit rate limits on RPC endpoints
5. **Gas Costs**: Polygon gas is cheap but bridge costs are Solana-based

## Future Enhancements

- [ ] Direct SPL token support
- [ ] Multi-hop routing for better prices
- [ ] Batch deposits/withdrawals
- [ ] Limit orders with swap triggers
- [ ] Gas optimization & aggregators
- [x] Connected wallet integration (Phantom, Backpack, Magic Eden, etc.)

## Support & Resources

- [Solana Docs](https://docs.solana.com/)
- [Wormhole Bridge](https://wormhole.com/)
- [Uniswap V3](https://uniswap.org/)
- [Polymarket API Docs](https://docs.polymarket.com/)
