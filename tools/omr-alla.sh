#!/bin/bash
# alla scener i parallella delar: tools/omr-alla.sh <fore|efter> [del-regexp ...]
f=$1; shift; d=("$@"); [ ${#d[@]} -eq 0 ] && d=('^ui-meny|^galleri' '^ui-ruta-[a-g]|^ui-ruta-l' '^ui-ruta-[h-km-z]' '^lopp-(tom|alp|hopp|res|paus)' '^lopp-(norr|pep|fj)|^lage')
for r in "${d[@]}"; do timeout 90 node "$(dirname "$0")/omr.mjs" $f "$r" & done; wait
