#!/usr/bin/env bash
# Off-server backup: encrypted Mongo dump + uploads archive -> Cloudflare R2 bucket.
#
# Run on the VPS as the deploy user (needs docker group access and the rclone remote configured):
#   BACKUP_PASSPHRASE=... /srv/bgsc/platform/Backend/deploy/backup-r2.sh
# Prerequisites:
#   - rclone remote "r2" pointing at the R2 S3 endpoint, bucket bgsc-prod-backups (private)
#   - BACKUP_PASSPHRASE kept in a root-only env file, e.g. /etc/bgsc/backup.env
# Restore: rclone copy r2:bgsc-prod-backups/<STAMP> ./restore && sha256sum -c SHA256SUMS,
#   decrypt with `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE`,
#   then `gunzip < mongo-*.archive.gz | mongorestore --archive --gzip ...` and untar uploads into the volume.
set -euo pipefail

COMPOSE_DIR=${COMPOSE_DIR:-/srv/bgsc/platform/Backend}
ENV_FILE=${ENV_FILE:-/etc/bgsc/backend.production.env}
R2_REMOTE=${R2_REMOTE:-r2:bgsc-prod-backups}
RETENTION_DAYS=${RETENTION_DAYS:-7}
: "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE (e.g. in /etc/bgsc/backup.env)}"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

COMPOSE=(docker compose --project-name bgsc-prod --env-file "$ENV_FILE"
  -f docker-compose.yml -f compose.production.yml)

cd "$COMPOSE_DIR"

# Stream directly through openssl so backups never write both a full unencrypted archive and
# an encrypted copy on disk at the same time (~1x instead of ~2x scratch space).
# Root creds live in the container env (MONGO_INITDB_ROOT_PASSWORD comes from the compose env file).
"${COMPOSE[@]}" exec -T mongodb sh -c \
  'mongodump --archive --gzip --username bgsc_admin --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin' \
  | openssl enc -aes-256-cbc -salt -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE \
  > "$WORK/mongo-$STAMP.archive.gz.enc"

# Shared uploads volume, read through the container that already mounts it.
"${COMPOSE[@]}" exec -T media-service tar czf - -C /app/uploads . \
  | openssl enc -aes-256-cbc -salt -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE \
  > "$WORK/uploads-$STAMP.tar.gz.enc"

(cd "$WORK" && sha256sum ./*.enc > SHA256SUMS)

rclone copy "$WORK" "$R2_REMOTE/$STAMP"

# Prune only after today's upload succeeded, so the last good copy is never removed by a failing run.
rclone delete "$R2_REMOTE" --min-age "${RETENTION_DAYS}d"

echo "backup $STAMP uploaded to $R2_REMOTE/$STAMP"
