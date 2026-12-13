# IntelliNav V3.1 user manual

## Install and start

Download the full repository ZIP from the README, extract it, install Java 17+ and run `run.bat` or `sh run.sh`. Open http://localhost:8084. No account or database login is needed. The included JAR must remain alongside `web`. Read the README for VS Code and Eclipse steps.

## Plan an RNSIT trip

1. RNSIT loads by default. Focus From and click a mapped point, type latitude, longitude or choose a local name suggestion.
2. Set Destination in the same way. Select Walk, Drive or Cycle.
3. Enable campus access only if you have permission to use the campus private roads. Existing mode, barrier and one-way restrictions remain active.
4. Use To mapped parking / To road exit or a listed campus destination when useful.
5. Add optional intermediate stops, up to eight. They remain in your chosen order. Swap reverses the itinerary.
6. Click Find shortest route. Compare mapped distance and estimated time. Read pin-to-road gaps and the road endpoint; the app does not invent missing paths.

The objective is shortest mapped distance with the implemented access rules. It is not fastest travel time, public transport routing or indoor floor navigation. ETAs do not include traffic or time spent at stops.

## Navigate on the phone

Open the main app through valid HTTPS or Android localhost over USB. Select This device's GPS/location. Click Start navigation and grant location. Enable motion separately if desired. Hold the phone flat, top edge facing the direction of travel, and keep the page visible.

Fresh measured location updates the marker. Walking DR propagates measured steps using a fresh absolute compass heading and a recent GPS anchor. GPS/heading gaps and vehicle estimates are bounded; absent inputs pause tracking. Planned road lines never generate fake movement. See HARDWARE.md and PHONE_SETUP.md.

Each stop needs GPS-confirmed arrival in order. Final arrival offers a 1–5 star rating saved locally. Weak fixes or DR alone cannot confirm arrival. Stop navigation when finished.

## Show phone position on a laptop

Use the Android USB setup guide. Keep the local host and forwarding running. On the laptop select the paired-phone source, create a temporary session and open its complete phone URL on your phone. Tap Start sharing real location there. Allow location and optionally motion. The relay transmits positions, not a complete remote sensor dashboard. Revoke the session with Disconnect and stop sharing on the phone when done.

## Maps and offline use

RNSIT and the earlier Malleshwaram extract are included in the preserved V3 archive. Select saved maps or import a supported OSM XML, navigation bundle or road GeoJSON. Photos, PDFs and disconnected line drawings are not routable road networks. See MAP_FORMATS.md for limits and junction rules.

The explicit small-region download needs internet and the Java backend. Once the shell and region are saved, routing and map rendering operate locally without an online routing API. Wait for Offline shell saved, keep a map export backup and test airplane mode before the demonstration. Device-location availability is separate from map availability. A phone relay still requires its connection and host.

## Share or stop hosting

See HOSTING.md. Serve is private to your permitted tailnet; Funnel publishes a public HTTPS address. Hosting does not grant sensor permissions. To stop public access, turn Funnel off; stop the local Java server separately with Ctrl+C.

## Privacy and version scope

Ratings and imported maps stay in the browser. Optional pairing holds a latest position temporarily on the host behind a private expiring token. Do not share pairing links publicly. There is no V3 group room, route history export, independent-reference accuracy dashboard, voice guide or trained machine-learning model. Those must not be presented as features of this repository. Automated tests do not establish physical accuracy or zero bugs.
