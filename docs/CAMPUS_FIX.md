# Campus routing correction

The failure had two causes. RNSIT's internal service roads are tagged private and were excluded by default. The destination was also nearest to an isolated stair segment with no graph connection to the main walking network. Real road data can render on a map even when its routing graph is restricted or disconnected.

## How this build works

1. It reads the existing closed college/university boundary from the loaded map. It does not hard-code invented internal roads.
2. The user can explicitly opt into private roads within that selected campus when permitted to use them. Both edge endpoints must lie inside the campus or within 40 m of its boundary, and the way must contain a campus node. This narrow margin includes the mapped north-gate approach joining the public road. Private roads elsewhere remain excluded.
3. Mode-specific no-entry rules, explicit access=no, barriers, one-way edges and supported turn restrictions still apply. Cars do not gain permission to use stairs or footpaths.
4. For each selected point, snapping considers nearby supported segments grouped by connected road network. The closest shared component is tried first; directed A* still checks whether the trip is possible, in stop order. Weak component membership alone is not treated as proof that a one-way trip exists.
5. Parking targets come from the actual mapped parking polygons. Gate targets come from mapped gate nodes. Road exits are mapped junctions connecting the campus approach and a public road. Building doors are not relabelled as campus exits.
6. The displayed route contains only mapped graph edges. The original pins, reported snap gaps and hollow Road destination marker make unmapped final approaches visible. A missing stair connection is not fabricated.

## RNSIT regression checks

- The exact screenshot coordinates route in walking, driving and cycling modes with campus access enabled.
- Both parking polygons route from the public approach and back to the public-road exit in all three modes.
- ECE Department to Library routes through the connected campus network.
- Extra stops remain ordered.
- Isolated stairs do not trap endpoint matching.
- Input road geometry and access tags are unchanged after graph construction and routing.
- A separate fixture checks scope, private roads outside campus, one-way driving edges, motorcar=no, stairs and bollards.
- The actual Web Worker switches permission and mode without reusing an inappropriate graph from its cache.
- Application handlers exercise the campus checkbox, parking button, exit button, walking route, extra stop, GPS-confirmed arrival and five-star save.

Run `node tests/campus.test.cjs` for core and worker checks. On Windows, `test.bat` also runs application-handler checks with both maps. On macOS/Linux, `sh test.sh` does the same. These require Node.js and Python 3, while running the application only needs Java.

## Practical boundaries

This is outdoor road/path routing, not verified indoor floor navigation. No camera or satellite-image road detection has been added: a photo alone does not establish walkability, a junction or vehicle access. Missing paths must be supplied in a surveyed, connected road map. The engine cannot know live gate closures, parking availability or current access conditions offline. Browser GPS and motion sensor behavior require field checks on the actual phone.
