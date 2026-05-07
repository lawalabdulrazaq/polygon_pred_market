// Example: Using the Solana integration end-to-end
// This demonstrates connected wallet flows: SOL deposit → Bridge → Swap → USDC for trading

import { Connection } from "@solana/web3.js";
import { Keypair } from "@solana/web3.js";
import {
  processAutoSwapDeposit,
  processAutoSwapWithdrawal,
  getWalletRecords,
  getWalletStats,
  getSwapQuote,
  getTokenPrice,
  getSolanaConnection,
} from "../index";

/**
 * Example 0: Browser Phantom Wallet Integration
 * This runs in a browser with Phantom installed
 */
async function examplePhantomWallet() {
  console.log("\n" + "=".repeat(60));
  console.log("Example 0: Phantom Wallet (Browser)");
  console.log("=".repeat(60) + "\n");

  // This code runs in browser context with Phantom installed
  const code = `
  // Phantom is already injected in window.solana
  const provider = window.solana;

  if (!provider) {
    console.error("Phantom wallet not installed");
    return;
  }

  // Step 1: User connects wallet
  await provider.connect();
  const publicKey = provider.publicKey.toString();
  console.log(\`Connected wallet: \${publicKey}\`);

  // Step 2: Create wallet adapter from Phantom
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

  // Step 3: Deposit 10 SOL - uses Phantom to sign & send
  const deposit = await processAutoSwapDeposit({
    sourceChain: "solana",
    walletAddress: publicKey,
    amount: 10, // 10 SOL
    destinationAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f1BEDb", // Polygon
    autoSwap: true,
    walletAdapter, // Connected wallet
  });

  console.log(\`✅ Deposit completed: \${deposit.id}\`);
  console.log(\`   Bridge TX: \${deposit.bridgeTransaction?.depositTxHash}\`);
  console.log(\`   Received: \${deposit.usdcAmount} USDC\`);
  `;

  console.log("Browser code example:");
  console.log(code);
}

/**
 * Example 1: Backend Keypair Wallet (Node.js)
 * Demonstrates connected wallet with a keypair
 */
async function exampleBackendKeypairWallet() {
  console.log("\n" + "=".repeat(60));
  console.log("Example 1: Backend Keypair Wallet (Node.js)");
  console.log("=".repeat(60) + "\n");

  const userKeypair = Keypair.generate();
  const connection = getSolanaConnection();

  console.log(`Generated wallet: ${userKeypair.publicKey.toString()}`);

  const walletAdapter = {
    publicKey: userKeypair.publicKey.toString(),
    signTransaction: async (transaction: any) => {
      transaction.partialSign(userKeypair);
      return transaction;
    },
    sendTransaction: async (transaction: any, conn: Connection) => {
      const raw = transaction.serialize();
      return conn.sendRawTransaction(raw);
    },
  };

  console.log("\n💰 Processing deposit with connected wallet...");

  try {
    const depositResult = await processAutoSwapDeposit({
      sourceChain: "solana",
      walletAddress: userKeypair.publicKey.toString(),
      amount: 10, // 10 SOL
      destinationAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f1BEDb", // Polygon address
      autoSwap: true,
      walletAdapter, // Connected wallet
    });

    console.log("\n📊 Deposit Result:");
    console.log(`   ID: ${depositResult.id}`);
    console.log(`   Status: ${depositResult.status}`);
    console.log(`   Amount: ${depositResult.originalAmount} SOL`);
    console.log(`   Received: ${depositResult.usdcAmount} USDC`);
    if (depositResult.bridgeTransaction?.depositTxHash) {
      console.log(
        `   Bridge TX: ${depositResult.bridgeTransaction.depositTxHash}`
      );
    }

    return depositResult;
  } catch (error) {
    console.error(`Deposit failed: ${error}`);
  }
}

/**
 * Example 2: Withdrawal (back to connected wallet)
 * The system automatically:
 * 1. Takes USDC from Polymarket on Polygon
 * 2. Swaps USDC → wSOL on Uniswap V3
 * 3. Bridges wSOL back to Solana
 * 4. User receives SOL in their connected wallet
 */
async function exampleWithdrawalToConnectedWallet() {
  console.log("\n" + "=".repeat(60));
  console.log("Example 2: Withdrawal Back to Connected Wallet");
  console.log("=".repeat(60) + "\n");

  const userKeypair = Keypair.generate();
  const userWalletAddress = userKeypair.publicKey.toString();

  console.log(`Withdrawing to wallet: ${userWalletAddress}`);

  const withdrawalResult = await processAutoSwapWithdrawal({
    sourceChain: "solana",
    walletAddress: userWalletAddress, // SOL goes back here
    amount: 1000, // 1000 USDC
    destinationAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f1BEDb", // Polygon address
  });

  console.log("\n📊 Withdrawal Result:");
  console.log(`   ID: ${withdrawalResult.id}`);
  console.log(`   Status: ${withdrawalResult.status}`);
  console.log(`   USDC Spent: ${withdrawalResult.usdcAmount}`);
  console.log(`   SOL Received: ${withdrawalResult.originalAmount}`);
  console.log(`   Sent to wallet: ${userWalletAddress}`);

  return withdrawalResult;
}

/**
 * Example 3: Get swap price quotes
 */
async function exampleGetPriceQuotes() {
  console.log("\n" + "=".repeat(60));
  console.log("Example 3: Get Real-Time Swap Quotes");
  console.log("=".repeat(60) + "\n");

  // Get current SOL price
  const solPrice = await getTokenPrice(
    "0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F" // wSOL on Polygon
  );
  console.log(`SOL Price: $${solPrice.priceUSD}`);

  // Get current USDC price
  const usdcPrice = await getTokenPrice(
    "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174" // USDC on Polygon
  );
  console.log(`USDC Price: $${usdcPrice.priceUSD}\n`);

  // Get swap quote for 10 wSOL → USDC
  const swapQuote = await getSwapQuote(
    "10000000000", // 10 SOL in lamports
    "0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F", // wSOL
    "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174"  // USDC
  );

  console.log("Swap Quote: 10 wSOL → USDC");
  console.log(`   Input: ${swapQuote.inputAmount} wSOL`);
  console.log(`   Output: ${swapQuote.outputAmount} USDC`);
  console.log(`   Price Impact: ${swapQuote.priceImpact}%`);
  console.log(`   Route: ${swapQuote.route.join(" → ")}\n`);
}

/**
 * Example 4: Get wallet statistics
 */
async function exampleWalletStats() {
  console.log("\n" + "=".repeat(60));
  console.log("Example 4: Get Wallet Deposit/Withdrawal History");
  console.log("=".repeat(60) + "\n");

  const walletAddress = "EPx29qAQjL4M2YG9vNZ4NuV1F8BfyVBKgXn1RoYuLqKPKc";

  // Get all records for this wallet
  const records = getWalletRecords(walletAddress);
  console.log(`Total transactions: ${records.length}`);

  // Get summary statistics
  const stats = getWalletStats(walletAddress);
  console.log(`\nDepositSummary:`);
  console.log(`   Total deposits: ${stats.completedCount}`);
  console.log(`   Total value: ${stats.totalDeposits} USDC`);
  console.log(`   Failed: ${stats.failedCount}`);
  console.log(`   Pending: ${stats.pendingCount}\n`);
}

/**
 * Main: Run all examples
 */
async function runExamples() {
  try {
    console.log("\n🚀 Solana Integration Examples\n");

    // Show Phantom browser example (code only)
    await examplePhantomWallet();

    // Example 1: Backend keypair with connected wallet
    const depositResult = await exampleBackendKeypairWallet();

    // Example 2: Withdrawal to connected wallet
    const withdrawalResult = await exampleWithdrawalToConnectedWallet();

    // Example 3: Price quotes
    await exampleGetPriceQuotes();

    // Example 4: Wallet stats
    await exampleWalletStats();

    console.log("\n✅ All examples completed!\n");
  } catch (error) {
    console.error("❌ Error running examples:", error);
  }
}

// Uncomment to run examples:
// runExamples();

export {
  examplePhantomWallet,
  exampleBackendKeypairWallet,
  exampleWithdrawalToConnectedWallet,
  exampleGetPriceQuotes,
  exampleWalletStats,
};
