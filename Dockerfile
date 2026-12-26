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

FROM cgr.dev/chainguard/wolfi-base@sha256:0832f44406b8c9adac5783a829e2cae1daa7a7f32f56e61135f13151995385fc AS compiler
RUN apk add --no-cache build-base pkgconf autoconf automake libtool linux-headers

FROM compiler AS sqlite
RUN apk add --no-cache tcl
ADD --checksum=sha256:99166d3e9321b8e7307bd73d2c7cb08e134528d10659ff0a3f631f6c9c54b5c9 https://codeload.github.com/sqlite/sqlite/tar.gz/aed5a1e0714c5042478f2a52674362bc219bb75f /tmp/sqlite.tgz
WORKDIR /src
RUN tar xzf /tmp/sqlite.tgz --strip-components=1 && ./configure --disable-tcl --disable-fts5 \
    && make -j2 sqlite3.c \
    && mkdir -p /out/usr/lib \
    && cc -O2 -fPIC -shared -DSQLITE_ENABLE_COLUMN_METADATA -DSQLITE_ENABLE_FTS3 \
       -DSQLITE_ENABLE_FTS4 -DSQLITE_ENABLE_RTREE -DSQLITE_ENABLE_DBSTAT_VTAB \
       -Wl,-soname,libsqlite3.so.0,-z,relro,-z,now -o /out/usr/lib/libsqlite3.so.0 sqlite3.c -lm -ldl -pthread

RUN cc -I. -x c - -x none /out/usr/lib/libsqlite3.so.0 -o /tmp/check-sqlite <<'EOF'
#include <stddef.h>
#include "sqlite3.h"
int main(void) {
    sqlite3 *db = NULL;
    if (sqlite3_open(":memory:", &db) != SQLITE_OK) return 1;
    int status = sqlite3_exec(db, "CREATE TABLE docs(id INTEGER)", NULL, NULL, NULL);
    sqlite3_close(db);
    return status != SQLITE_OK || sqlite3_compileoption_used("ENABLE_FTS5");
}
EOF
RUN LD_LIBRARY_PATH=/out/usr/lib /tmp/check-sqlite

FROM compiler AS alsa
ADD --checksum=sha256:b6711bfb79850d64641338c761cb7e6111efa6137b13e24b395e2353c5407d41 https://codeload.github.com/alsa-project/alsa-lib/tar.gz/8b5f6c1a6c36646c4efd749c7a4f5103e7f669af /tmp/alsa.tgz
WORKDIR /src
RUN tar xzf /tmp/alsa.tgz --strip-components=1 && autoreconf -fi \
    && ./configure --prefix=/usr --disable-topology --disable-python --disable-static --with-pcm-plugins=null \
    && make -j2 -C include && make -j2 -C src \
    && install -Dm755 src/.libs/libasound.so.2 /out/usr/lib/libasound.so.2 \
    && install -Dm644 COPYING /out/usr/share/licenses/alsa-lib/COPYING

FROM alpine:3.22@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f AS packages
RUN apk add --no-cache abuild fakeroot binutils
COPY --from=sqlite /out /inputs/sqlite-libs
COPY --from=alsa /out /inputs/alsa-lib
COPY docker/package.sh /tmp/package.sh
RUN --mount=type=tmpfs,target=/root/.abuild \
    --mount=type=bind,from=sqlite,target=/targets/sqlite-libs \
    --mount=type=bind,from=alsa,target=/targets/alsa-lib \
    sh /tmp/package.sh

FROM cgr.dev/chainguard/wolfi-base@sha256:0832f44406b8c9adac5783a829e2cae1daa7a7f32f56e61135f13151995385fc AS generator
RUN --mount=type=bind,from=packages,source=/signed,target=/signed \
    --mount=type=tmpfs,target=/tmp/keys \
    cp /etc/apk/keys/* /signed/*.pub /tmp/keys/ \
    && apk upgrade --no-cache && apk --keys-dir /tmp/keys add --no-cache /signed/native/x86_64/*.apk \
    libstdc++ ca-certificates font-noto-cjk font-liberation fontconfig libxml2-16 \
    libnss at-spi2-core libatk-1.0 libatk-bridge-2.0 libxcomposite libxdamage libxfixes \
    libxrandr mesa-gbm libxkbcommon libudev \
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
