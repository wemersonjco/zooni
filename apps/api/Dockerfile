# ZOONI API — build multi-stágio (contexto = raiz do monorepo)
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY packages/engine/package.json packages/engine/package.json
COPY apps/api/package.json apps/api/package.json
RUN npm install --no-audit --no-fund

COPY packages/shared-types packages/shared-types
COPY packages/engine packages/engine
COPY apps/api apps/api
COPY data data

RUN npm run build -w packages/shared-types
RUN npm run build -w packages/engine
RUN npm run build -w apps/api

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types ./packages/shared-types
COPY --from=builder /app/packages/engine ./packages/engine
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/data ./data

EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]
