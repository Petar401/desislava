# Gift App — Interactive 3D Character 🪩

A mobile-first interactive 3D scene: the doll character from the source video stands on her pink podium
in the disco club and can be spun around by touch, drag, or scroll. Built as a personal gift.

## Run it

Any static server works, e.g.:

```
npx serve .
```

(Modules + textures require http:// — opening index.html directly from disk will not work.)

## Files

| File | Purpose |
|------|---------|
| `index.html` | page shell, UI elements (music button, plaque, message overlay) |
| `css/style.css` | all styling: plaque, neon message glow, disco-ball button |
| `js/main.js` | Three.js scene, character loading, gestures, music, message reveal |
| `assets/character.glb` | the 3D character (generated from the video via AI image-to-3D) |
| `assets/background.jpg` | clean background plate from the video (character AI-removed) |
| `assets/character_placeholder.png` | 2D fallback shown if the GLB is missing |
| `lib/` | vendored Three.js (no CDN — works offline) |

## Tuning knobs (for Claude design)

- **Personal message**: `PERSONAL_MESSAGE` constant at the top of `js/main.js` (Bulgarian OK).
- **Plaque text**: in `index.html` (`LIMITED EDITION / One of a Kind`).
- Rotation feel: `DRAG_SENSITIVITY`, `FRICTION`, `AUTO_SPEED`, `IDLE_DELAY` in `js/main.js`.
- Character size/framing: `CHARACTER_HEIGHT` and the `camera.position` in `js/main.js`.
- Lighting colors: the three lights near the top of `js/main.js` (tuned pink/purple to the club).
- Music: generative WebAudio pad in `startMusic()` — replace with an `<audio>` file if preferred.

## Interactions

- **Front-fidelity crossfade** — when she rests facing the viewer, the app fades to the exact
  video image (`character_placeholder.png`), so the front view is pixel-identical to the original
  clip; the 3D model takes over during rotation. Tune the fade in `main.js` (`facingFront` block).
- **Drag / swipe** — spin her (with inertia). **Mouse wheel / scroll** — also spins.
- **Quick tap** — playful spin impulse. **Double-tap** — reveal the message.
- **Idle 3s** — slow auto-rotate plus a gentle sway/breathing bob.
- **Full 360° of user spinning** — the hidden personal message appears with a neon glow.
- **🪩 button** — toggles the soft generative club pad (no audio file needed).
