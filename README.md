# amwayfinder-prototype

The AMWAYFINDER Week 9 prototype: plan a longer ride in one go. One page, `index.html`, no build step. Open it in a browser or serve the folder (GitHub Pages works). For group votes that sync between phones, run the small vote server in `api/` too.

To try everything on your computer, with Node 18 or later and nothing to install:

```
node api/dev.mjs
```

Then open http://localhost:8787. Phones on the same Wi-Fi can open `http://<your computer's address>:8787` to vote.

## The flow

1. **Where**: search for a place, use your location or tap the map. Loop or one way, and your pace.
2. **Route**: three routes on real roads for cycling, each with distance, ride time, a surface bar with gravel and off-road stretches flagged, and turns across traffic.
3. **When**: the rider says roughly when they want to go (a day, defaulting to Saturday, and early, morning, afternoon or any time). They get the best starts around then first, then other days only where the weather is clearly better. Each start shows rain, temperature and the wind: speed, gusts, direction and whether it's a headwind out or a tailwind home on this route.
4. **Coffee**: cafés and bakeries near halfway, cyclist-friendly ones first (cycle cafés, bike parking within 60 m, outside seating, right on the route). Each has a Google Maps link, and Google ratings and recent reviews when a key is set.
5. **Plan**: the route is re-made to pass the coffee stop. Download a GPX for Garmin, send the plan as it is, or let your group vote. The plan shows how long planning took, against the 5 minute aim.

## Group vote

The organiser picks what to vote on (day and time, route, coffee stop; "Can you make it?" is always asked), adds their name and sends a link.

With the vote server running:

- A friend who opens the link votes on a real voting screen, and the vote goes straight to the server. They then see how the group is voting.
- Opening the link again shows their vote, and they can change it. Each phone counts once.
- The organiser's tally updates by itself every few seconds, and as soon as they come back from the group chat. "Use the winning choices" updates the plan. A tie goes to the organiser's pick.

Without it, for example on GitHub Pages alone, the page still works. The organiser's tally shows labelled example votes, and a friend's vote is copied as a message to paste into the chat.

### The vote server

`api/worker.mjs` is a Cloudflare Worker. Each poll is its own Durable Object, so votes arriving at the same moment don't overwrite each other. Polls are deleted 30 days after they're made. Nothing else is stored: a name, the choices, and a random id the phone keeps so it can change its vote. There's no sign-in, so anyone with the link can vote.

| Call | What it does |
|---|---|
| `POST /api/polls` | Makes a poll with the organiser's own vote and returns its id |
| `GET /api/polls/:id` | The poll and all votes so far |
| `POST /api/polls/:id/votes` | Adds or changes this phone's vote |
| `GET /api/health` | Lets the page check the server is there |

`api/dev.mjs` runs the same Worker code locally, with polls kept in memory, and serves the page alongside it.

To put it online (Cloudflare's free plan is enough):

```
cd api
npx wrangler deploy
```

Then set `VOTE_API` in `index.html` to the address it prints, with `/api` on the end, for example `https://amwayfinder-votes.<your-account>.workers.dev/api`. Set `ALLOW_ORIGIN` in `api/wrangler.toml` to the prototype's address, so only it can use the server. For testing without editing the page, run this in the browser console:

```js
localStorage.setItem("amwayfinder.voteApi", "https://amwayfinder-votes.<your-account>.workers.dev/api")
```

## Where the data comes from

| Part | Provider | If it doesn't answer |
|---|---|---|
| Weather and wind | Open-Meteo, blending national models such as the Met Office, ECMWF and DWD ICON. Hourly wind speed, gusts and direction at 10 m | Sample forecast, labelled on screen |
| Routes | OSRM bike profile run by FOSSGIS, routing.openstreetmap.de | Sketched routes, labelled as not real roads |
| Road surface | OpenStreetMap surface tags, read along each route by BRouter (brouter.de); the Overpass API as a backup | Sample data, labelled on screen |
| Cafés, bike parking | OpenStreetMap via the Overpass API and its mirrors; Nominatim if Overpass hasn't answered in 5 seconds (no bike parking then) | Sample stops, labelled on screen |
| Café ratings and reviews | Google Maps (Places API New) | A Google Maps link only |
| Place search | Nominatim (OpenStreetMap) | Tap the map instead |
| Group votes | The vote server in `api/`, on Cloudflare Workers | Example votes, and replies pasted in the chat |
| Map tiles | OpenStreetMap, drawn with Leaflet | Lists still work |

All are free and need no key except Google; the vote server needs a free Cloudflare account to put online. Keep testing light: these services ask for fair use.

### Turning on Google reviews

Create a Google Maps Platform key with the **Places API (New)** enabled and restrict it to the site's address. Then either set `GOOGLE_PLACES_KEY` in `index.html`, or for local testing, without committing the key, run this in the browser console:

```js
localStorage.setItem("amwayfinder.googleKey", "YOUR_KEY")
```

Google bills Places requests beyond its free monthly allowance.

## Built from customer feedback

Each part answers something a rider said (see the second brain's `customer-feedback.md`): surface for the flats, best time for conditions, cafés as the thing to ride to, a GPX so there is no checking maps mid-ride, and voting and sharing because "value is in community".

## Left out

Sign-in, payment, saved plans, turn-by-turn directions, and notifications when someone votes.
