FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY tsconfig.json vite.config.ts index.html ./
COPY public/ public/
COPY src/ src/
COPY supabase/functions/tea/contract.ts supabase/functions/tea/missions.ts supabase/functions/tea/tamilMissions.ts supabase/functions/tea/languages.ts supabase/functions/tea/
COPY supabase/functions/tea/packs/ supabase/functions/tea/packs/
RUN pnpm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY demo.nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /srv/karka/
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1
