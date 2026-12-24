# Archive

Not shipped, built or tested.

`desktop-themes/` — the six themes replaced by colors + backgrounds in `ctxline-desktop-themes` 0.3 (ember, contour, phoenix, dusk, mosaic, keys):

- `backgrounds/` — finished SVGs, `<style>.svg` dark + `<style>-light.svg`.
- `hooks/` — source as last shipped: `looks.ts` palettes, `scenes.ts` drawings, `contour-paths.ts` map lines.
- `scripts/` — generators. They read and write the old `desktop-themes/hooks/` → run them from a checkout of `549277d`, the last commit with both in place.
- `preview.jpg` — the old README picture.
