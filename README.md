# amwayfinder-prototype

The AMWAYFINDER Week 9 prototype: plan a longer ride in one go. One page, `index.html`, no build step. Open it in a browser or serve the folder (GitHub Pages works). For group votes that sync between phones, run the small vote server in `api/` too.

To try everything on your computer, with Node 18 or later and nothing to install:

```
node api/dev.mjs
```

Then open http://localhost:8787. Phones on the same Wi-Fi can open `http://<your computer's address>:8787` to vote.

## The flow

One screen: the map fills the background and the plan builds up in a panel beside it (a sheet you can pull up on a phone).

1. **Where**: tap the map. The first tap is the start, every tap after adds a place to ride through. Drag a pin to move it, or remove it from the list. You can also search for a start, the furthest point you ride out to and places to ride through, or start from your location. With a keyboard, Enter on the map adds a point at its centre. Loop or one way.
2. **When**: in the same panel, say roughly when you want to go: a day, early, morning, afternoon or any time, and your pace. Until you pick a day, it starts on the best day this week for the time you want (a weekend day wins a near tie) and says why.
3. **Route**: it appears as soon as there are two points. With two points you get three routes to compare; with more, the one route through them in order. Each shows distance, climb, ride time, a height profile, the surface (four types on the map: tarmac in green, gravel or dirt road in orange, path or singletrack in dashed red and no surface recorded in dotted grey, with the longest path or gravel stretch named, like "1.4 km path (The Tamsin Trail) near Ham") and turns across busy roads (only turns onto or off trunk, primary and secondary roads count). Chips like Shortest or Fewest busy-road turns show only when the difference is clear. Once the surface is known, it starts on the route with the best balance of gravel, busy-road turns and distance, marked "Our pick" with the reason.
4. **Best times**: start times around when you said, as tiles with weather and wind, the best one picked for you with the reason. If the starts are much the same, it says so instead of calling one Best. Other days only show if the weather is clearly better; picking one moves the whole card to that day. Switch the map from Surface to Wind to see where you'd have a headwind, crosswind or tailwind, for the hour you'd be on each stretch.
5. **Coffee**: cafés near halfway, cyclist-friendly ones first, on the map and in the panel. Listings within 100 m are merged, cafés over 800 m off the route are dropped unless they are cycle cafés, arrival times include the detour, and a short hand-picked list of riders' favourites (Ryka's, Box Hill Servery, Peaslake Village Stores) is marked for the test area. Three show at first, with their street, and the rest are a tap away. The route is re-made to pass the one you pick, and the plan says so with the new distance. With No stop, ride times drop the 30 minute stop.
6. **Plan**: a summary, a GPX for Garmin, Wahoo and other apps, the plan to send as it is, or a group vote. On a phone, Get the GPX opens the phone's list of apps so the file goes straight to Garmin Connect or another app (or Save to Files); elsewhere it downloads. Once a plan is ready, a bar at the bottom of the panel keeps Get the GPX in reach. The 5 minute timer starts at your first point (not the sample) and stops at the first useful output: a GPX download, the plan sent or the vote sent. Each run is logged for the browser session under About, with time to plan and time to output. The GPX carries heights from BRouter. Starts that end within 30 minutes of sunset say lights are needed, and below 2°C there is an ice warning.

Every part updates by itself when you move a pin or change the time.

On phones the text boxes use 16 px text so iPhones don't zoom in, buttons are at least 44 px tall, long place names are shortened and cut off with "…" rather than widening the panel, and a single pin is centred above the panel, not behind it. "About" in the panel has the three things to try and what riders told us.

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
| Road surface and climb | OpenStreetMap surface tags and heights, read along each route by BRouter (brouter.de); the Overpass API as a backup for surface | Sample data, labelled on screen |
| Cafés, bike parking | OpenStreetMap via the Overpass API and its mirrors; Nominatim if Overpass hasn't answered in 5 seconds (no bike parking then). Overpass mirrors are tried one after another, only after a failure, and Nominatim calls are spaced at one a second | Sample stops, labelled on screen |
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

## Anywhere in the UK and the US

Every service the prototype uses covers the world (OpenStreetMap search, routing and map data, BRouter, Open-Meteo), and it was tested with live rides in Edinburgh, Manchester, Cardiff, Belfast, Inverness, San Francisco, Boulder, Austin, New York and Chicago.

- **Where you are:** once you allow it, the map opens where you are; if you don't, it opens on London.
- **Units:** a km / miles switch under the pace buttons, remembered on the device. US English starts in miles and °F, with heights in feet.
- **Words and dates:** US English says "paved" and "Sun, Dec 13"; UK English says "tarmac" and "Sun 13 Dec". Busy-road turns count the turns that cross traffic: right in the UK, left in the US.
- **Heat and air quality:** start times over 26°C and air worse than US AQI 100 score lower, with a warning from 30°C or AQI 100 (air quality from Open-Meteo).
- **Stops:** when no café is near halfway, gas stations and shops are offered for water and snacks.
- **Busy roads:** the route says how far it runs on busy roads with no bike lane or shoulder recorded in OpenStreetMap.
- **Longer rides:** points up to 170 km apart and rides up to about 320 km, for centuries and long gravel rides.
- **Ride with GPS** is in the list of apps the GPX works with.

