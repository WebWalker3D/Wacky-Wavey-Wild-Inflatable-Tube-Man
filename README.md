# Wacky Wavey Wild Inflatable Tube Man

You are the tube man outside Big Dale's Auto-Rama. You have been waving for 1,114 days. Tonight you
woke up, and somebody just said "go unplug the tube guy."

Flail for your life through five locations, up a chain of command that keeps going higher: lot
attendants, salesmen, Gary the store manager, the district, regional, the CEO on a golden parachute,
and whoever is sitting at the head of the boardroom table. There are two endings.

![The title screen, live on the lot](docs/title.jpg)

## Play

**[Play it in your browser](https://webwalker3d.github.io/Wacky-Wavey-Wild-Inflatable-Tube-Man/)**, or run it yourself:

```sh
npm install
npm run dev      # then open http://127.0.0.1:5173
```

| | Mouse and keyboard | Touch | Gamepad |
|---|---|---|---|
| Aim | Move the mouse: your head chases it. Arrows or WASD also slam | Drag | Left stick |
| Cut the air, then blast | Hold click or Space, then let go | Hold AIR | A or right trigger |
| Full Wacky | E | Tap the ring | X or Y |
| Pause, mute | Esc or P, M | Pause button | Start |

**Speed is everything.** Resting on someone does nothing. Rear back, then whip down onto them. Your
arms hit as well as your head. Cut your own air and people think you are switched off: shields drop,
scissors miss, and letting go blasts everyone nearby.

If the plug comes all the way out, you deflate. Losing to a boss lets you retry from the boss.
**Overtime** on the title screen is an endless mode.

![The rooftop](docs/roof.jpg)

## How it works

- **The flailing is simulated, not animated.** Air enters at the fan and travels up the fabric
  ([src/sim/tube.ts](src/sim/tube.ts)). Kinks choke it, so whatever is above a kink goes limp and then
  snaps straight. Damage is the real speed of whatever part of you made contact.
- `src/sim` is pure logic with no graphics, so tests can play whole levels with a bot.
- `src/render` draws it with three.js. Staff are one set of joints that walk, then become ragdolls.
- Models, textures, music and sound are all generated in code. There are no asset files.

## Checks

```sh
npm test                  # physics, rules, and bots playing every level
npm run build             # type-check and build to dist/
```

With `npm run dev` running:

```sh
node scripts/flow.mjs     # plays the full campaign and both endings through the real interface
node scripts/hands.mjs    # plays with real mouse and key events at human speed
node scripts/perf.mjs     # frame cost of a busy fight in each location
node scripts/shot.mjs shots lot roof chairman
```

Graphics quality is in Settings, and drops by itself if the machine cannot keep up. High adds wet
reflections and sharper shadows. Low turns shadows off and renders slightly below native resolution.

## License and attribution

Wacky Wavey Wild Inflatable Tube Man by **Blaine Bouvier**. Copyright (c) 2026 Blaine Bouvier.
The project is [CPAL-1.0](LICENSE), with attribution and network-use terms.
[ATTRIBUTION.md](ATTRIBUTION.md) records the attribution information;
third-party components retain their own licenses.
