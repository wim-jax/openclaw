#!/usr/bin/env bash
# run.sh <head|base> <repo>
cd "$(dirname "$0")"; W=$PWD; L=$1-$NAME; mkdir -p out; : > out/$L.jsonl
(cd "$2" && exec node --import ./scripts/tsx.mjs scripts/control-ui-mock-dev.ts --host 127.0.0.1 --port 19321) > out/$L-mock.log 2>&1 & M=$!
LOG=$W/out/$L.jsonl node proxy.mjs & P=$!
for i in $(seq 120); do curl -fsS -o /dev/null http://127.0.0.1:19331/chat && break; sleep 2; done
echo "SERVED $1 $(git -C "$2" rev-parse --short HEAD) sha=$(curl -fsS http://127.0.0.1:19331/src/lib/ime.ts | shasum | cut -c1-10) hangul=$(curl -fsS http://127.0.0.1:19331/src/lib/ime.ts | grep -ci hangul)"
if [ "$NAME" = safari ]; then open -a Safari http://127.0.0.1:19331/chat
else "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --no-first-run --no-default-browser-check --disable-search-engine-choice-screen --use-mock-keychain --password-store=basic --user-data-dir=/tmp/chrome-$1 http://127.0.0.1:19331/chat >/dev/null 2>&1 & fi
sleep ${SETTLE:-45}; screencapture -x out/$L-start.png;
node drive.mjs $L http://127.0.0.1:19331 & D=$!; ( sleep 1500; kill $D ) & T=$!; wait $D; kill $T
screencapture -x out/$L-end.png; [ -n "$KEEP" ] || pkill -x Safari; pkill -f "Google Chrome"; kill $P $M; sleep 3; true
