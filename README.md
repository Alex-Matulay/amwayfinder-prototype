# amwayfinder-prototype

The AMWAYFINDER Week 9 prototype: plan a longer ride in one go. One page, `index.html`, no build step. Open it in a browser or serve the folder (GitHub Pages works).

## The flow

1. **Where**: search for a place, use your location or tap the map. Loop or one way, and your pace.
2. **Route**: three routes on real roads for cycling, each with distance, ride time, a surface bar with gravel and off-road stretches flagged, and turns across traffic.
3. **When**: the best start each day this week, from the live forecast and the wind along the route (headwind out, tailwind home).
4. **Coffee**: real cafés and bakeries near halfway, with your arrival time.
5. **Plan**: the route is re-made to pass the coffee stop. Download a GPX for Garmin, or send the plan to your group. The plan shows how long planning took, against the 5 minute aim.

## Where the data comes from

| Part | Service | If it doesn't answer |
|---|---|---|
| Place search | Nominatim (OpenStreetMap) | Tap the map instead |
| Routes | FOSSGIS OSRM bike profile, routing.openstreetmap.de | Sketched routes, labelled as not real roads |
| Road surface, cafés | Overpass API (OpenStreetMap), with two mirrors | Sample data, labelled on screen |
| Forecast | Open-Meteo | Sample forecast, labelled on screen |
| Map tiles | OpenStreetMap | Lists still work |

All are free and need no key. Keep testing light: these services ask for fair use.

## Built from customer feedback

Each part answers something a rider said (see the second brain's `customer-feedback.md`): surface for the flats, best time for conditions, cafés as the thing to ride to, a GPX so there is no checking maps mid-ride, and sharing because "value is in community".

## Left out

Sign-in, payment, saved plans, group voting and turn-by-turn directions.
