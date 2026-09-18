# Debian slim (glibc): better-sqlite3 and Prisma ship prebuilt binaries for it,
# so npm ci does not depend on compiling native modules like it does on Alpine.
FROM node:22-slim AS build
WORKDIR /app

# Build tools are only a fallback for native modules without a prebuilt binary.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY tsconfig.json server.ts ./
COPY prisma ./prisma
COPY src ./src
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
RUN mkdir -p storage sessions

EXPOSE 3012
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/server.js"]
