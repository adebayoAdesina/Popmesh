# Contributing to Popmesh

Thanks for helping. Bug reports, fixes, documentation and ideas are all welcome.

## Before you start

- For a bug, open an issue with steps to reproduce it. A picture that shows the problem helps, but only share one you are happy to make public.
- For a new feature, open an issue first so we can agree on the approach before you spend time on it.
- Small fixes can go straight to a pull request.

## Set up

You need Node.js 22.12 or later in the 22 series, 24, or 26 and later.

1. Fork the repository and clone your fork.
2. Install and start the app:

   ```bash
   npm ci
   npm run dev
   ```

3. Create a branch for your change from `dev`:

   ```bash
   git switch dev
   git switch -c describe-your-change
   ```

## Rules that keep Popmesh what it is

- Pictures are never uploaded. The only outside request the app makes is to load a picture from a link the user enters.
- No backend, AI models or paid services.
- Import icons from `~icons/lucide/*`, which bundles them. Iconify's runtime component downloads them instead.
- Keep geometry, texture and 3D view code in `packages/popmesh/src`. Only `react.tsx` there may use React.
- Dispose of three.js geometries, materials and textures when they are replaced.
- Use the colour tokens in `src/index.css` instead of raw colour values.
- Ask in an issue before adding a dependency. Its licence must be compatible with MIT.

## Before you open a pull request

```bash
npm test
npm run build
npm run build:package
```

Then try your change in a browser:

- Interface changes: check a phone-sized window and use the keyboard as well as the mouse.
- Changes to shapes, textures or export: open a downloaded GLB in Blender, a game engine or another viewer, and check every side.

Add a test when you fix a bug or change code in `packages/popmesh/src`, `src/lib` or `src/store.ts`.

Open your pull request against `dev`, not `main`. Maintainers merge `dev` into `main` to release it.

Keep each pull request to one change, and say what you tested and what you could not. By contributing, you agree that your work is released under the [MIT License](LICENSE).

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as described in the [security policy](SECURITY.md).
