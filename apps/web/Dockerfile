# Сборка фронта. Контекст — корень репозитория:
#   docker build -f apps/web/Dockerfile -t lastcase-web .
FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter web...
COPY packages/shared packages/shared
COPY cases cases
COPY apps/web apps/web
# метка сборки: открытая старая вкладка после деплоя перезагрузится, а не упадёт с ошибкой
ARG DEPLOY_ID=""
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_DEPLOYMENT_ID=$DEPLOY_ID
RUN pnpm --filter web build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# standalone повторяет структуру монорепо: сервер в apps/web, кейсы в ../../cases
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /repo/apps/web/public ./apps/web/public
COPY --from=build /repo/cases ./cases
RUN mkdir -p apps/web/.next/cache && chown -R node:node apps/web/.next/cache
USER node
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["node", "server.js"]
