<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg">
    <img src="public/logo.svg" alt="Popmesh" height="64">
  </picture>
</h1>

Turn objects in pictures into thick 3D cutouts or six-sided boxes for games, and download them as textured GLBs.

Everything runs in the browser. Pictures are never uploaded, and there is no backend, AI model or paid service. The app
contacts another site only when you paste a link to a picture there.

## Run it

You need Node.js 22.12 or later in the 22 series, 24, or 26 and later.

```bash
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

| Command | Purpose |
|---|---|
| `npm test` | Test the geometry, texture mapping and undo code |
| `npm run typecheck` | Check types |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm run build:package` | Build the `popmesh` package into `packages/popmesh/dist/` |

When hosting `dist/` yourself, send unknown paths to `index.html` so `/editor` and `/how-it-works` work.

### With Docker

```bash
docker compose up --build
```

Open http://localhost:8080, and press Ctrl+C to stop it. Without Compose:

```bash
docker build --tag popmesh .
docker run --rm --publish 8080:8080 popmesh
```

The image serves the built site with nginx as a non-root user. If you put it on the internet, add HTTPS in front of it.

### On Netlify

Import the repository in Netlify and deploy. `netlify.toml` already holds the build, page and security settings.

## Use it

1. Choose a JPG or PNG, up to 25 MB and 50 megapixels, or paste an `https://` link to a picture. Links only work if the
   site hosting the picture lets other sites use it (CORS).
2. Pick a shape:
   - **Cutout:** click around the object, then click the first point to close the outline. It has a front, a back and an edge.
   - **Box:** drag four corners around the front. It has six sides, and areas photographed at an angle are straightened.
3. Choose a side and what goes on it: an area of any picture, a copy or mirror of the opposite side, the average
   colour of the front, or a colour you pick. Areas can be turned, moved, scaled, stretched and rotated.
4. Set the width, height, depth and rounded edges.
5. Add more objects if you need them, then download one GLB or a ZIP with a GLB for each finished object.

### Use it in a React app

Choose **Get code** to copy a component that shows the selected object. A picture from your computer must be added to your
app's `public` folder, or replaced with a link in the same window.

The code needs the `popmesh` package, which is **not on npm yet**. Until it is, build it here:

```bash
npm run build:package
npm pack ./packages/popmesh
```

Then install the file that makes in your app, using its full path:

```bash
npm install /path/to/popmesh-0.1.0.tgz three
```

[The package's README](packages/popmesh/README.md) lists every option.

### Edit an outline

- Drag a point to move it, press a straight line to add a point, or double-click a point to remove it.
- Right-click a line to convert it to a curve or back to a line, or to add a point.
- Drag a curve to bend it, or drag the square handles at its two ends.
- Right-click a point to make it smooth or a corner. Handles on a smooth point stay in line with each other.
- Right-click anywhere else to smooth or straighten the whole outline.

With the keyboard, Tab selects a point or handle and the arrow keys move it (Shift moves it further). Delete removes a
point, and the menu key or Shift+F10 opens its menu.

## The exported models

- One mesh, one material and one embedded PNG texture, up to 2048 pixels per side, shared by all sides.
- Sizes are in metres. The origin is at the bottom centre and the front faces +Z.
- Box sides share edges, so changing the width, height or depth resizes every side that touches it.

## Limits

- Every side is flat. This is not a full 3D reconstruction.
- Cutouts cannot have holes.
- Reloading the page clears your work. The browser warns you first.

## Code

- `packages/popmesh`: object model, geometry, textures and 3D view, shared by the editor and the npm package
- `src/lib`: opening pictures, downloads and generated code
- `src/components` and `src/pages`: interface
- `src/store.ts`: pictures, objects and undo

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to get started, and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## Licence

Popmesh is released under the [MIT License](LICENSE). Bundled packages keep their own licences; each build lists them in
`dist/licenses.md`. The licences for the Geist font (OFL-1.1) and Lucide icons (ISC and MIT) are in
`public/font-and-icon-licenses.txt`.
