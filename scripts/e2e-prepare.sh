#!/bin/sh
# Creates (if needed), migrates and seeds the separate end-to-end database.
set -e
export DATABASE_URL="${E2E_DATABASE_URL:-postgresql://fashion:fashion_dev_password@localhost:5434/fashion_store_e2e?schema=public}"
docker exec fashion_store_db psql -U fashion -d fashion_store -tc "SELECT 1 FROM pg_database WHERE datname='fashion_store_e2e'" | grep -q 1 \
  || docker exec fashion_store_db psql -U fashion -d fashion_store -c "CREATE DATABASE fashion_store_e2e"
./node_modules/.bin/prisma migrate deploy
./node_modules/.bin/tsx prisma/seed.ts
