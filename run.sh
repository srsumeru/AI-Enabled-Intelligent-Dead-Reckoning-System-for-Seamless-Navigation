#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
if [ -f IntelliNav_V3.jar ]; then
 exec java --add-modules jdk.httpserver -jar IntelliNav_V3.jar "$@"
fi
exec java --add-modules jdk.httpserver src/main/java/Nav3Server.java "$@"
