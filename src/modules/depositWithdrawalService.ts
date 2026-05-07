// Orchestrates the complete Solana → Polygon deposit flow
// Handles: SOL receipt → Bridge → Swap → USDC deposit to Polymarket

import {
  CrossChainDepositParams,
  DepositWithdrawalRecord,
  AutoSwapConfig,
  BridgeTransaction,
  SwapTransaction,
} from "../types/polymarket";
import * as bridgeService from "./bridgeService";
import * as swapService from "./swapService";
import axios from "axios";

// Default auto-swap configuration
const DEFAULT_CONFIG: AutoSwapConfig = {
  enabled: true,
  slippageTolerance: 0.5,
  maxPriceImpact: 2.0,
  gasMultiplier: 1.1,
};

// In-memory storage for demo (use database in production)
const depositRecords: Map<string, DepositWithdrawalRecord> = new Map();

/**
 * Main function: Accepts SOL, bridges to Polygon, swaps to USDC automatically
 * This is the complete end-to-end flow
 */
export async function processAutoSwapDeposit(
  params: CrossChainDepositParams,
  config: AutoSwapConfig = DEFAULT_CONFIG
): Promise<DepositWithdrawalRecord> {
  const recordId = `deposit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const record: DepositWithdrawalRecord = {
    id: recordId,
    type: "deposit",
    sourceChain: params.sourceChain,
    walletAddress: params.walletAddress,
    originalAmount: params.amount.toString(),
    originalToken: "SOL",
    usdcAmount: "0", // Will be updated
    status: "initiated",
    createdAt: Date.now(),
  };

  try {
    console.log(
      `\n💰 [Deposit] Processing deposit: ${recordId}`
    );
    console.log(`   Amount: ${params.amount} SOL`);
    console.log(`   From: ${params.walletAddress}`);
    console.log(`   Auto-swap enabled: ${config.enabled}`);

    // Step 1: Initiate bridge transfer
    record.status = "bridging";
    const bridgeTx = await bridgeService.initiateBridgeTransfer(params);
    record.bridgeTransaction = bridgeTx;

    console.log(`\n🌉 [Bridge] Transfer initiated`);
    console.log(`   Bridge TX: ${bridgeTx.bridgeTxId}`);
    console.log(`   Est. completion: ${new Date(bridgeTx.estimatedCompletionTime!).toLocaleString()}`);

    // Store record
    depositRecords.set(recordId, record);

    // Step 2: Monitor bridge and wait for completion
    let bridgeCompleted = false;
    let bridgeAttempts = 0;
    const maxBridgeAttempts = 30; // 5 minutes with 10s polling

    while (!bridgeCompleted && bridgeAttempts < maxBridgeAttempts) {
      await sleep(10000); // Poll every 10 seconds
      const bridgeStatus = await bridgeService.checkBridgeStatus(
        bridgeTx.bridgeTxId
      );

      if (bridgeStatus.status === "completed") {
        bridgeCompleted = true;
        record.bridgeTransaction = bridgeStatus;
        console.log(`\n✅ [Bridge] Transfer completed`);
        console.log(`   Received wrapped SOL at: ${bridgeStatus.wrappedTokenAddress}`);
      } else {
        bridgeAttempts++;
        console.log(`   ...waiting for bridge (attempt ${bridgeAttempts}/${maxBridgeAttempts})`);
      }
    }

    if (!bridgeCompleted) {
      throw new Error("Bridge transfer did not complete in time");
    }

    // Step 3: If auto-swap enabled, swap wSOL → USDC
    if (config.enabled && params.autoSwap !== false) {
      record.status = "swapping";
      console.log(`\n🔄 [Swap] Starting automatic swap to USDC...`);

      // Get swap quote
      const wrappedSolAmount = bridgeTx.wrappedTokenAddress!;
      const quote = await swapService.getSwapQuote(
        bridgeTx.amount,
        bridgeTx.wrappedTokenAddress!
      );

      console.log(`   Input: ${quote.inputAmount} wSOL`);
      console.log(`   Expected output: ${quote.outputAmount} USDC`);
      console.log(`   Slippage: ${quote.priceImpact}%`);

      // Validate swap parameters
      const validation = swapService.validateSwapQuote(quote, config);
      if (!validation.isValid) {
        throw new Error(`Swap validation failed: ${validation.issues.join(", ")}`);
      }

      // Execute swap
      const swapTx = await swapService.executeSwap(
        quote,
        params.destinationAddress,
        config
      );

      // Monitor swap
      let swapCompleted = false;
      let swapAttempts = 0;
      const maxSwapAttempts = 60; // 10 minutes

      while (!swapCompleted && swapAttempts < maxSwapAttempts) {
        await sleep(10000);
        const swapStatus = await swapService.checkSwapStatus(
          swapTx.swapTxId,
          swapTx.hash
        );

        if (swapStatus.status === "completed") {
          swapCompleted = true;
          record.swapTransaction = swapStatus;
          record.usdcAmount = swapStatus.actualAmount;

          console.log(`\n✅ [Swap] Swap completed`);
          console.log(`   Actual output: ${swapStatus.actualAmount} USDC`);
          console.log(`   Transaction: ${swapStatus.hash}`);
        } else {
          swapAttempts++;
          console.log(`   ...waiting for swap (attempt ${swapAttempts}/${maxSwapAttempts})`);
        }
      }

      if (!swapCompleted) {
        throw new Error("Swap did not complete in time");
      }

      record.status = "completed";
      record.completedAt = Date.now();

      console.log(`\n🎉 [Complete] Deposit process finished successfully`);
      console.log(`   Total time: ${((record.completedAt - record.createdAt) / 1000).toFixed(0)}s`);
      console.log(`   Final USDC received: ${record.usdcAmount}`);
      console.log(`   Record ID: ${recordId}`);
    } else {
      // No swap, just completed bridging
      record.status = "completed";
      record.completedAt = Date.now();
      record.usdcAmount = bridgeTx.amount;
    }
  } catch (error) {
    record.status = "failed";
    record.errorMessage = `${error}`;
    console.error(`\n❌ [Error] Deposit failed: ${error}`);
  }

  depositRecords.set(recordId, record);
  return record;
}

/**
 * Processes a withdrawal (reverse flow)
 * USDC on Polymarket → swap to wSOL → bridge to Solana as SOL
 */
export async function processAutoSwapWithdrawal(
  params: CrossChainDepositParams,
  config: AutoSwapConfig = DEFAULT_CONFIG
): Promise<DepositWithdrawalRecord> {
  const recordId = `withdrawal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const record: DepositWithdrawalRecord = {
    id: recordId,
    type: "withdrawal",
    sourceChain: params.sourceChain,
    walletAddress: params.walletAddress,
    originalAmount: params.amount.toString(),
    originalToken: "USDC",
    usdcAmount: params.amount.toString(),
    status: "initiated",
    createdAt: Date.now(),
  };

  try {
    console.log(
      `\n💸 [Withdrawal] Processing withdrawal: ${recordId}`
    );
    console.log(`   Amount: ${params.amount} USDC`);
    console.log(`   To: ${params.walletAddress} (Solana)`);

    // Step 1: Swap USDC → wSOL
    record.status = "swapping";
    const quote = await swapService.getSwapQuote(
      params.amount.toString(),
      "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174", // USDC
      "0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F"  // wSOL
    );

    console.log(`🔄 [Swap] Swapping to wSOL...`);
    const swapTx = await swapService.executeSwap(quote, params.destinationAddress, config);

    record.swapTransaction = swapTx;

    // Step 2: Bridge wSOL → SOL on Solana
    record.status = "bridging";
    const bridgeTx = await bridgeService.initiateBridgeTransfer({
      sourceChain: "ethereum",
      walletAddress: params.destinationAddress,
      amount: parseFloat(swapTx.outputAmount),
      destinationAddress: params.walletAddress,
      autoSwap: false,
    });

    record.bridgeTransaction = bridgeTx;
    record.originalAmount = bridgeTx.amount;
    record.originalToken = "SOL";

    console.log(`\n🌉 [Bridge] Initiating wSOL → SOL bridge...`);

    record.status = "completed";
    record.completedAt = Date.now();

    console.log(`\n✅ [Complete] Withdrawal initiated`);
    console.log(`   Bridge TX: ${bridgeTx.bridgeTxId}`);
  } catch (error) {
    record.status = "failed";
    record.errorMessage = `${error}`;
    console.error(`\n❌ [Error] Withdrawal failed: ${error}`);
  }

  depositRecords.set(recordId, record);
  return record;
}

/**
 * Retrieves a deposit/withdrawal record
 */
export function getDepositRecord(recordId: string): DepositWithdrawalRecord | null {
  return depositRecords.get(recordId) || null;
}

/**
 * Gets all deposit/withdrawal records for a wallet
 */
export function getWalletRecords(
  walletAddress: string,
  type?: "deposit" | "withdrawal"
): DepositWithdrawalRecord[] {
  return Array.from(depositRecords.values()).filter((record) => {
    const addressMatch = record.walletAddress === walletAddress;
    const typeMatch = type ? record.type === type : true;
    return addressMatch && typeMatch;
  });
}

/**
 * Gets deposit/withdrawal statistics for a wallet
 */
export function getWalletStats(walletAddress: string): {
  totalDeposits: string;
  totalWithdrawals: string;
  completedCount: number;
  failedCount: number;
  pendingCount: number;
} {
  const records = getWalletRecords(walletAddress);

  return {
    totalDeposits: records
      .filter((r) => r.type === "deposit" && r.status === "completed")
      .reduce((sum, r) => {
        return (BigInt(sum) + BigInt(Math.floor(parseFloat(r.usdcAmount) * 1e6))).toString();
      }, "0"),
    totalWithdrawals: records
      .filter((r) => r.type === "withdrawal" && r.status === "completed")
      .reduce((sum, r) => {
        return (BigInt(sum) + BigInt(Math.floor(parseFloat(r.originalAmount) * 1e9))).toString();
      }, "0"),
    completedCount: records.filter((r) => r.status === "completed").length,
    failedCount: records.filter((r) => r.status === "failed").length,
    pendingCount: records.filter(
      (r) => r.status === "initiated" || r.status === "bridging" || r.status === "swapping"
    ).length,
  };
}

/**
 * Helper: Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
