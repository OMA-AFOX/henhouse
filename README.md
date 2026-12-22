# Henhouse

A one-button stealth game. You are a fox, the farmer has a torch, and the hens are on the far side of the yard.

**Try it:** https://oma-afox.github.io/arthur-fox-consulting/experiments/henhouse/

## How it works

Hold the space bar, mouse or your thumb to creep. Let go to freeze. If you are moving when the torch is on you, you are caught. Bushes hide you. Each hen makes the next raid harder.

## Files

Plain HTML, CSS and JavaScript. There is nothing to install or build.

- `main.js`: the whole game, drawn on one canvas. The numbers that set the difficulty are in `TUNE` at the top.

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/henhouse/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

This is a first version. Ideas for making it better:

- Sound: footsteps, clucks, a warning creak before the torch turns
- More to each yard: a dog, puddles, gates
- A better death and a better getaway
