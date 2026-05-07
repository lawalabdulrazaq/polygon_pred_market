// Handles Solana wallet creation, key management, and validation
import {
  Connection,
  Keypair,
  PublicKey,
  LAMPORTS_PER_SOL,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { SolanaCredentials, SolanaWallet, SolanaWalletAdapter } from "../types/polymarket";

const SOLANA_RPC = process.env.SOLANA_RPC || "https://api.mainnet-beta.solana.com";

export function getSolanaConnection(): Connection {
  return new Connection(SOLANA_RPC, "confirmed");
}

/**
 * Sends a SOL transfer transaction using a connected wallet adapter
 */
export async function sendSolanaTransferWithAdapter(
  connection: Connection,
  adapter: SolanaWalletAdapter,
  destinationAddress: string,
  amountSol: number
): Promise<string> {
  const destinationKey = new PublicKey(destinationAddress);
  const sourceKey = new PublicKey(adapter.publicKey);
  const lamports = Math.round(amountSol * LAMPORTS_PER_SOL);

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: sourceKey,
      toPubkey: destinationKey,
      lamports,
    })
  );

  transaction.feePayer = sourceKey;
  transaction.recentBlockhash = (
    await connection.getLatestBlockhash("finalized")
  ).blockhash;

  if (!adapter.signTransaction) {
    throw new Error("Connected Solana wallet adapter cannot sign transactions.");
  }

  const signedTx = await adapter.signTransaction(transaction);

  if (adapter.sendTransaction) {
    return adapter.sendTransaction(signedTx, connection);
  }

  const raw = signedTx.serialize();
  return connection.sendRawTransaction(raw);
}

/**
 * Creates a new Solana keypair for testing/development
 * DO NOT USE IN PRODUCTION - Use secure key management instead
 */
export function generateSolanaKeypair(): SolanaCredentials {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toString(),
    secretKey: Buffer.from(keypair.secretKey).toString("base64"),
  };
}

/**
 * Loads a Solana keypair from environment variables
 */
export function loadSolanaKeypairFromEnv(): Keypair {
  const secretKeyB64 = process.env.SOLANA_SECRET_KEY;

  if (!secretKeyB64) {
    throw new Error(
      "SOLANA_SECRET_KEY not found in .env. " +
        "Generate one with: ts-node src/auth/setupSolanaCredentials.ts"
    );
  }

  try {
    const secretKeyBuffer = Buffer.from(secretKeyB64, "base64");
    return Keypair.fromSecretKey(secretKeyBuffer);
  } catch (error) {
    throw new Error(`Invalid SOLANA_SECRET_KEY format: ${error}`);
  }
}

/**
 * Validates a Solana public key format
 */
export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Gets the Solana wallet object from public key
 */
export function getSolanaWallet(publicKeyString: string): SolanaWallet {
  try {
    const publicKey = new PublicKey(publicKeyString);
    return {
      publicKey: publicKey.toString(),
      isValid: true,
    };
  } catch {
    return {
      publicKey: publicKeyString,
      isValid: false,
    };
  }
}

/**
 * Fetches SOL balance for a given wallet address
 */
export async function getSolBalance(
  walletAddress: string
): Promise<{ sol: number; lamports: number }> {
  if (!isValidSolanaAddress(walletAddress)) {
    throw new Error(`Invalid Solana address: ${walletAddress}`);
  }

  const connection = getSolanaConnection();
  const publicKey = new PublicKey(walletAddress);
  const lamports = await connection.getBalance(publicKey);

  return {
    lamports,
    sol: lamports / LAMPORTS_PER_SOL,
  };
}

/**
 * Derives a new Solana address from existing keypair (account index)
 */
export function deriveSolanaAddress(
  keypair: Keypair,
  _accountIndex: number = 0
): string {
  // For now, we use the keypair's public key directly
  // In production, use BIP44 derivation paths
  return keypair.publicKey.toString();
}

/**
 * Validates a transaction signature
 */
export async function validateTransactionSignature(
  signature: string
): Promise<boolean> {
  try {
    const connection = getSolanaConnection();
    const status = await connection.getSignatureStatus(signature);
    return status.value?.confirmationStatus !== null;
  } catch {
    return false;
  }
}
