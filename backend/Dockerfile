# syntax=docker/dockerfile:1
#
# Multi-stage production image for the Norbert Mountain Guide backend.
#
# NOT the deployment path. The live service runs on Render's native Node
# runtime from a source checkout. This image is for local and alternative
# hosting only, and nothing here is exercised by a deploy.
#
# One consequence worth stating, since it is invisible from inside this file:
# the admin portal's static bundle is written to backend/public/ by
# `npm run build:admin`, which runs from the REPOSITORY root. This build
# context is backend/, so it cannot reach it. Serving the portal from this
# image would need the context moved up a level first.
#
# Base is Debian-slim (glibc). With better-sqlite3 gone there is no native
# addon left to compile — `pg` is pure JavaScript — so no build toolchain is
# installed in any stage any more. This is now a conservative default rather
# than a requirement; the image is small via multi-stage copies, not via
# Alpine specifically.
ARG NODE_VERSION=22-bookworm-slim

# ---- deps: full dependency tree (incl. devDependencies), for building ----
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- deps-prod: production-only dependency tree, for the runtime image ----
FROM node:${NODE_VERSION} AS deps-prod
WORKDIR /app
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

# The database now lives in PostgreSQL, reached over the network via
# DATABASE_URL — none of it is stored in this image or in a volume, so an
# ephemeral container filesystem no longer costs anything there.
#
# What remains in /app/data is CONTENT_UPLOAD_DIR: the content images the
# admin portal accepts. Those are still files on disk, so this one directory
# must still be a mounted volume backed by persistent disk, or uploaded
# images vanish on every redeploy.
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
# exactly as the README's deploy procedure describes. The target database must
# already exist; `db:migrate` creates tables, never the database itself.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Exec form: this process receives SIGTERM/SIGINT directly (no shell
# in between to absorb it), which is what src/index.ts's graceful-shutdown
# handler relies on.
CMD ["node", "dist/index.js"]
