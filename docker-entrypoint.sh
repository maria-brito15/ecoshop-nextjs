#!/bin/sh
# =============================================================================
# DOCKER ENTRYPOINT - ECOSHOP API
# =============================================================================
# Waits for Postgres and Redis, then starts the command. `prisma generate` runs in
# the image build and `prisma migrate deploy` in the `migrate` service.

set -e

echo "Waiting for PostgreSQL..."
while ! nc -z postgres 5432; do
  sleep 1
done

echo "Waiting for Redis..."
while ! nc -z redis 6379; do
  sleep 1
done

if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

echo "Starting the application"
exec "$@"
