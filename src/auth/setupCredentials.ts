import 'dotenv/config';
import { setupApiCredentials } from '../modules/authService';

/**
 * Script to generate Polymarket API credentials.
 *
 * Prerequisites:
 * - Set PRIVATE_KEY in .env (your Polygon wallet private key)
 * - Set WALLET_ADDRESS in .env (your Polygon wallet address)
 *
 * Run: npx ts-node src/auth/setupCredentials.ts
 */
async function main() {
  try {
    console.log('🔑 Generating Polymarket API credentials...\n');

    const credentials = await setupApiCredentials();

    console.log('\n✅ Credentials generated successfully!');
    console.log('⚠️  IMPORTANT: Copy the nonce from the Polymarket app or wallet and save it with your credentials.');
    console.log('   Without the nonce, you cannot regenerate the same credentials if lost.');

  } catch (error) {
    console.error('❌ Error generating credentials:', error);
    process.exit(1);
  }
}

main();