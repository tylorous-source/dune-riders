# Dune Rider

A 3D game for the browser, made with [three.js](https://threejs.org). Ride Skarn, a giant armoured sand worm, across a dried-up sea. Eat glowing pearls to grow, throw spears, dive under the sand, and beat the boss of each land to open the next one.

## Play it

**<https://tylorous-source.github.io/dune-riders/>**

It opens in any modern browser on a computer, phone or tablet. There is nothing to install and no sign-in.

The game is in English and Traditional Chinese (繁體中文). The button at the top right of the home page switches between them.

## Controls

| Key | What it does |
| --- | --- |
| Left, Right | Steer |
| Up | Surge, and drill through dunes |
| Down or Space | Hold to dive, let go to leap |
| Mouse | Aim the spear |
| Click | Throw, hold to keep throwing |

## What's in it

- Pick a fast, strong or long worm before each ride.
- A beaten worm drops the pearls it ate.
- Streaks multiply your points by up to 4.
- Surprise events: a pearl rain, a passing giant and a golden rush.
- Two graphics modes, both with a realistic world and rider made in Blender: Light, with smaller pictures and simpler shapes, and Full detail. Phones get a lighter version of Full detail. A computer that can't keep up goes back to Light.

## Riding alone and online

Riding alone works in full. Your name, coins, best scores and progress are saved in your browser. There are three new goals each day, and some rare skins can only be earned.

Type a name of up to 12 characters on the home page, or leave it empty and the game makes one up. Other players see it, so don't use your real name.

There are two ways to play with other people:

- **Arena**: up to 6 people in one place, open to anyone. Computer worms fill the empty seats.
- **Play online**, then **Use a game code**: a battle for 2 to 4 friends who share a 6-letter code.

On the website, players' browsers connect to each other with the help of the free [PeerJS](https://peerjs.com) service, so other players may be able to see your IP address. The game tells you this before you join. If the connection can't be made, you can still ride with computer worms.

Playing online also earns rank points, from Bronze up to Legend, and each rank unlocks a worm skin. A season lasts a calendar month. Then everyone gets coins for their rank and starts one rank lower.

## Files

- `index.html`, `style.css`: the page and its menus
- `js/game.js`: the main game
- `js/world.js`: the three lands and their weather
- `js/worm.js`, `js/rig.js`, `js/stance.js`: the worms and the rider
- `js/bosses.js`, `js/powers.js`: the bosses' big attacks and fire breath
- `js/builds.js`, `js/events.js`: the three kinds of worm and the surprise events
- `js/goals.js`, `js/shop.js`: daily goals, best scores and the shop
- `js/net.js`, `js/weblink.js`: online play
- `js/rank.js`: ranks and seasons
- `js/trails.js`, `js/sand.js`: tracks, trails and bursting sand
- `js/lang.js`: the Traditional Chinese text
- `js/fx.js`, `js/audio.js`, `js/geo.js`: effects, sound and shape helpers
- `js/real.js`, `js/shapes.js`, `js/shapes-s.js`, `tex/`: the realistic world (`-s` files are the smaller ones)
- `js/man.js`, `js/rider.js`, `js/rider-s.js`: the realistic rider. His body starts from the CC0 [MakeHuman](http://www.makehumancommunity.org) mesh
- `vendor/`: three.js and PeerJS, both under the MIT license, with their license files

## Changing the game

There is no build step. Opening `index.html` by double-clicking it does not work, so to try changes on your own computer, run `python3 -m http.server 8000` in this folder and go to `localhost:8000` in a browser on that same computer.
