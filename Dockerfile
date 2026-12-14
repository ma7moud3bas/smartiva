FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS web-build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM base AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=web-build /app/.next/standalone ./
COPY --from=web-build /app/.next/static ./.next/static
COPY --from=web-build /app/public ./public
COPY --from=web-build /app/node_modules/.prisma ./node_modules/.prisma
USER node
CMD ["node", "server.js"]

FROM base AS api
ENV NODE_ENV=production PORT=3001
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY server ./
COPY shared /app/shared
COPY prisma /app/prisma
RUN npx prisma generate --schema prisma/schema.prisma \
    && mkdir -p /app/uploads /app/server/logs \
    && chown -R node:node /app/uploads /app/server/logs \
    && ln -s /app/server/node_modules /app/node_modules
USER node
CMD ["node", "app.js"]
