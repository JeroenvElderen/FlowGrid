# FlowGrid — fictional traffic sandbox

A compact, fictional traffic management game inspired by intersection puzzles. No geographic imports or map server. Three original layouts: crossroads, commuter corridor and downtown grid. Tap a junction or incoming approach to add signs and traffic lights. Change phases manually or automatically; customize each lane's access, turning permissions and signal phases. Compare a five-minute fixed-demand experiment against the original layout or a new baseline. Traffic controls update live; lane changes restart the simulation. All roads start uncontrolled.

Vehicle art from the existing TravelEmpire assets. Synthetic traffic, simplified collision/priority and lane model; not calibrated engineering software. The old real-world implementation remains in Git history and supporting source files; the new app does not import or use MapLibre. Layout changes are session-only. No external map API or paid backend required.

Run npm install, npm run dev. npm run build builds dist.
