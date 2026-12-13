# Contributing

Clone this repository, create a branch and make a focused change. Use Java 17+, Node.js 18+ and Python 3 for development. No npm packages or Maven build are needed.

Rebuild Java with `build.bat` / `sh build.sh`, then run `test.bat` / `sh test.sh`. The server resolves `web` relative to the working directory, so launch from the repository root. If Java changes, update the bundled JAR in the same commit after compiling with `--release 17`. Keep the OSM source, attribution and derived maps together.

Describe the problem, resulting behaviour, tests and physical-device limits in the pull request. Do not claim improvements to sensor accuracy without independent measurements. Keep real GPS traces, pairing tokens, private addresses and credentials out of commits and issue reports. Synthetic measurement fixtures belong only in tests.
