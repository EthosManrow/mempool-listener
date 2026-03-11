/**
 * @file listener.js
 * @description Connects to an Ethereum WebSocket RPC and streams real-time
 *              pending transactions from the mempool, filtering for high-value
 *              ETH transfers above a configurable threshold.
 *
 * Usage:
 *   node src/listener.js
 *
 * Requires:
 *   - A WebSocket-enabled Ethereum RPC (Alchemy, Infura, or local node).
 *   - WSS_URL defined in .env
 */

const { ethers } = require("ethers");
require("dotenv").config();

// --- Configuration ---

/** Minimum ETH value to flag a transaction as "high-value". */
const MIN_ETH_THRESHOLD = process.env.MIN_ETH_THRESHOLD || "1.0";

/** WebSocket RPC endpoint. */
const WSS_URL = process.env.WSS_URL;

if (!WSS_URL) {
  console.error("ERROR: WSS_URL is not defined in .env");
  process.exit(1);
}

// --- State ---

let txCount = 0; // Total pending transactions observed.
let flaggedCount = 0; // Transactions above the threshold.

// --- Main ---

async function main() {
  console.log("=".repeat(60));
  console.log("  Mempool Transaction Listener");
  console.log(`  Threshold : >= ${MIN_ETH_THRESHOLD} ETH`);
  console.log(`  RPC       : ${WSS_URL.replace(/\/[^/]{20,}/, "/***")}`);
  console.log("=".repeat(60));
  console.log("");

  // Create a WebSocket provider for real-time event streaming.
  const provider = new ethers.WebSocketProvider(WSS_URL);

  // Wait for the provider to be ready before subscribing.
  const network = await provider.getNetwork();
  console.log(
    `Connected to ${network.name} (chainId: ${network.chainId})\n`
  );

  // Subscribe to pending transactions in the mempool.
  // The 'pending' event fires with the transaction hash of every new
  // pending transaction the node sees.
  provider.on("pending", async (txHash) => {
    txCount++;

    try {
      // Fetch the full transaction object using its hash.
      const tx = await provider.getTransaction(txHash);

      // tx can be null if the transaction was already mined or dropped
      // between the event firing and the lookup completing.
      if (!tx || !tx.value) return;

      // Convert the transaction value from wei to ETH for comparison.
      const valueInEth = ethers.formatEther(tx.value);

      // Only log transactions that exceed the configured threshold.
      if (parseFloat(valueInEth) >= parseFloat(MIN_ETH_THRESHOLD)) {
        flaggedCount++;
        logHighValueTx(tx, valueInEth);
      }
    } catch {
      // Silently skip lookup failures — common for dropped/replaced txs.
    }
  });

  // Periodic stats every 30 seconds so the user knows the stream is alive.
  setInterval(() => {
    console.log(
      `[stats] Observed: ${txCount} pending | Flagged: ${flaggedCount} high-value`
    );
  }, 30_000);

  // Graceful shutdown.
  process.on("SIGINT", () => {
    console.log("\nShutting down listener...");
    provider.destroy();
    process.exit(0);
  });
}

// --- Helpers ---

/**
 * Pretty-prints a high-value transaction to the console.
 * @param {object} tx - The ethers.js transaction object.
 * @param {string} valueInEth - The human-readable ETH value.
 */
function logHighValueTx(tx, valueInEth) {
  const timestamp = new Date().toISOString();

  console.log(`\n--- HIGH-VALUE TRANSFER (${timestamp}) ---`);
  console.log(`  Hash  : ${tx.hash}`);
  console.log(`  From  : ${tx.from}`);
  console.log(`  To    : ${tx.to || "(contract creation)"}`);
  console.log(`  Value : ${valueInEth} ETH`);
  console.log(`  Gas   : ${tx.gasLimit.toString()} @ ${ethers.formatUnits(tx.gasPrice || 0n, "gwei")} gwei`);
  console.log(`  Nonce : ${tx.nonce}`);
}

// --- Entry Point ---

main().catch((error) => {
  console.error("Fatal error:", error.message);
  process.exit(1);
});
