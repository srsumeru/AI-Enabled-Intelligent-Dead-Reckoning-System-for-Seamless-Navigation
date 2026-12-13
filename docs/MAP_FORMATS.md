# Offline map formats

All coordinates use WGS84 decimal degrees. Node IDs and way IDs must be unique. Consecutive shared road nodes define actual traversable connections. Missing nodes are never bridged by an invented edge.

## OSM XML

Upload a regional `.osm` file. Ways need `highway` tags; node/way tags control access. Node-via turn-restriction relations are retained. The included raw source demonstrates the supported format. To convert an XML region into the compact bundle:

```text
python scripts/convert_osm.py region.osm region.navmap.json --name "My region"
```

Raw `.osm.pbf` is not decoded by the browser. Convert/extract it externally into a suitably small OSM XML region first. Large country/planet datasets are not loaded into this browser prototype.

## Road GeoJSON

```json
{"type":"FeatureCollection","name":"My connected road graph","attribution":"Your map's attribution","features":[{"type":"Feature","properties":{"highway":"residential","name":"Road name","oneway":"no","maxspeed":"30"},"geometry":{"type":"LineString","coordinates":[[77.572,13.000],[77.573,13.000]]}}]}
```

Coordinates are longitude, latitude in GeoJSON, matching the standard. Multiple roads connect only when their coordinate vertices are identical. Preprocess at-grade junctions to shared vertices; do not join overpasses merely because lines cross on screen. Highway, name, access, foot, motor_vehicle, motorcar, bicycle, vehicle, oneway and maxspeed properties are understood. A generic map without mode/access information cannot establish correct road rules. Turn relations are not represented by ordinary GeoJSON LineStrings; use OSM or a V3 bundle when restrictions are needed.

## V3 bundle

```json
{"format":"intellinav-map-v3","name":"My region","attribution":"Source and licence","nodes":[{"id":"1","lat":13,"lon":77.572,"tags":{}},{"id":"2","lat":13,"lon":77.573,"tags":{}}],"ways":[{"id":"10","nodes":["1","2"],"tags":{"highway":"residential","name":"Road name"}}],"relations":[]}
```

OSM-style restriction relations use `tags.type=restriction`, a `restriction`/mode-specific restriction tag, and members with `type`, `ref` and `role` (`from`, `via`, `to`). See the included bundle for real relations.

The own-map upload accepts graph data, not pictures or PDFs. You must have permission to use any uploaded custom map. Export map bundle creates a portable backup that can be imported on another phone/laptop. Browser storage is separate per device and browser profile.
