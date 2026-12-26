ARG NODE_BASE=node:24.24.0-trixie-slim@sha256:dba4ec110a0d6a2f5c030319586a231e634325e344b80577e25f9cbf303aa6f7
FROM ${NODE_BASE} AS base
RUN if command -v apk >/dev/null; then apk upgrade --no-cache; \
    else apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*; fi

FROM base AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM base AS web
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=6012 HOSTNAME=0.0.0.0 PDF_DIR=/pdf
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 6012
CMD ["node", "server.js"]

FROM web AS generator
USER root
RUN apt-get update && apt-get install -y --no-install-recommends chromium ca-certificates fonts-noto-cjk && rm -rf /var/lib/apt/lists/* \
    && install -d -o node -g node /pdf
COPY lib ./lib
COPY scripts/generate.mjs ./scripts/
ENV HOSTNAME=127.0.0.1 CHROMIUM_PATH=/usr/bin/chromium CHROMIUM_NO_SANDBOX=true
USER node
CMD ["node", "scripts/generate.mjs"]
