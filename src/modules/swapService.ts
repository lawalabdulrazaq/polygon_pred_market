// Handles automatic token swapping on Polygon (wSOL → USDC)
// Uses Uniswap V3 for liquidity and price discovery

import { SwapQuote, SwapTransaction, AutoSwapConfig } from "../types/polymarket";
import axios from "axios";

// Token addresses on Polygon
const WRAPPED_SOL_ADDRESS_POLYGON =
  "0xD31a59d85C62E69BeF7680976c0AB84B5c60eB1F";
const USDC_ADDRESS_POLYGON = "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174";
const MATIC_TOKEN_ADDRESS = "0x0000000000000000000000000000000000000000";

// Uniswap V3 Router on Polygon
const UNISWAP_V3_ROUTER = "0xE592427A0AEce92De3Edee1F18E0157C05861564";
const UNISWAP_V3_QUOTER = "0xb27F7F55DD7EEcFA8EB6b4fbE41E7C00d2F79A78";

// Default swap configuration
const DEFAULT_SWAP_CONFIG: AutoSwapConfig = {
  enabled: true,
  slippageTolerance: 0.5, // 0.5%
  maxPriceImpact: 2.0, // 2%
  gasMultiplier: 1.1, // 10% buffer
};

/**
 * Gets a swap quote from Uniswap V3
 */
export async function getSwapQuote(
  inputAmount: string, // In wei/lamports
  inputToken: string = WRAPPED_SOL_ADDRESS_POLYGON,
  outputToken: string = USDC_ADDRESS_POLYGON
): Promise<SwapQuote> {
  try {
    // In production, call Uniswap quoter contract or API
    // For demo, we'll simulate with a static price
    const mockOutputAmount = (
      BigInt(inputAmount) *
      BigInt(4) // 1 wSOL ≈ 140 USDC (approximate mock price)
    ).toString();

    return {
      inputToken,
      outputToken,
      inputAmount,
      outputAmount: mockOutputAmount,
      priceImpact: "0.2", // %
      fee: (BigInt(mockOutputAmount) / BigInt(1000)).toString(), // 0.1% fee
      route: [inputToken, MATIC_TOKEN_ADDRESS, outputToken],
    };
  } catch (error) {
    throw new Error(`Failed to get swap quote: ${error}`);
  }
}

/**
 * Validates swap parameters against slippage and price impact limits
 */
export function validateSwapQuote(
  quote: SwapQuote,
  config: AutoSwapConfig = DEFAULT_SWAP_CONFIG
): { isValid: boolean; issues: string[] } {
  const issues: string[] = [];

  const priceImpact = parseFloat(quote.priceImpact);
  if (priceImpact > config.maxPriceImpact) {
    issues.push(
      `Price impact ${priceImpact}% exceeds max ${config.maxPriceImpact}%`
    );
  }

  // Calculate slippage: (outputAmount - (inputAmount * price)) / (inputAmount * price)
  const expectedOutput =
    (BigInt(quote.inputAmount) * BigInt(4)) / BigInt(1e18); // Mock price
  const slippage =
    parseFloat(
      (
        (1 -
          parseFloat(quote.outputAmount) /
            parseFloat(expectedOutput.toString())) *
        100
      ).toString()
    ) || 0;

  if (slippage > config.slippageTolerance) {
    issues.push(
      `Slippage ${slippage.toFixed(2)}% exceeds tolerance ${config.slippageTolerance}%`
    );
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}

/**
 * Executes a token swap on Uniswap V3
 * Returns a SwapTransaction with status and hash
 */
export async function executeSwap(
  quote: SwapQuote,
  recipientAddress: string,
  config: AutoSwapConfig = DEFAULT_SWAP_CONFIG
): Promise<SwapTransaction> {
  // Validate quote before execution
  const validation = validateSwapQuote(quote, config);
  if (!validation.isValid) {
    throw new Error(`Swap validation failed: ${validation.issues.join(", ")}`);
  }

  // Mock swap execution
  const txHash = `0x${Math.random().toString(16).substr(2, 64)}`;
  const swapTx: SwapTransaction = {
    swapTxId: `swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    inputToken: quote.inputToken,
    outputToken: quote.outputToken,
    inputAmount: quote.inputAmount,
    outputAmount: quote.outputAmount,
    actualAmount: quote.outputAmount, // Will be updated after confirmation
    status: "pending",
    hash: txHash,
    timestamp: Date.now(),
    slippage: quote.priceImpact,
  };

  console.log(`[Swap] Initiated swap: ${swapTx.swapTxId}`);
  console.log(`  Input: ${quote.inputAmount} ${quote.inputToken}`);
  console.log(`  Expected Output: ${quote.outputAmount} ${quote.outputToken}`);
  console.log(`  Transaction Hash: ${txHash}`);

  return swapTx;
}

/**
 * Monitors swap transaction status
 */
export async function checkSwapStatus(
  swapTxId: string,
  txHash: string
): Promise<SwapTransaction> {
  // Mock implementation - query blockchain in production
  console.log(`[Swap] Checking status for: ${swapTxId}`);

  // Simulate completion
  const isCompleted = Math.random() > 0.2; // 80% completion rate

  return {
    swapTxId,
    inputToken: WRAPPED_SOL_ADDRESS_POLYGON,
    outputToken: USDC_ADDRESS_POLYGON,
    inputAmount: "1000000000", // Example
    outputAmount: "4000000000", // Example
    actualAmount: isCompleted ? "3980000000" : "4000000000", // Slight slippage
    status: isCompleted ? "completed" : "pending",
    hash: txHash,
    timestamp: Date.now(),
    slippage: "0.5",
  };
}

/**
 * Gets swap history for an address
 */
export async function getSwapHistory(
  walletAddress: string
): Promise<SwapTransaction[]> {
  // Mock implementation
  console.log(`[Swap] Fetching swap history for ${walletAddress}`);

  return [
    {
      swapTxId: "swap_001",
      inputToken: WRAPPED_SOL_ADDRESS_POLYGON,
      outputToken: USDC_ADDRESS_POLYGON,
      inputAmount: "1000000000",
      outputAmount: "4000000000",
      actualAmount: "3990000000",
      status: "completed",
      hash: "0x123abc...",
      timestamp: Date.now() - 60 * 60 * 1000,
      slippage: "0.25",
    },
  ];
}

/**
 * Estimates gas cost for a swap
 */
export async function estimateSwapGas(
  inputAmount: string,
  config: AutoSwapConfig = DEFAULT_SWAP_CONFIG
): Promise<{
  gasUnits: string;
  gasPriceGwei: string;
  totalCostUSDC: string;
}> {
  // Mock gas estimation
  const baseGas = "200000"; // Uniswap V3 typical gas usage
  const adjustedGas = (
    BigInt(baseGas) * BigInt(Math.round(config.gasMultiplier * 10))
  )
    .toString()
    .slice(0, -1);
  const gasPriceGwei = "50"; // Current mock gas price

  return {
    gasUnits: adjustedGas,
    gasPriceGwei,
    totalCostUSDC: ((BigInt(adjustedGas) * BigInt(gasPriceGwei)) / BigInt(1e9))
      .toString(),
  };
}

/**
 * Gets current token price on Polygon
 */
export async function getTokenPrice(
  tokenAddress: string
): Promise<{ priceUSD: string; source: string }> {
  // Mock implementation - use Coingecko API in production
  if (tokenAddress === WRAPPED_SOL_ADDRESS_POLYGON) {
    return {
      priceUSD: "140.50", // Mock SOL price
      source: "coingecko",
    };
  }

  if (tokenAddress === USDC_ADDRESS_POLYGON) {
    return {
      priceUSD: "1.00",
      source: "coingecko",
    };
  }

  throw new Error(`Price not available for token: ${tokenAddress}`);
}

/**
 * Creates a swap route from one token to another
 * Can include intermediate tokens for better liquidity
 */
export function buildSwapRoute(
  inputToken: string,
  outputToken: string
): string[] {
  // Direct route: input -> WMATIC -> output (if liquidity is good)
  // For wSOL -> USDC, we go through WMATIC for better liquidity
  const route = [inputToken, MATIC_TOKEN_ADDRESS, outputToken];
  return route;
}
