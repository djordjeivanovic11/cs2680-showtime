#!/bin/bash
# usage: ./pstill.sh outdir t1 t2 ...  (renders stills in parallel, then a contact sheet)
out=$1; shift
rm -rf "$out"; mkdir -p "$out"
printf '%s\n' "$@" | xargs -P 10 -I{} node still.js "$out" {}
node sheet.js "$out" "$out.png" 4
