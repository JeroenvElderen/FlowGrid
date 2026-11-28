# FlowGrid — Traffic Sandbox

A real-world traffic experimentation game. The objective is to improve traffic flow, not manage a company, unlock research or earn money.

## Play
Run npm install and npm run dev. npm run build outputs dist. Open Map, navigate to a location and import the region. The map is the native OpenFreeMap / OpenStreetMap vector style; existing roads are not painted over. Vehicles, selectable junction nodes, optional traffic heat, closed segments and custom connectors are overlays.

Traffic starts immediately after import. All junction approaches start uncontrolled, including imported OSM signal/stop/yield tags; those tags only identify selectable locations. Tap a junction to add a control (give way, priority, stop, signals or simplified roundabout yield), select None to remove an individual control, or Remove all controls to clear the junction. Explicit rules previously saved by the player remain intact. Uncontrolled approaches use equal priority and simplified junction clearance. Signal groups and green time are editable live. Tap a road to change its speed, direction, lane count or closure; use Roads to draw connectors. Topology edits restart live traffic. Native road geometry is not physically rebuilt or removed by edits. Save/load stores the network and its rules locally.

## Real-world-inspired traffic demand (v0.7)
Fresh imports include OSM residential, commercial, industrial, school, retail and office features, snapped to nearby drivable graph nodes. Weighted home-to-work/school trips dominate morning peaks; reverse commutes dominate evening peaks; shopping and freight trips vary through the day. Missing destination categories use road-class proxies or general road nodes. Boundary main-road nodes approximate external gateways. Select a start time in Traffic; demand then follows a continuous daily curve. These are synthetic estimates, not measured population, live traffic or a calibrated origin-destination matrix.

Blocked entries are retained in a bounded pending queue (2,000 requests, 1,000 on-road vehicles); queued waiting contributes to stopped time and journey duration. Rejected trips are counted separately (unroutable, too short or pending limit reached). Turning speed reductions depend on route geometry. Existing saves lack destination features until reimported or expanded; they use proxy demand.

## Compare improvements
The imported or loaded region becomes the baseline. Modify the network, open Compare, choose 5, 10 or 15 simulation minutes, and run. A separate worker runs both versions from empty conditions with identical fixed-seed origin/destination requests, vehicle types, start time and demand profile. Compare completed trips, completion rate, rejected trips, unfinished trips, average completed journey time, average speed and total stopped time. A lower delay alone is not evidence of improvement if throughput drops. Set current as baseline to test another idea, or restore the baseline. Expanding a region sets a new baseline; comparison baselines/results are session-only. Changing roads, controls or demand invalidates old results.

## Vehicle art
Five original TravelEmpire Audi A5 Avant transparent PNGs and the existing delivery truck SVG are bundled locally, with its generic car SVG as fallback. The truck is rotated north in the sprite loader. Assets copied from TravelEmpire commit 25d3ae453aaa15e3b1a72ce1afb34eceb1c50dae.

## Limitations
This is a simplified traffic game, not calibrated professional traffic engineering software. Demand is synthetic and public map data may be incomplete. Existing road widths, intersection conflicts, lane changing and priority rules are approximate. Roundabout yield is a rule, not automatic physical conversion to a roundabout. Real turn restrictions, pedestrian simulation and fully editable native vector roads are not implemented. The engine supports up to 1,000 active vehicles and 30,000 imported road segments. Rejected trips include disconnected or too-short requests and pending-queue limits; blocked entry requests are retried. Trip time averages exclude incomplete trips. Compare uses a fixed duration including warm-up and does not simulate real traffic counts.

Map data © OpenStreetMap contributors (ODbL), vector tiles by OpenFreeMap. Road import uses the public Overpass API and is subject to availability and limits. No paid backend required.
