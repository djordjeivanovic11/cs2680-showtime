#!/bin/bash
# usage: stills.sh outdir t1 t2 ... (runs up to 10 in parallel)
out=$1; shift
for t in "$@"; do node still.js "$out" "$t" & 
  while [ $(jobs -r | wc -l) -ge 10 ]; do sleep 0.2; done
done; wait
