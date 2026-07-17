# ─── Base ─────────────────────────────────────────────────────
FROM node:22-alpine AS base
RUN apk add --no-cache curl && npm i -g npm@latest
WORKDIR /app

# ─── Dependencies ────────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
RUN npm ci --only=production && cp -r node_modules /prod_node_modules
RUN npm ci

# ─── Build ───────────────────────────────────────────────────
FROM deps AS build
COPY . .
RUN npm run build

# ─── Production ──────────────────────────────────────────────
FROM node:22-alpine AS production
RUN apk add --no-cache curl tini
WORKDIR /app

# Copy production deps + built artifacts
COPY --from=deps /prod_node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/package.json ./
COPY --from=build /app/uploads ./uploads

# Security: non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser

EXPOSE 3001
ENTRYPOINT ["tini", "--"]
CMD ["node", "dist/server.cjs"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1
