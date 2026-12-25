# Henhouse

A one-button stealth game. You are a fox, the farmer has a torch, and the hens are on the far side of the yard.

**Try it:** https://afox.im/experiments/henhouse/

## How it works

Hold the space bar, mouse or your thumb to creep. Let go to freeze. If you're moving when the torch is on you, you're caught. Every raid is somewhere new:

- The farmyard has bushes to hide behind.
- The orchard has dry leaves. Tap to tiptoe through them.
- The meadow has nowhere to hide except behind the cow.
- The kennel has a sleeping dog.
- The frozen yard has ice, so you slide.
- The storm has lightning instead of a farmer, and a golden hen.

After that they come round again, harder. A hen is 3 points and a golden hen 9. Stopping beside an egg pockets it for 1, and so does freezing at the very last moment.

## Files

HTML, CSS and JavaScript. There is nothing to install or build.

- `rules.js`: the rules, with tests in `rules.test.mjs`. The scoreboard keeps a copy, so change both together.
- `design/bots.mjs`: pretend players, for judging how hard it is.
- `main.js`: the flow of the game and the controls.
- `scene.js`: the 3D farmyard, lights and cameras. It reads the game and never changes it. Tall screens get a camera behind the fox, wide ones a view from the side.
- `models.js` and `kit.js`: the fox, farmer, hens, coop and scenery, all built in code.
- `sound.js`: the effects, made on the spot.
- `music.js` and `tune.mp3`: the background tune, made with the program behind [Tailwind](https://github.com/OMA-AFOX/tailwind)'s soundtrack (`soundtrack/games.py` there).
- `vendor/three.js`: a cut-down build of [three.js](https://threejs.org) (MIT licence).

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/henhouse/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.
