# syntax=docker/dockerfile:1
#
# Multi-stage production image for the Norbert Mountain Guide backend.
#
# NOT the deployment path. The live service runs on Render's native Node
# runtime from a source checkout — /readyz reports the database under
# /opt/render/project/src/backend/, which a container built from this file
# could not produce (its WORKDIR is /app). This image is for local and
# alternative hosting only, and nothing here is exercised by a deploy.
#
# One consequence worth stating, since it is invisible from inside this file:
# the admin portal's static bundle is written to backend/public/ by
# `npm run build:admin`, which runs from the REPOSITORY root. This build
# context is backend/, so it cannot reach it. Serving the portal from this
# image would need the context moved up a level first.
#
# Base is Debian-slim (glibc), not Alpine (musl): better-sqlite3 is a native
# addon, and building/installing it against musl is an extra source of
# surprises (prebuilt binaries targeting glibc, different libc behavior)
# that buys nothing here — the image is already small via multi-stage copies,
# not via Alpine specifically.
ARG NODE_VERSION=22-bookworm-slim

# ---- deps: full dependency tree (incl. devDependencies), for building ----
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
# build-essential + python3: in case no prebuilt better-sqlite3 binary exists
# for the target platform/arch and it must compile from source.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# ---- deps-prod: production-only dependency tree, for the runtime image ----
FROM node:${NODE_VERSION} AS deps-prod
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- build: compile TypeScript -> dist/ ----
FROM deps AS build
WORKDIR /app
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- runtime: the actual production image ----
FROM node:${NODE_VERSION} AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=deps-prod /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY drizzle ./drizzle

# The data directory is where DATABASE_URL (default file:./data/norbert.sqlite)
# lives. It MUST be a mounted volume backed by persistent disk — see the
# README's "Production deployment" section for why: SQLite lives entirely in
# this one file, and a container filesystem is ephemeral by default, so an
# unmounted /app/data means every redeploy silently starts from an empty
# database.
RUN mkdir -p /app/data \
    && groupadd --system --gid 1001 nodeapp \
    && useradd --system --uid 1001 --gid nodeapp --home-dir /app nodeapp \
    && chown -R nodeapp:nodeapp /app
VOLUME ["/app/data"]
USER nodeapp

EXPOSE 4000

# Migrations do NOT run automatically in production (see src/app.ts) — run
# `node dist/db/migrate.js` (or `docker compose run backend npm run db:migrate`
# against this image) as an explicit deploy step before starting the server,
# exactly as the README's deploy procedure describes.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Exec form: this process receives SIGTERM/SIGINT directly (no shell
# in between to absorb it), which is what src/index.ts's graceful-shutdown
# handler relies on.
CMD ["node", "dist/index.js"]
