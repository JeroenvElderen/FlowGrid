# FlowGrid — Traffic Sandbox

A real-world traffic experimentation game. The objective is to improve traffic flow, not manage a company, unlock research or earn money.

## Play
Run npm install and npm run dev. npm run build outputs dist. Open Map, navigate to a location and import the region. The map is the native OpenFreeMap / OpenStreetMap vector style; existing roads are not painted over. Vehicles, selectable junction nodes, optional traffic heat, closed segments and custom connectors are overlays.

Traffic starts immediately after import. Tap a junction to change each incoming approach (auto, give way, priority, stop, signals or simplified roundabout yield). Signal groups and green time are editable live. Tap a road to change its speed, direction, lane count or closure; use Roads to draw connectors. Topology edits restart live traffic. Native road geometry is not physically rebuilt or removed by edits. Save/load stores the network and its rules locally.

## Compare improvements
The imported or loaded region becomes the baseline. Modify the network, open Compare, choose 5, 10 or 15 simulation minutes, and run. A separate worker runs both versions from empty conditions with identical fixed-seed origin/destination requests, vehicle types and demand. Compare completed trips, completion rate, rejected trips, unfinished trips, average completed journey time, average speed and total stopped time. A lower delay alone is not evidence of improvement if throughput drops. Set current as baseline to test another idea, or restore the baseline. Expanding a region sets a new baseline; comparison baselines/results are session-only. Changing roads, controls or demand invalidates old results.

## Limitations
This is a simplified traffic game, not calibrated professional traffic engineering software. Demand is synthetic and public map data may be incomplete. Existing road widths, intersection conflicts, lane changing and priority rules are approximate. Roundabout yield is a rule, not automatic physical conversion to a roundabout. Real turn restrictions, pedestrian simulation and fully editable native vector roads are not implemented. The engine supports up to 1,000 active vehicles and 30,000 imported road segments. Rejected trips include disconnected, too-short or blocked requests and capacity limits; they are not retried. Trip time averages exclude incomplete trips. Compare uses a fixed duration including warm-up and does not simulate real traffic counts.

Map data © OpenStreetMap contributors (ODbL), vector tiles by OpenFreeMap. Road import uses the public Overpass API and is subject to availability and limits. No paid backend required.
