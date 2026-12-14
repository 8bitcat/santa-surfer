#!/usr/bin/env bash
# Driftsätter Santa Surfers server (server/) på Cloudflare: Worker + Durable Objects (Rum = reläet, Hub = vänner/push)
# + egen domän santasurfer.8bitcat.io. Kör i Git Bash. (Samma upplägg som Knuffrakans skript.)
#   bash tools/server-deploy.sh            # ny kod
#   bash tools/server-deploy.sh --secrets  # första gången: APNS_KEY (Apples .p8) och TEST_NYCKEL (för server/test.mjs)
#   bash tools/server-deploy.sh --admin    # ny kod + ADMIN_NYCKEL (för /admin/nyhet, nyckeln i .secrets/admin-nyckel.txt)
# Nycklarna läses bara här och skrivs aldrig ut.
set -euo pipefail
cd "$(dirname "$0")/../server"
export CLOUDFLARE_API_TOKEN="$(tr -d '\r\n ' < /c/Users/palss/.secrets/cloudflare-workers.txt)"
[ -d node_modules ] || npm install --no-audit --no-fund > /dev/null 2>&1
export CLOUDFLARE_ACCOUNT_ID="$(npx wrangler whoami 2>/dev/null | grep -oE '[0-9a-f]{32}' | head -1)"
npx wrangler deploy 2>&1 | grep -vE "^\s*$" | tail -8
if [ "${1:-}" = "--secrets" ]; then
  tr -d '\r' < /c/Users/palss/Downloads/AuthKey_LSUKCX663J.p8 | npx wrangler secret put APNS_KEY > /dev/null && echo "APNS_KEY satt"
  # testnyckeln: skapas en gång och sparas bland hemligheterna, så att test.mjs kan städa bort sina testspelare
  TESTFIL=/c/Users/palss/.secrets/santasurfer-test.txt
  [ -s "$TESTFIL" ] || node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))" > "$TESTFIL"
  tr -d '\r\n ' < "$TESTFIL" | npx wrangler secret put TEST_NYCKEL > /dev/null && echo "TEST_NYCKEL satt"
fi
if [ "${1:-}" = "--secrets" ] || [ "${1:-}" = "--admin" ]; then
  # adminnyckeln för /admin/nyhet (tools/nyhet.mjs): skapas en gång i repots .secrets/ (gitignorerad)
  ADMINFIL="$(cd .. && pwd)/.secrets/admin-nyckel.txt"
  mkdir -p "$(dirname "$ADMINFIL")"
  [ -s "$ADMINFIL" ] || node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))" > "$ADMINFIL"
  tr -d '\r\n ' < "$ADMINFIL" | npx wrangler secret put ADMIN_NYCKEL > /dev/null && echo "ADMIN_NYCKEL satt"
fi
echo "---"; curl -s https://santasurfer.8bitcat.io/ || true; echo
