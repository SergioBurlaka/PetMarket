# Образ сайту й адмінки (Next standalone + Payload). Збирається в GitHub Actions (docker.yml),
# запускається через docker-compose.prod.yml. Секретів в образі нема — лише в .env.production на сервері.

# Версія Node — з engines у package.json
ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build у БД не ходить (сторінки, що читають Payload, динамічні), але конфіг Payload читає ці
# змінні — заглушки лише для цієї стадії, у фінальний образ вони не потрапляють.
# Шрифт Onest (next/font/google) завантажується на цьому кроці — потрібна мережа.
RUN PAYLOAD_SECRET=build-only DATABASE_URI=postgres://build:build@localhost:5432/build npm run build
# Трасування бачить шляхи від process.cwd() і кладе в standalone увесь проєкт: вихідний код (разом
# із seed), скрипти, документацію. Серверу вони не потрібні — код уже зібраний у .next/server.
# Лишається src/assets: шрифти картинки для соцмереж (src/app/opengraph-image.tsx) читаються в рантаймі
RUN cd .next/standalone \
 && find src -mindepth 1 -maxdepth 1 ! -name assets -exec rm -rf {} + \
 && rm -rf scripts *.md eslint.config.mjs postcss.config.mjs vitest.config.ts tsconfig.json

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MEDIA_DIR=/app/media

# Лише те, що потрібно серверу: standalone (server.js + потрібні node_modules, разом із sharp),
# статика й public — standalone їх не копіює сам
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# Скидання 2FA адміну, що загубив телефон (docs/deploy.md): прямий SQL через pg — Payload CLI в образі нема
COPY --from=builder --chown=node:node /app/scripts/staff-reset-2fa.mjs ./scripts/staff-reset-2fa.mjs
# Тека фото — точка монтування volume; власник node, інакше Payload не запише файл
RUN mkdir -p /app/media && chown node:node /app/media

USER node
EXPOSE 3000

# curl в образі нема — перевіряємо самим Node. start-period — час на міграції при першому старті
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]
