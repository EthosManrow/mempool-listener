# Mempool Transaction Listener

A lightweight Node.js script that connects to an Ethereum WebSocket RPC and streams **real-time pending transactions** from the mempool, filtering for high-value ETH transfers.

## Stack

| Layer | Tool |
|---|---|
| Runtime | Node.js |
| Library | ethers.js v6 |
| Transport | WebSocket (WSS) |
| Network | Ethereum Mainnet (configurable) |

## Project Structure

```
├── src/
│   └── listener.js    # Core mempool streaming logic
├── .env.example       # Environment variable template
├── package.json
└── README.md
```

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your WSS_URL (Alchemy, Infura, or local node)

# 3. Start the listener
npm start
```

## Sample Output

```
============================================================
  Mempool Transaction Listener
  Threshold : >= 1.0 ETH
  RPC       : wss://eth-mainnet.g.alchemy.com/v2/***
============================================================

Connected to mainnet (chainId: 1)

--- HIGH-VALUE TRANSFER (2026-03-15T14:32:01.123Z) ---
  Hash  : 0xabc123...
  From  : 0x1234...
  To    : 0x5678...
  Value : 42.5 ETH
  Gas   : 21000 @ 35.2 gwei
  Nonce : 127

[stats] Observed: 3841 pending | Flagged: 12 high-value
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `WSS_URL` | — | WebSocket RPC endpoint (required) |
| `MIN_ETH_THRESHOLD` | `1.0` | Minimum ETH value to flag a transaction |

## How It Works

1. Opens a persistent WebSocket connection to an Ethereum node.
2. Subscribes to the `pending` transaction event via `provider.on('pending', ...)`.
3. For each pending tx hash, fetches the full transaction object.
4. Compares the transaction's ETH value against the threshold.
5. Logs any transaction that meets or exceeds the threshold with full details.

## License

MIT
