#!/bin/bash
# Schedules the weekly Supermercados MAS sync on this Mac (Mondays 10:00, or on wake).
#   install-mac.sh              install or update
#   install-mac.sh --uninstall  remove the schedule and the saved token
set -euo pipefail

LABEL="com.comidas.sync-mas"
SERVICE="comidas-sync-token"
APP="${HOME:?}/Library/Application Support/comidas-sync"
PLIST="${HOME:?}/Library/LaunchAgents/$LABEL.plist"
HERE="$(cd "$(dirname "$0")" && pwd)"

if [ "${1:-}" = "--uninstall" ]; then
  launchctl bootout "gui/$UID/$LABEL" 2>/dev/null || true
  rm -f "${PLIST:?}"
  security delete-generic-password -s "$SERVICE" >/dev/null 2>&1 || true
  echo "Removed the schedule and the token. Script copies stay in: $APP"
  exit 0
fi

NODE="$(command -v node)" || { echo "Node is required"; exit 1; }

# Copies, so switching branches in the repo never breaks the job.
mkdir -p "$APP" "$HOME/Library/LaunchAgents"
cp "$HERE"/{lib,mas,mercadona,aldi,sync}.mjs "$APP/"
grep '^VITE_SUPABASE_URL=' "$HERE/../../.env" > "$APP/env"

if ! security find-generic-password -s "$SERVICE" >/dev/null 2>&1; then
  echo "Paste the SYNC_TOKEN (it is stored in your Keychain and not shown):"
  security add-generic-password -a "$USER" -s "$SERVICE" -w
fi

cat > "$APP/run.sh" <<EOF
#!/bin/bash
cd "$APP" || exit 1
export SYNC_TOKEN="\$(security find-generic-password -s "$SERVICE" -w)"
date
exec "$NODE" --env-file=env sync.mjs mas
EOF
chmod 700 "$APP/run.sh"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>$APP/run.sh</string></array>
  <key>StartCalendarInterval</key><dict>
    <key>Weekday</key><integer>1</integer><key>Hour</key><integer>10</integer><key>Minute</key><integer>0</integer>
  </dict>
  <key>StandardOutPath</key><string>$APP/sync.log</string>
  <key>StandardErrorPath</key><string>$APP/sync.log</string>
</dict></plist>
EOF

launchctl bootout "gui/$UID/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$UID" "$PLIST"
launchctl kickstart "gui/$UID/$LABEL"
echo "Scheduled for Mondays at 10:00. First sync started now (about 10 minutes)."
echo "Log: $APP/sync.log"
