#!/usr/bin/env bash
# run.sh <head|base> <repo>
cd "$(dirname "$0")"; W=$PWD; L=$1-$NAME; mkdir -p out; : > out/$L.jsonl
(cd "$2" && exec node --import ./scripts/tsx.mjs scripts/control-ui-mock-dev.ts --host 127.0.0.1 --port 19321) > out/$L-mock.log 2>&1 & M=$!
LOG=$W/out/$L.jsonl node proxy.mjs & P=$!
for i in $(seq 120); do curl -fsS -o /dev/null http://127.0.0.1:19331/chat && break; sleep 2; done
if [ "$NAME" = safari ]; then open -a Safari http://127.0.0.1:19331/chat
else "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --no-first-run --no-default-browser-check --disable-search-engine-choice-screen --use-mock-keychain --password-store=basic --user-data-dir=/tmp/chrome-$1 http://127.0.0.1:19331/chat >/dev/null 2>&1 & fi
sleep 45; screencapture -x out/$L-start.png; screencapture -v -V 900 out/$L.mov >/dev/null 2>&1 & R=$!
node drive.mjs $L http://127.0.0.1:19331 & D=$!; ( sleep 840; kill $D ) & T=$!; wait $D; kill $T
screencapture -x out/$L-end.png; kill -INT $R; sleep 5; pkill -x Safari; pkill -f "Google Chrome"; kill $P $M; sleep 3; true
