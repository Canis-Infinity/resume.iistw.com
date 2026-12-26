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

FROM cgr.dev/chainguard/wolfi-base@sha256:0832f44406b8c9adac5783a829e2cae1daa7a7f32f56e61135f13151995385fc AS chrome
ADD --checksum=sha256:698e182d4e1144476a76e1453057a7cd8b4a5532270ff8813942df620b02a802 \
    https://storage.googleapis.com/chrome-for-testing-public/159.0.8154.112/linux64/chrome-headless-shell-linux64.zip /tmp/chrome.zip
RUN unzip -q /tmp/chrome.zip -d /opt && mv /opt/chrome-headless-shell-linux64 /opt/chrome \
    && chmod 755 /opt/chrome/chrome-headless-shell

FROM cgr.dev/chainguard/wolfi-base@sha256:0832f44406b8c9adac5783a829e2cae1daa7a7f32f56e61135f13151995385fc AS generator
RUN apk upgrade --no-cache && apk add --no-cache \
    libstdc++ ca-certificates font-noto-cjk font-liberation fontconfig libxml2-16 \
    libnss at-spi2-core libatk-1.0 libatk-bridge-2.0 libxcomposite libxdamage libxfixes \
    libxrandr mesa-gbm libxkbcommon libudev alsa-lib \
    && install -d -o 1000 -g 1000 /pdf
COPY --from=chrome /opt/chrome /opt/chrome
COPY --from=web /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=web /app /app
COPY lib ./lib
COPY scripts/generate.mjs ./scripts/
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=6012 HOSTNAME=127.0.0.1 PDF_DIR=/pdf \
    CHROMIUM_PATH=/opt/chrome/chrome-headless-shell CHROMIUM_NO_SANDBOX=true HOME=/tmp
USER 1000:1000
RUN node --version && "$CHROMIUM_PATH" --version && fc-match "Noto Sans CJK TC" | grep -q "Noto Sans CJK TC"
CMD ["node", "scripts/generate.mjs"]
