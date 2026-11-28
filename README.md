# FlowGrid

A detailed top-down 2D traffic engineering and regional transport authority simulator.

## v0.3.1 — lane and graphics prototype

Hotfix: correct lane-marking opacity syntax and apply traffic heat visibility to the intended layer.

Node.js 22+ recommended. Run npm install, then npm run dev. Production: npm run build (dist).
Open World, navigate and import a region. Select a 1.8 or 3.6 km approximate square; Expand here merges imported nodes, roads and land polygons with existing edits (30,000 road segment cap). Public Overpass may reject large or frequent imports. Switch Map view / Game view for reference or custom layers. Game view renders imported closed-way buildings, green areas and inland water; coastlines, relation polygons, terrain and unimported geography are not yet represented. Save/load persists the graph, not traffic agents.

Traffic runs on a directional lane graph with lane occupancy, basic following, adjacent lane changes, simplified junction admission, synthetic trips and up to 1,000 vehicles. Real turn restrictions, signal phases, priority rules, full conflict geometry and roundabout-specific behaviour are not implemented. Road widths and lane positions are approximate; shared-node intersections are connected, but new crossings are not automatically split. Straight and quadratic curved connectors snap to existing road nodes. Road and lane edits restart traffic. Heat overlay is based on current vehicle speed, not measured density or real-world traffic. Old v0.2 saved regions can load but need reimport/expansion to acquire land layers. All edits remain local.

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
