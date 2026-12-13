# Verification and remaining device checks

The included JAR was compiled with Java 17 class-file targeting and run on Java 21. The following automated checks passed during development. Re-run them from the extracted folder using Node.js, Python 3 and Java; no test packages need installation.

## Routing and data

- The bundled map is an actual OpenStreetMap extract, not a generated street grid: 10,008 nodes, 2,319 ways, 44 relations.
- Real map graph construction for walking, driving and cycling.
- The actual routing-worker handler computes the real example route and mode-specific ETAs without network calls; values are recorded in real-route-check.json.
- A* shortest distance compared with an independent Dijkstra reference.
- Mode-specific access, private access exclusion, walking/motorway and car/stairs exclusions.
- One-way driving restrictions and ordinary walking exceptions.
- Node-via no/only turn restrictions, including ordered stops.
- Interior road-segment endpoint splitting and snap-distance limits.
- GeoJSON road imports and malformed map rejection.
- A real Malleshwaram route from 13.0000,77.5720 to 13.0025,77.5745: approximately 586.5 m walking; approximately 587.2 m driving/cycling on the included snapshot.

## Measurement and journey logic

- Arrival does not occur from DR, duplicate timestamps, poor accuracy or the final destination before required intermediate stops.
- Two fresh, sufficiently accurate GPS measurement fixtures confirm each target in order and then produce Reached destination.
- Walking DR requires both a recent GPS anchor and an absolute compass measurement; a real step event is needed to propagate it.
- Stale GPS input is rejected and the walking anchor expires.
- Driving velocity-based gap estimates stop after eight seconds.

## Application state

DOM-stub integration checks exercise actual application handlers with the real bundled road map and explicit test-only measurement fixtures:

- Loading the map does not request GPS permission.
- Planning a road route and pressing Start do not generate marker movement.
- Extra-stop insertion produces a three-point itinerary.
- The arrival dialog and five-star local rating save work through the application state flow.
- Phone pairing UI produces a local pairing address.

These checks do not validate rendered pixels, browser permissions, service-worker lifecycle or actual hardware.

## Java integration

- JAR startup and delivery of complete local application files and map payload.
- Phone session creation, token authentication, real-format location relay, revocation and rejection of stale/invalid inputs.
- Regional-download bounds validation without sending test traffic to the public map API.
- Static path traversal rejection and missing-file responses.

## Not verified in this environment

The cloud browser could not connect to the sandbox-local preview server, and its URL policy prevented reading the browser's internal error page. No visual browser pass is claimed. There was no physical Android device, GPS receiver, motion sensor or USB cable to field-test. Real phone permissions, GPS in airplane mode, orientation calibration, screen-lock/background behavior, home-screen installation, offline cache retention and the full USB phone relay must be checked on the user's device.

The shortest-path engine is real and tested on actual map data. That does not establish certified positioning accuracy, exhaustive country-specific road-law interpretation or complete worldwide map coverage. The documented sensor and import limits remain part of this prototype.

## Final archive

The original Version 3 ZIP was extracted into a fresh directory. Core, actual routing-worker, UI-state and Java API checks all passed from that extracted copy. JavaScript syntax, HTML IDs/script references, offline-cache asset paths and ZIP CRC integrity were also checked.

## Version 3.1 campus-fix checks

Additional tests cover the real RNSIT screenshot coordinates, parking in both directions, the road exit, ECE-to-Library, extra stops, connected-network snapping, scoped private access, source immutability and permission-aware worker caching. The DOM-stub UI suite runs against both the street and campus maps. These are not physical campus or GPS measurements. The new Java server and all assets are checked at an isolated local test port.

The local Chromium launcher was also unavailable (its installed wrapper pointed to a missing browser executable). No new rendered-browser, service-worker lifecycle or physical-device pass is claimed for the campus fix. JavaScript/HTML asset consistency, algorithm behavior, application-handler flow and Java HTTP delivery are covered by automated tests.
