#!/usr/bin/env bash
# wait.sh <run-id>: rerun jobs that never got a runner; print results when both jobs really ran
R=$1; G=wim-jax/openclaw
for t in $(seq 8); do
  for i in $(seq 300); do [ "$(gh api repos/$G/actions/runs/$R --jq .status)" = completed ] && break; sleep 20; done
  N=$(gh api repos/$G/actions/runs/$R/jobs --jq '[.jobs[]|select((.steps|length)==0)]|length'); [ "$N" = 0 ] && break
  echo "attempt $t: $N job(s) got no runner, retrying"; sleep 120; gh run rerun $R -R $G --failed || gh run rerun $R -R $G; sleep 30
done
for J in $(gh api repos/$G/actions/runs/$R/jobs --jq '.jobs[].id'); do echo "=== $J"; gh api repos/$G/actions/jobs/$J/logs 2>&1 | cut -c30- | grep -E '^(PASS|FAIL|ERROR|HEAD|BASE|SERVED|Japanese|queued|pref|activate|reload)|Error:' | cut -c1-260; done
rm -rf ~/sources/ime-mac-out; for n in safari; do gh run download $R -R $G -n proof-$n -D ~/sources/ime-mac-out/$n; done; ls ~/sources/ime-mac-out | cat
