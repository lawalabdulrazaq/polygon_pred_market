#!/usr/bin/env ts-node
// Setup script for Solana credentials
// Run with: ts-node src/auth/setupSolanaCredentials.ts

import { generateSolanaKeypair, getSolBalance } from "../modules/solanaAuthService";
import fs from "fs";
import path from "path";

async function setupSolanaCredentials() {
  console.log("\n🔐 Solana Credentials Setup\n");
  console.log("Generating a new Solana keypair for development...\n");

  const credentials = generateSolanaKeypair();

  console.log("✅ Keypair generated successfully!\n");
  console.log("📋 Add these to your .env file:\n");
  console.log(`SOLANA_SECRET_KEY=${credentials.secretKey}`);
  console.log(`SOLANA_PUBLIC_KEY=${credentials.publicKey}\n`);

  console.log("⚠️  IMPORTANT SECURITY NOTICES:\n");
  console.log("1. Never share or commit your SOLANA_SECRET_KEY");
  console.log("2. This setup is for DEVELOPMENT only");
  console.log("3. For production, use a hardware wallet or secure key manager");
  console.log("4. Fund this wallet with testnet SOL for testing\n");

  // Try to check balance
  try {
    console.log("Checking wallet balance...");
    const balance = await getSolBalance(credentials.publicKey);
    console.log(
      `Current balance: ${balance.sol} SOL (${balance.lamports} lamports)\n`
    );

    if (balance.sol === 0) {
      console.log("💡 Wallet is empty. Get testnet SOL from:");
      console.log("   https://solfaucet.com/\n");
    }
  } catch (error) {
    console.log(
      "⚠️  Could not check balance (RPC connection issue). You can check manually at:"
    );
    console.log(`   https://explorer.solana.com/address/${credentials.publicKey}\n`);
  }

  // Optionally save to .env.local
  const envPath = path.join(process.cwd(), ".env.local");
  const envContent = `SOLANA_SECRET_KEY=${credentials.secretKey}\nSOLANA_PUBLIC_KEY=${credentials.publicKey}\n`;

  console.log(`💾 Optionally save to .env.local with this command:`);
  console.log(`   echo '${envContent}' >> .env.local\n`);
}

setupSolanaCredentials().catch(console.error);
