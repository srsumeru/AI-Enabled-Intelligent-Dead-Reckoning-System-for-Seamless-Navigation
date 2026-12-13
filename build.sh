#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
javac -encoding UTF-8 --release 17 -d build src/main/java/Nav3Server.java
jar --create --file IntelliNav_V3.jar --main-class Nav3Server -C build .
