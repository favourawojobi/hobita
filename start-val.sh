#!/bin/bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
nohup solana-test-validator --ledger ~/ledger --rpc-port 8899 > /tmp/validator.log 2>&1 &
echo $! > /tmp/validator.pid
