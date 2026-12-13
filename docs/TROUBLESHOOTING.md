# Troubleshooting

| Symptom | Check and resolution |
| --- | --- |
| Java not found | Install Java 17+; reopen the terminal; run `java -version`. A full JDK supplies `javac` for rebuilding. |
| Port 8084 is occupied | Stop the previous IntelliNav terminal with Ctrl+C, or launch `run.bat 8085` / `sh run.sh 8085` and open that port. USB helpers default to 8084 and need matching forwarding if changed. |
| Page opens but APIs fail | Run the Java launcher from the project root. Do not open HTML directly or use a static server for Java APIs. |
| No sensor readings | Use HTTPS/localhost, allow location and motion separately, check browser support and keep the page visible. Tailscale cannot grant permissions. |
| Motion denied in Brave | Check Settings > Site settings > Motion sensors and the site's location permission. Reload and tap the app's motion button. |
| No GPS indoors/offline | Move to a location with suitable reception if safe. Internet loss does not necessarily stop GNSS, but a browser fix is not guaranteed. |
| Route not found | Check that both pins are inside a connected routable region, mode access rules and genuine campus permission. No off-road line is invented. |
| Destination marker is off the road | Read the displayed snap gap. The road route ends at the hollow Road destination marker; an unmapped approach is not routed. |
| Old interface appears | Stop old servers, verify this folder's port and reload. A cached service worker may serve an older shell. Clearing site data also deletes local maps and ratings, so export maps first. |
| ADB unauthorized | Unlock your own Android phone and authorize only the trusted laptop. Check `adb devices`; use a data-capable cable and matching port forwarding. |
| Tailscale command not recognised | Use the full quoted path with PowerShell's leading `&`; see HOSTING.md. |
| Pairing expired | Create a new session; the old token expires after 30 minutes. Never post token-bearing URLs publicly. |

To report a problem, include the version, OS/browser, mode, expected result and a redacted error. Do not include passwords, private pairing tokens or personal GPS traces.
