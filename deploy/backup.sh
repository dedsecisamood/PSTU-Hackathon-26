#!/bin/sh
# Nightly backup: database dump + encrypted report files.
# Run from deploy/ via cron, e.g.  0 2 * * * cd /srv/ereport/deploy && ./backup.sh
# Copy the backups directory to a second machine in Bangladesh. Keep FILE_ENCRYPTION_KEY
# somewhere safe and separate: without it the file backups cannot be read.
set -eu
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p backups
docker compose exec -T db pg_dump -U ereport -Fc ereport > "backups/db-$STAMP.dump"
docker compose run --rm -v "$(pwd)/backups:/backups" --entrypoint sh app -c "tar czf /backups/files-$STAMP.tgz -C /data files"
find backups -type f -mtime +30 -delete
echo "Backup done: $STAMP"
