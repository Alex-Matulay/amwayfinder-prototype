# amwayfinder-prototype

The AMWAYFINDER Week 9 prototype: plan a longer ride in one go. One page, `index.html`, no build step. Open it in a browser or serve the folder (GitHub Pages works).

## The flow

1. **Where**: search for a place, use your location or tap the map. Loop or one way, and your pace.
2. **Route**: three routes on real roads for cycling, each with distance, ride time, a surface bar with gravel and off-road stretches flagged, and turns across traffic.
3. **When**: the rider says roughly when they want to go (a day, defaulting to Saturday, and early, morning, afternoon or any time). They get the best starts around then first, then other days only where the weather is clearly better. Each start shows rain, temperature and the wind: speed, gusts, direction and whether it's a headwind out or a tailwind home on this route.
4. **Coffee**: cafés and bakeries near halfway, cyclist-friendly ones first (cycle cafés, bike parking within 60 m, outside seating, right on the route). Each has a Google Maps link, and Google ratings and recent reviews when a key is set.
5. **Plan**: the route is re-made to pass the coffee stop. Download a GPX for Garmin, send the plan as it is, or let your group vote. The plan shows how long planning took, against the 5 minute aim.

## Group vote

The organiser picks what to vote on (day and time, route, coffee stop; "Can you make it?" is always asked) and sends a link. The poll travels inside the link, so a friend who opens it gets a real voting screen and sends their choice back to the chat.

Votes don't sync between phones, because that needs a server. The organiser's tally shows labelled example votes, and "Use the winning choices" updates the plan from them.

## Where the data comes from

| Part | Provider | If it doesn't answer |
|---|---|---|
| Weather and wind | Open-Meteo, blending national models such as the Met Office, ECMWF and DWD ICON. Hourly wind speed, gusts and direction at 10 m | Sample forecast, labelled on screen |
| Routes | OSRM bike profile run by FOSSGIS, routing.openstreetmap.de | Sketched routes, labelled as not real roads |
| Road surface, cafés, bike parking | OpenStreetMap via the Overpass API, with two mirrors | Sample data, labelled on screen |
| Café ratings and reviews | Google Maps (Places API New) | A Google Maps link only |
| Place search | Nominatim (OpenStreetMap) | Tap the map instead |
| Map tiles | OpenStreetMap, drawn with Leaflet | Lists still work |

All are free and need no key except Google. Keep testing light: these services ask for fair use.

### Turning on Google reviews

Create a Google Maps Platform key with the **Places API (New)** enabled and restrict it to the site's address. Then either set `GOOGLE_PLACES_KEY` in `index.html`, or for local testing, without committing the key, run this in the browser console:

```js
localStorage.setItem("amwayfinder.googleKey", "YOUR_KEY")
```

Google bills Places requests beyond its free monthly allowance.

## Built from customer feedback

Each part answers something a rider said (see the second brain's `customer-feedback.md`): surface for the flats, best time for conditions, cafés as the thing to ride to, a GPX so there is no checking maps mid-ride, and voting and sharing because "value is in community".

## Left out

Sign-in, payment, saved plans, turn-by-turn directions, and votes syncing between phones.
