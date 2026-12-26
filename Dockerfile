FROM node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
RUN apk upgrade --no-cache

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
RUN apk add --no-cache chromium ca-certificates font-noto-cjk \
    && install -d -o node -g node /pdf
COPY lib ./lib
COPY scripts/generate.mjs ./scripts/
ENV HOSTNAME=127.0.0.1 CHROMIUM_PATH=/usr/bin/chromium CHROMIUM_NO_SANDBOX=true
USER node
CMD ["node", "scripts/generate.mjs"]
