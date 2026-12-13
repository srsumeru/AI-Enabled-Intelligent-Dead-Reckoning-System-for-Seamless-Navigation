# IntelliNav — Version 3.1 Campus Routing Fix

Real offline shortest-distance routing on OpenStreetMap or user-uploaded road networks, with live device-location input, measured walking dead reckoning, optional Android-to-laptop sensor sharing, extra stops and a local five-star rating.

There is no generated journey, animated route playback, synthetic GPS feed or timer that advances a marker along the selected route. The route planner operates without location permission. Navigation starts only when the user requests real device measurements.

## Start

1. Extract the ZIP fully.
2. Use Java 17 or later; Java 21 was used for verification.
3. Windows: double-click `run.bat`. macOS/Linux: `sh run.sh`.
4. Open **http://localhost:8084**. Keep the terminal open; Ctrl+C stops it.

This campus-fix build uses a separate port from the earlier V3 and V2 builds. A ready-to-run `IntelliNav_V3.jar` and all Java/HTML/CSS/JavaScript source are included. No Maven, npm install, database, API key or internet routing service is required.

To use another port: `run.bat 8084` or `sh run.sh 8084`. Open that port in the browser. Rebuilding source needs a full JDK: `build.bat` / `sh build.sh`. The launchers use the included JAR first.

## RNSIT campus: start here

The RNSIT map opens automatically. Set From, choose Walk or Drive, and select a destination. Enable **Campus access** only when you have permission to use the selected campus's private roads. This is a routing preference; it does not grant entry. The original access tags remain in the map.

**To mapped parking** selects the nearest mapped parking area to your From point. **To road exit** selects the mapped public-road junction. The destination list also exposes both parking polygons, the gate and the exit. For a return trip, set From to the parking location and choose the exit. Named campus buildings are available through the normal destination search.

For the screenshot coordinates, From **12.902723,77.519221** to Destination **12.902115,77.518577**, walking finds approximately **116 m** of mapped road/path and driving approximately **103 m**, with final pin-to-road gaps of **27 m** and **38 m** respectively. The gap is not a route. A hollow Road destination marker identifies the end of the computed road path. Both parking locations route from the north approach and back to the public-road exit.

This build uses port **8084** to avoid reusing the old build's service-worker cache on 8083. Extract to a new folder and run its own launcher. Your older folder remains separate.

See `docs/CAMPUS_FIX.md` for the correction, scope and test cases. The previous Malleshwaram extract is also retained in `web/maps` for import and regression tests.

## Start, destination and extra stops

- Focus From or Destination, then click the offline map. You can also enter latitude, longitude or choose a local map-name suggestion.
- Use Add a stop for up to eight intermediate stops. Their order is preserved. Swap reverses the full itinerary.
- Find shortest route computes routes for Walking, Driving and Cycling and displays estimated travel times. The objective is **shortest distance**, not fastest travel time or automatic stop-order optimization.
- Points snap to the nearest supported segment within a shared connected network, within 180 m of every stop. Components are tried by total pin-to-road distance; A* then minimizes road distance between those matched points. This is not a promise of the shortest route between arbitrary off-network coordinates. The app reports snap distances and does not invent connecting paths across unmapped terrain. The calculated road path ends at the snapped road position; GPS arrival checks use the originally selected stop/destination coordinate.
- Locations outside the loaded routable network give an error. No straight-line fallback is substituted.
- ETAs are estimates based on map maxspeed tags and default road-class speeds, 1.35 m/s walking (0.8 m/s on stairs), and 4.2 m/s cycling. They do not include traffic, weather, time spent at stops or transit schedules. Public transport routing is not included.

## What global offline coverage means

The engine accepts WGS84 regional road data from anywhere in the world. This ZIP includes a real RNSIT region and an older Malleshwaram extract so it can be used immediately. It does **not** include the entire planet, all cities or live global search.

Upload a regional map, or download a small new area once while online. Map geometry, graph construction, shortest-path search, map rendering and local name search then work without internet. A single active map is used at a time; a prepared extract may include several adjacent areas. Routes cannot cross missing data or disconnected roads.

For this browser prototype, individual imports are limited to 32 MiB, 300,000 nodes and 100,000 ways. Large country/planet files must be split into smaller regional extracts. This is not a country-scale navigation engine or a full Google Maps replacement.

## Upload your own map

Supported formats:

| Format | Required content |
|---|---|
| OSM XML `.osm` | Nodes, highway-tagged ways and optional restriction relations |
| IntelliNav `.navmap.json` | Documented V3 graph bundle; exported by this application |
| Road GeoJSON `.geojson` / `.json` | FeatureCollection of LineString/MultiLineString roads with a `highway` property and relevant access/oneway tags |

GeoJSON must have shared vertices at road junctions. Crossings are not automatically assumed to be junctions; this prevents bridges and tunnels from being incorrectly connected. A photograph, PDF, satellite image, tile archive, ordinary polygon map or raw PBF file cannot supply an immediately routable graph in this implementation. See `docs/MAP_FORMATS.md`.

Download another small region accepts **west,south,east,north**. Set area around my current GPS fix can fill the bounds from a fresh measured position; it does not download until you click Download & save. It calls the OpenStreetMap map API only when clicked. Maximum span is 0.03 degrees on each side, maximum area is 0.0005 square degrees, and downloads are capped at 16 MB and spaced at least 10 seconds apart. Completed requests are cached by bounding box. For larger areas, obtain an appropriate prepared regional extract and upload it.

## Real navigation and dead reckoning

Start navigation requests browser geolocation. Permission, a working device location provider and a secure browser context (localhost or HTTPS) are required. Most laptops have no GPS or phone motion sensors. Android setup is in `docs/PHONE_SETUP.md`.

- **GPS:** Fresh measured latitude, longitude and accuracy update the marker. Weak or implausible fixes are flagged, and poor accuracy cannot confirm arrival.
- **Walking DR:** Real accelerometer peaks detect steps. A fresh absolute compass direction and the last usable GPS anchor propagate each measured step. Default stride is 0.72 m; short GPS/step calibration windows adapt it when sufficient real measurements exist. Compass mounting matters. Walking propagation stops after 60 seconds without a usable anchor; absent compass data causes it to pause rather than invent a direction.
- **Driving/cycling GPS gaps:** A short last-measured-velocity estimate is explicitly marked DR and stops after eight seconds without a new fix. There is no wheel odometry or robust vehicle inertial integration. Continuous driving navigation through long GPS outages is **not implemented**.
- **Arrival:** Each stop must be confirmed in order by two fresh GPS fixes at least one second apart, with reported accuracy no worse than 20 m, near the selected point. DR alone cannot confirm arrival. On final arrival the app says Reached destination and offers 1–5 stars.
- **Rating:** The selected rating, mode, map name, planned distance and elapsed time are stored in this browser's IndexedDB. There is no external analytics or rating service.

Reported accuracy is an estimate, not a validated confidence guarantee. Browsers can suspend sensors in the background. Keep the page visible. Device compatibility and real-world GPS/IMU accuracy still require field testing; automated tests do not replace that.

## Android phone and laptop

The same responsive page runs in the phone browser. Initial Android access can use USB reverse port forwarding, which exposes the laptop's local server as the phone's localhost. Once the application shell and regional maps are saved, the phone can use the offline page without internet; storage retention and browser behavior must be checked on the device.

For a laptop display, create a pairing session and open its address on the USB-connected Android phone. The separate phone page requests location only after Start sharing. It sends measured GPS or marked DR estimates to the paired local server. Tokens expire after 30 minutes and can be revoked. There is no LAN/public server binding, automatic sensor permission grant, certificate-warning bypass or background internet location upload.

An optional Python 3 static phone host is included for users who already have Python available on Android. Java-specific download/pairing APIs are unavailable in that static-host option; bundled and uploaded maps still route locally.

## Offline storage

A service worker saves the application shell and bundled map. Imported maps and ratings use IndexedDB. Confirm the Offline shell saved badge, keep a backup exported map file and test airplane mode before relying on a region. Browser storage can be evicted or cleared. The Java server can always serve the included files without internet. A phone-to-laptop relay still requires its USB connection and running Java server even though no internet is needed.

## Routing behavior and boundaries

A* searches directed, distance-weighted road edges. Ordered-stop stage and incoming-road state are part of the search, so supported node-via turn restrictions remain enforced across stops. Endpoints split road segments without creating arbitrary off-road edges. The tests compare A* with an independently implemented Dijkstra reference.

Implemented rules include mode-specific access, private access exclusion unless explicitly enabled for a selected campus, no access exclusions, ordinary and reverse one-way roads, walking one-way exceptions, bicycle one-way overrides, roundabouts, supported node barriers and node-via no/only turn restrictions. Conditional access and conditional one-way roads are excluded conservatively; complex via-way restrictions block their via ways rather than being silently ignored. This can omit otherwise valid routes. Country-specific traffic law, dynamic restrictions, lane guidance, parking rules, ferry schedules and real-time closures are not modeled. Map completeness and current physical conditions remain relevant.

## Tests

Development checks require Node.js 18+ and Python 3 but no installed Node packages:

```text
node tests/core.test.cjs
node tests/worker.test.cjs
node tests/campus.test.cjs
node tests/ui-state.test.cjs
python tests/server_test.py
```

The UI checks use a DOM stub with explicit measurement fixtures. These fixtures are confined to the tests; they are not a user navigation mode. `docs/VALIDATION.md` records what was verified and what was not.

## Files

```text
IntelliNav_V3.jar                Local Java server
src/main/java/Nav3Server.java    Java server source, download and pairing endpoints
web/core.js                     Map validation, graph rules, A* and geometry
web/importers.js                OSM/GeoJSON import
web/tracker.js                  Actual measurement handling, DR and arrival logic
web/routing-worker.js           Offline route searches away from the UI thread
web/map-view.js                 Offline vector map rendering, pan, zoom and point selection
web/app.js                      Route UI, navigation controls, map manager and ratings
web/phone.html / phone.js        Phone-to-laptop sensor sharing
web/storage.js / sw.js           IndexedDB and offline app assets
web/maps/                       Real OSM extract, graph bundle and attribution
scripts/convert_osm.py           OSM XML-to-bundle converter
scripts/phone_server.py          Optional static phone host
docs/                           Setup, schema, architecture and validation
tests/                          Reproducible checks
```

## Attribution

Application branding: **© Copyright by Nobugaki Labs Pvt Lt. (@srs1_forever)**.

Map data is separately **© OpenStreetMap contributors**, licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap copyright](https://www.openstreetmap.org/copyright) and `web/maps/NOTICE.txt`. Original OSM XML and converted bundles for both regions are included. They are not covered solely by the application branding notice.
