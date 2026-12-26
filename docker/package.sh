#!/bin/sh
set -eu
export PACKAGER="Container Build <build@localhost>"

# 私鑰僅存在本次建置的 tmpfs，簽章不加入正式容器的長期信任清單。
abuild-keygen -a -n
ln -s /usr/bin/strip /usr/bin/x86_64-wolfi-linux-gnu-strip
mkdir -p /signed
cp /root/.abuild/*.pub /signed/

# 依各自的 Wolfi 建置環境解析 ELF 相依套件，保留 APK 的版本及來源資訊。
package_lib() {
    mkdir -p "/work/native/$1"
    cd "/work/native/$1"
    cat > APKBUILD <<END
pkgname=$1
pkgver=$2
pkgrel=0
pkgdesc="$3"
url="$4"
license="$5"
arch=x86_64
package() {
    mkdir -p "\$pkgdir"
    cp -a /inputs/$1/. "\$pkgdir/"
}
END
    CBUILDROOT="/targets/$1" CHOST=x86_64-wolfi-linux-gnu abuild -F -P /signed rootpkg
}

package_lib sqlite-libs 3.55.1_git20261224 "SQLite maintenance branch without FTS5" https://sqlite.org blessing
package_lib alsa-lib 1.2.17_pre1_git20261221 "ALSA without topology or multi PCM" https://alsa-project.org LGPL-2.1-or-later
