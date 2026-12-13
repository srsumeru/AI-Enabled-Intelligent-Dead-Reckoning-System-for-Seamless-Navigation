# V3 architecture

1. Import real road data from the bundled extract, a file, or one explicit regional download.
2. Validate coordinates and IDs; preserve topology, access tags and restriction relations.
3. Construct a directed graph for each travel mode in a web worker. Weight edges by geodesic distance. Speed is used only for ETA.
4. Project requested endpoints onto actual compatible road segments and split those edges. Do not connect across missing geography.
5. Run A* with an admissible straight-distance lower bound. Search state includes incoming road/node and ordered-stop stage. This preserves supported turn restrictions at intermediate stops and finds the shortest graph path through the requested stop order.
6. Render map geometry and route locally on Canvas; no remote tiles or routing API are called.
7. Request real browser geolocation only on an explicit user action. Process eligible step/compass measurements for walking DR. Optional short velocity extrapolation is capped at eight seconds for vehicles.
8. Confirm stops and destination using sufficiently accurate fresh GPS readings. Save the user's 1–5-star rating to IndexedDB.

Java hosts the files, optionally fetches small OSM regions and relays private phone measurements through expiring local sessions. The offline engine and renderer run in JavaScript so the cached phone page can route without a running remote backend. Service workers cache application assets; IndexedDB stores imported maps and ratings. Tests use explicit measurement fixtures only inside the test directory.

No route playback endpoint or synthetic sensor source is shipped as an application feature. The browser may still have no usable GPS/IMU hardware; the app exposes that state and waits.
