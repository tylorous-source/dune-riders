# Pearl Rider

A 3D game for the browser, made with [three.js](https://threejs.org). Ride Skarn, a giant armoured sand worm, across a dried-up sea. Eat glowing pearls to grow, throw spears, dive under the sand, and beat the boss of each land to open the next one.

## Play it

The game has no build step and nothing to install, but it needs a small local web server. Opening `index.html` by double-clicking it will not work.

1. Download this repository (green **Code** button, then **Download ZIP**) and unzip it, or clone it.
2. Open a terminal in that folder and run `python3 -m http.server 8000`
3. Open <http://localhost:8000> in your browser.

## Controls

| Key | What it does |
| --- | --- |
| Left, Right | Steer |
| Up | Surge, and drill through dunes |
| Down or Space | Hold to dive, let go to leap |
| Mouse | Aim the spear |
| Click | Throw, hold to keep throwing |
| H | Heal |
| 1, 2, 3 | Worm powers from the shop |

## What works in this copy

Riding alone works in full, and the shop works too. Coins and progress are saved in your browser.

Online battles do not work here. They use the connection that Claude gives the game's own claude.ai page, so play those from that page.

## Files

- `index.html`, `style.css`: the page and its menus
- `js/game.js`: the main game
- `js/world.js`: the three lands and their weather
- `js/worm.js`, `js/rig.js`, `js/stance.js`: the worms and the rider
- `js/powers.js`, `js/shop.js`: worm powers and the shop
- `js/net.js`: online battles
- `js/fx.js`, `js/audio.js`, `js/geo.js`: effects, sound and shape helpers
- `vendor/`: three.js, under the MIT license in `vendor/three-LICENSE.txt`
