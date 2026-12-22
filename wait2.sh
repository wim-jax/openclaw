#!/usr/bin/env bash
# wait2.sh <run>: background waiter; reruns runner-starved jobs, then downloads
R=$1; G=wim-jax/openclaw; for t in $(seq 5); do for i in $(seq 400); do [ "$(gh api repos/$G/actions/runs/$R --jq .status)" = completed ] && break; sleep 20; done
A=$(gh api repos/$G/actions/runs/$R/artifacts --jq .total_count); [ "$A" -ge 2 ] && break; sleep 60; gh run rerun $R -R $G --failed; sleep 30; done
rm -rf ~/sources/ime-mac-out; for n in 1 2 3 4; do gh run download $R -R $G -n proof-$n -D ~/sources/ime-mac-out/$n; done; echo done > ~/sources/ime-mac-out/DONE
