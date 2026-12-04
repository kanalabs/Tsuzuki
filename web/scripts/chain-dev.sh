#!/bin/sh
# Local chain for development: anvil with saved state, plus the ledger contract.
# Writes CHAIN_RPC_URL, LEDGER_ADDRESS and RECORDER_PRIVATE_KEY to .env.local.
set -e
cd "$(dirname "$0")/.."
mkdir -p .data
# Port 8547, so it does not clash with another anvil on the default port 8545.
PORT=8547
RPC=http://127.0.0.1:$PORT
# Anvil's first default account. Public test key: never use it on a real network.
KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
ADDR=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

if cast chain-id --rpc-url $RPC >/dev/null 2>&1; then
  echo "Port $PORT is in use. Stop that process first." >&2
  exit 1
fi
anvil --port $PORT --chain-id 31337 --state .data/anvil.json --silent &
ANVIL=$!
trap 'kill $ANVIL 2>/dev/null' INT TERM EXIT
until cast chain-id --rpc-url $RPC >/dev/null 2>&1; do sleep 0.2; done

LEDGER=$(grep '^LEDGER_ADDRESS=' .env.local | cut -d= -f2)
if [ -z "$LEDGER" ] || [ "$(cast code "$LEDGER" --rpc-url $RPC)" = "0x" ]; then
  LEDGER=$(cd ../contracts && OWNER=$ADDR RECORDER=$ADDR forge script script/Deploy.s.sol \
    --rpc-url $RPC --private-key $KEY --broadcast 2>/dev/null | awk '$1 == "TsuzukiLedger" && $2 ~ /^0x/ {print $2}')
  [ -n "$LEDGER" ] || { echo "Deploy failed" >&2; exit 1; }
  echo "Deployed TsuzukiLedger at $LEDGER"
fi
sed -i.bak -e "s|^CHAIN_ID=.*|CHAIN_ID=31337|" -e "s|^CHAIN_RPC_URL=.*|CHAIN_RPC_URL=$RPC|" \
  -e "s|^LEDGER_ADDRESS=.*|LEDGER_ADDRESS=$LEDGER|" -e "s|^RECORDER_PRIVATE_KEY=.*|RECORDER_PRIVATE_KEY=$KEY|" .env.local
rm -f .env.local.bak
echo "Local chain ready at $RPC. Ledger $LEDGER. Restart \`pnpm dev\` to pick up .env.local."
wait $ANVIL
