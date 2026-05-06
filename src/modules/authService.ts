// Handles Polymarket L1 (private key) and L2 (API credentials) authentication.

import { ClobClient } from "@polymarket/clob-client-v2";
import { createWalletClient, http } from "viem";
import { polygon } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { ApiCredentials } from "../types/polymarket";
import { POLYMARKET_URLS, POLYGON_CHAIN_ID } from "../constants";

export function buildSigner() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("PRIVATE_KEY is not set in your .env file.");
  }

  const account = privateKeyToAccount(privateKey as `0x${string}`);

  const signer = createWalletClient({
    account,
    chain: polygon,
    transport: http(),
  });

  return { signer, account };
}

export async function setupApiCredentials(): Promise<ApiCredentials> {
  const { signer } = buildSigner();

  const client = new ClobClient({
    host: POLYMARKET_URLS.CLOB,
    chain: POLYGON_CHAIN_ID,
    signer,
  });

  const credentials = await client.createOrDeriveApiKey();

  console.log("✅ API credentials generated successfully.");
  console.log("📋 Add these to your .env file:\n");
  console.log(`POLY_API_KEY=${credentials.key}`);
  console.log(`POLY_SECRET=${credentials.secret}`);
  console.log(`POLY_PASSPHRASE=${credentials.passphrase}`);
  console.log("\n⚠️  Never share or commit these values.\n");

  return {
    key: credentials.key,
    secret: credentials.secret,
    passphrase: credentials.passphrase,
  };
}

export function loadCredentialsFromEnv(): ApiCredentials {
  const key = process.env.POLY_API_KEY;
  const secret = process.env.POLY_SECRET;
  const passphrase = process.env.POLY_PASSPHRASE;

  if (!key || !secret || !passphrase) {
    throw new Error(
      "Missing Polymarket API credentials in .env. " +
      "Run `ts-node src/modules/auth/setupCredentials.ts` first."
    );
  }

  return { key, secret, passphrase };
}

export function buildAuthenticatedClient(
  signatureType: 0 | 1 | 2 = 0
): ClobClient {
  const { signer } = buildSigner();
  const creds = loadCredentialsFromEnv();
  const funderAddress = process.env.WALLET_ADDRESS;

  if (!funderAddress) {
    throw new Error("WALLET_ADDRESS is not set in your .env file.");
  }

  return new ClobClient({
    host: POLYMARKET_URLS.CLOB,
    chain: POLYGON_CHAIN_ID,
    signer,
    creds: {
      key: creds.key,
      secret: creds.secret,
      passphrase: creds.passphrase,
    },
    signatureType,
    funderAddress,
  });
}
