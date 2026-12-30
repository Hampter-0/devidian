# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

# Manifests first, so the dependency layer is cached until the lockfile changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/db/package.json packages/db/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

COPY . .
RUN pnpm --filter @devidian/web build && pnpm --filter @devidian/api build

FROM node:24-alpine
WORKDIR /app
# For the backups; as new as the database, or newer.
RUN apk add --no-cache postgresql18-client
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    WEB_DIST_DIR=/app/web \
    MIGRATIONS_DIR=/app/migrations \
    DATA_DIR=/app/data \
    BACKUP_DIR=/app/backups

# The API is bundled, so the image needs no node_modules.
COPY --from=build --chown=node:node /app/apps/api/dist ./
COPY --from=build --chown=node:node /app/apps/web/dist ./web
COPY --from=build --chown=node:node /app/packages/db/migrations ./migrations
# What Settings > Updates compares with.
ARG DEVIDIAN_CHANNEL=source
ARG DEVIDIAN_COMMIT=
ENV DEVIDIAN_CHANNEL=$DEVIDIAN_CHANNEL DEVIDIAN_COMMIT=$DEVIDIAN_COMMIT
RUN mkdir -p /app/data /app/backups && chown node:node /app/data /app/backups

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3000/health > /dev/null || exit 1
CMD ["node", "--enable-source-maps", "main.js"]
