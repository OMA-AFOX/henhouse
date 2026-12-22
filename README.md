# Henhouse

A one-button stealth game. You are a fox, the farmer has a torch, and the hens are on the far side of the yard.

**Try it:** https://oma-afox.github.io/arthur-fox-consulting/experiments/henhouse/

## How it works

Hold the space bar, mouse or your thumb to creep. Let go to freeze. If you are moving when the torch is on you, you are caught. Bushes hide you. Each hen makes the next raid harder.

## Files

HTML, CSS and JavaScript. There is nothing to install or build.

- `main.js`: the rules. The numbers that set the difficulty are in `TUNE` at the top.
- `scene.js`: the 3D farmyard, lights and cameras. It reads the game and never changes it. Tall screens get a camera behind the fox, wide ones a view from the side.
- `models.js` and `kit.js`: the fox, farmer, hens, coop and scenery, all built in code.
- `sound.js`: every sound, made on the spot.
- `vendor/three.js`: a cut-down build of [three.js](https://threejs.org) (MIT licence).

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/henhouse/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

This is a first version. Ideas for making it better:

- More to each yard: a dog, puddles, gates
- A new yard for every few hens, such as a barn or an orchard
- Weather
