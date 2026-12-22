#!/usr/bin/env bash
# Släpp en självuppdatering när mappen har ocommittade filer från andra: bara spelets egna filer följer med.
#   bash tools/slapp-egna.sh 0.15.2 "Rubrik i version.json" "vad som ändrats (commit)"
set -euo pipefail; cd "$(dirname "$0")/.."; V=$1; T=$2; M=${3:-$2}
[ "$(git branch --show-current)" = main ] || { echo "stå på main"; exit 1; }
sed -i "s/VERSION = '[^']*'/VERSION = '$V'/" js/config.js
UT=$(node app/paket.mjs | tail -1)
V="$V" T="$T" UT="$UT" node -e 'const e=process.env,d=JSON.parse(e.UT);require("fs").writeFileSync("version.json",JSON.stringify({version:e.V,title:e.T,zip:d.zip,sha256:d.sha256},null,2)+"\n")'
git add js css index.html version.json app-paket 2>/dev/null
git commit -q -m "chore(release): $V – $M

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" -- js css index.html version.json app-paket
git tag "v$V"
# repot ägs av 8bitcat: använd det kontots inloggning bara för den här pushen, utan att byta aktivt gh-konto
git -c credential.helper= -c credential.helper='!f(){ echo username=8bitcat; echo "password=$(gh auth token -u 8bitcat)"; }; f' push -q origin main "v$V"
echo "✓ $V pushad"
