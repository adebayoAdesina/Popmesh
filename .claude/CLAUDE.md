# Popmesh

Open source, browser-only web app: upload a picture, outline objects, give each a thickness, and download each
as a textured GLB for games. No AI models, backend or paid services.

- Current plan: `.claude/docs/brief.md`
- Earlier AI plan's model findings, kept for reference: `.claude/docs/model-research.md`

## Status

Built: cutouts, six-sided boxes, a choice of picture or colour for each side, sizes, several objects, ZIP download, picture links and "Get code".
The `popmesh` package in `packages/popmesh` holds the 3D code, shared with the editor. It is not on npm; when it is,
turn on `IS_PACKAGE_PUBLISHED` in `src/lib/site.ts`.
Not tried yet: real photos by the user, Blender, game engines. Wait for the user's review before adding more.

## Stack

Vite, React, TypeScript, React Router, Redux Toolkit, Formik, Yup, Tailwind, shadcn (Base UI), Iconify icons
through unplugin-icons, three.js, Vitest.

## How to work

- Finish and test one step, show the result, then wait for the user before starting the next.
- Pictures are never uploaded. The only outside request the app makes is to load a picture from a link the user enters.
- Run `npm test` and `npm run build` before calling work done, and check interface changes in a real browser.
- Say plainly when something fails or has not been tested.
- Keep the README's setup and run commands exact, and add notable changes to `CHANGELOG.md`.
- Use the `human-craft` skill for UI work and code style. This is an app, so its landing-page section
  inventory does not apply to the editor screen.

## Windows notes

Vitest finds no tests when the folder is opened as `c:` instead of `C:`. `npm test` corrects this; `npx vitest` does not.

`python` is only the Microsoft Store shortcut. Use `py -3.13`, including for `palette.py`.
