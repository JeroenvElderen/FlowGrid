# FlowGrid

A detailed top-down 2D traffic engineering and regional transport authority simulator.

## v0.2.1 — real-world prototype

Deployment refresh: version bump only; simulation functionality is unchanged.
Node.js 22+ recommended. Run npm install, then npm run dev. Production: npm run build (dist).
Open the map, navigate to an area, and press Import map centre. Bray, Ireland is the default camera position. A small region is imported from the public Overpass API on demand. Select a road segment to change its speed, directionality or closure; Draw connector connects two existing nearby graph nodes. Save region stores the graph and modifications in IndexedDB, not the traffic state. Network edits reset traffic. All modifications are local to the game; no writes are sent to OSM.

MapLibre renders the map, graph and vehicle dots; original PixiJS demonstration code remains in src but is not used by the current entry point. The worker computes shortest travel-time routes, simplified car following and synthetic trips. Lane counts are imported metadata, not yet individual lanes. Turn restrictions, signal control, grade-aware new construction, collision modelling and precise lane geometry are not implemented. The basemap is a reference raster, so original roads remain visible beneath the overlay even when closed. No live traffic or nationwide downloads.

Map data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright (ODbL). Public map tiles and Overpass are development dependencies with usage limits, not guaranteed services. Do not bulk download or prefetch tiles. Production and large regional maps need a suitable tile provider and prepared OSM extracts.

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
