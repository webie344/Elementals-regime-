ELEMENTALS REGIME v0.1.0 - open-world elemental shooter (PWA, three.js). FIRST SLICE.
Built from the Stonefire Arena v0.9.9e engine (same Remy character, elements, powers).

WHAT IS IN
- One island (600 m): meadow crossroads at the centre, FROSTPEAK (snow mountain, north), GREENWOOD (forest, west),
  SUNSCAR DESERT (dunes, east), EMBER CRATER (volcano with lava, south). Beaches, sea, sky, clouds, birds, falling snow.
- Rifle: LMB fire, RMB aim (hold; toggle on touch), R reload, X (or the GUN button) swaps rifle / fists+powers.
  Rifle is slung on the back and comes up to the crosshair when you aim or shoot. Headshots do double.
- Powers: Q E C F R + dash, as in Stonefire (pick your element in the menu).
- Enemy camps in every zone (they spawn when you get near, respawn later). 4 shrines (follow the light beams,
  stand in the ring ~2.5 s): +40 HP / +18% power dmg / +25% flow / +30% rifle dmg. All 4 wakes the Ember Warden.
- Wandering animals that run from you.

NOT DONE / KNOWN LIMITS
- Never run in a real browser by the author: terrain, colours, shadows, rifle placement and frame rate are untested.
- The arms are not posed to hold the rifle (no rifle animation exists); the rifle floats at the shoulder aimed at the crosshair.
- Enemies fight with powers/melee only (no guns). Solo only: online play is hidden (the old code is 1v1).
- No sound files yet (synth only); no boxing/crescent-kick skills yet.

BUILD: sh build.sh (concatenates src/*.js into app.js).
