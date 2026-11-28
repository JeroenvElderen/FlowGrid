# FlowGrid

A detailed top-down 2D traffic engineering and regional transport authority simulator.

## Run locally
Node.js 22+ recommended.
```sh
npm install
npm run dev
```
Production: `npm run build` (output: `dist`). No backend required for the prototype.

## Design direction
- Freeform roads, optional snapping, lane connections, grade separation and junction templates.
- Handcrafted scenarios, procedural regions, real-world imports and custom maps.
- Independently developing settlements and configurable starting conditions.
- Government funding, contracts, maintenance, branching research and regional expansion.
- Planning, surveys, land acquisition, contractor selection, construction logistics and inspections.
- Road, rail, public transport, aviation, maritime, walking and cycling.
- Adaptive microscopic, mesoscopic and macroscopic simulation with conserved demand.
- Research-gated management automation with manual overrides.
- Paused, aggregated offline and optional future server persistence.

## Milestones
1. Core engine: camera, clock, worker simulation, local saves and demonstration roads.
2. Road editor and topology: freeform curves, intersections, lane graph and routing.
3. Traffic intelligence: car following, signals, yielding, merges and congestion.
4. Living region, economy, projects, research and automation.
5. Multimodal transport and real-world imports.

The initial prototype is a limited road simulation, not a completed engineering simulator. Country-scale performance, offline progression and all non-road transport are future milestones.
