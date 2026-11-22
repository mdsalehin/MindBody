#!/usr/bin/env bash
# One-time setup for staff invites (task 2.4). Run it yourself, from web/:
#   bash scripts/setup-staff-access-key.sh
#
# It creates the "pulse-staff-access" client credential in Blocks IAM. That machine key may
# only invite users, switch them on or off, and set their roles. Then it stores the key's
# secret as a Blocks secret, so only the staff-access function can read it.
# The secret is never printed and never written inside the repo: it goes through a private
# temporary file that is deleted at the end.
set -euo pipefail
umask 077

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "Creating the pulse-staff-access machine key in Blocks..."
blocks auth client-credentials save --name pulse-staff-access \
  --permissions blocks-iam::iam::create-users,blocks-iam::iam::deactivate-users,blocks-iam::iam::activate-users,blocks-iam::iam::manage-user-roles \
  --access-token-valid-minutes 5 --active --yes --json > "$tmp/created.json"

python3 - "$tmp" <<'PY'
import json, sys
folder = sys.argv[1]
data = json.load(open(f"{folder}/created.json"))

def find(node, names):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in names and isinstance(value, str) and value:
                return value
            found = find(value, names)
            if found:
                return found
    return None

secret = find(data, {"clientSecret", "client_secret"})
client_id = find(data, {"clientId", "client_id", "itemId"})
if not secret or not client_id:
    sys.exit("Blocks did not return a client id and secret. Nothing was stored.")
open(f"{folder}/secret", "w").write(secret)
open(f"{folder}/client_id", "w").write(client_id)
PY

echo "Storing its secret in Blocks secrets..."
blocks secrets set pulse-staff-access-secret --value-file "$tmp/secret" \
  --description "Secret of the pulse-staff-access client credential, read by the staff-access function" \
  --yes --json > "$tmp/stored.json"

client_id="$(cat "$tmp/client_id")"
secret_id="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("secretId",""))' "$tmp/stored.json")"

echo
echo "Done."
echo "  client id: $client_id"
echo "  secret id: $secret_id"
echo "Tell Claude these two lines. They are ids, not the secret itself."
