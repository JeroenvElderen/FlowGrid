# FlowGrid

A detailed top-down 2D traffic engineering and regional transport authority simulator.

## v0.4 — native vector map and junction control

Run npm install, npm run dev; npm run build outputs dist. MapLibre uses the OpenFreeMap Liberty vector style. Imported existing roads are invisible hit-test geometry; the native basemap is not repainted. Only connectors, closure annotations, selected segments, optional traffic heat, vehicles and junction nodes are overlaid. Labels can be toggled. Base vector roads cannot yet be physically removed or widened; edits affect simulation.

Import a region, then tap a junction node. Nodes represent shared graph intersections (three or more branches) and imported OSM traffic control nodes. Some real junctions are modelled by multiple nodes. Configure each incoming approach with automatic, yield, priority, stop, signal or roundabout-yield rules. Signal groups A/B share configurable green duration and four seconds all-red. Rules affect running traffic without resetting agents and are included in region saves. Default controls use imported OSM node tags and approximate road hierarchy; imported signs may apply to multiple approaches. Stop, priority and roundabout behaviour are simplified; complete conflict geometry, true turn restrictions, lane connectors, pedestrian controls, and coordinated adaptive signals are future work. Existing saves load without reimport, but fresh imports add tagged controls.

Map data © OpenStreetMap contributors (ODbL); vector tiles from OpenFreeMap. Public Overpass import is subject to limits. Traffic is synthetic, not live. Region expansion and saved edits are retained; network topology edits still restart traffic. No paid backend required.

## Agreed design direction
- Freeform roads, optional snapping, lane connections, grade separation and junction templates.
- Handcrafted scenarios, procedural regions, real-world imports and custom maps.
- Independently developing settlements and configurable starting conditions.
- Government funding, contracts, maintenance, branching research and regional expansion.
- Planning, surveys, land acquisition, contractors, construction logistics and inspections.
- Road, rail, public transport, aviation, maritime, walking and cycling.
- Adaptive microscopic, mesoscopic and macroscopic simulation with conserved demand.
- Research-gated management automation with manual overrides.
- Paused, aggregated offline and optional future server persistence.

## Next milestones
1. Real-world road topology and map editing (initial prototype in v0.2).
2. Lane-level graph, routing restrictions, intersection and signal simulation.
3. Freeform curved road construction, terrain, grade separation and editable map layers.
4. Living region, economy, projects, research and automation.
5. Multimodal transport, procedural worlds and large-region prepared data.

Country-scale simulation remains a long-term goal. No paid backend required for the current prototype.
