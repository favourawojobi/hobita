#!/bin/bash
set -e
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
rm -rf /home/dell/ledger
/home/dell/.local/share/solana/install/active_release/bin/solana-test-validator --ledger /home/dell/ledger --rpc-port 8899 > /tmp/validator.log 2>&1 &
VALPID=$!
echo "validator pid $VALPID"
for i in $(seq 1 30); do
  if /home/dell/.local/share/solana/install/active_release/bin/solana --url http://localhost:8899 gossip >/dev/null 2>&1; then echo "RPC up"; break; fi
  sleep 2
done
/home/dell/.local/share/solana/install/active_release/bin/solana --url http://localhost:8899 --keypair /home/dell/localnet-deployer.json airdrop 10
/home/dell/.local/share/solana/install/active_release/bin/solana --url http://localhost:8899 --keypair /home/dell/localnet-deployer.json program deploy /mnt/c/Users/DELL/Documents/GitHub/dev3pack/hobita/ci-artifact/deploy/hobita.so --program-id /mnt/c/Users/DELL/Documents/GitHub/dev3pack/hobita/keys/hobita-devnet.json
echo "DEPLOY DONE"
kill $VALPID 2>/dev/null; echo "validator stopped"