# Pearl Rider

A 3D game for the browser, made with [three.js](https://threejs.org). Ride Skarn, a giant armoured sand worm, across a dried-up sea. Eat glowing pearls to grow, throw spears, dive under the sand, and beat the boss of each land to open the next one.

## Play it

**<https://tylorous-source.github.io/dune-riders/>**

It opens in any modern browser on a computer, phone or tablet. There is nothing to install and no sign-in.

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

## What works on the website

Riding alone works in full, and the shop works too. Coins and progress are saved in your browser.

Online battles do not work there. They only work on the game's Claude page, for players signed in to Claude.

## Files

- `index.html`, `style.css`: the page and its menus
- `js/game.js`: the main game
- `js/world.js`: the three lands and their weather
- `js/worm.js`, `js/rig.js`, `js/stance.js`: the worms and the rider
- `js/powers.js`, `js/shop.js`: worm powers and the shop
- `js/net.js`: online battles
- `js/website.js`: the message that Play online shows on the website
- `js/fx.js`, `js/audio.js`, `js/geo.js`: effects, sound and shape helpers
- `vendor/`: three.js, under the MIT license in `vendor/three-LICENSE.txt`

## Changing the game

There is no build step. Opening `index.html` by double-clicking it does not work, so to try changes on your own computer, run `python3 -m http.server 8000` in this folder and go to `localhost:8000` in a browser on that same computer.
