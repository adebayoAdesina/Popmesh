# popmesh

Turn pictures into textured 3D cutouts and boxes, in the browser. The easiest way to make one is in the Popmesh editor: mark the object, choose **Get code** and paste the result.

```bash
npm install popmesh three
```

## React

```tsx
import { Popmesh } from 'popmesh/react'

export function CerealBox() {
  return (
    <Popmesh
      shape="box"
      size={{ width: 0.2, height: 0.3, depth: 0.06 }}
      sides={{
        front: { type: 'picture', src: 'https://example.com/cereal.jpg' },
        back: { type: 'copy' },
        left: { type: 'color', color: 'teal' },
      }}
    />
  )
}
```

The model fills the width and is square. Change that with `className` or `style`.

| Prop | Meaning |
|---|---|
| `shape` | `"cutout"` or `"box"` |
| `sides` | What goes on each side. `front` is required |
| `outline` | The cutout's outline: an SVG path of `M`, `L`, `C` and `Z` commands, with coordinates from 0 to 1 across the front picture. Without it, the whole picture is used |
| `size` | `width`, `height` and `depth` in metres. Missing ones follow the front picture |
| `rounding` | Rounded edges, as a percentage of the longest side |
| `zoom` | Let the mouse wheel zoom. Off by default, so the page still scrolls |
| `alt` | Describes the model to people who cannot see it |
| `textureSize` | Longest side of the texture, 1024 by default |
| `onLoad`, `onError` | Called when the model is ready, or could not be made |
| `id`, `className`, `style`, `ref`, `onClick` and other `<div>` props | Go to the element around the model |

## Styling and animation

```tsx
<Popmesh id="hero-box" className="floating" shape="box" sides={sides} />
```

```css
.floating {
  width: 320px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  50% { transform: translateY(-12px); }
}
```

CSS moves, fades or scales the whole view. It cannot turn the 3D model inside it; for that, use `createPopmesh` and rotate the mesh in your own scene.

## Sides

A cutout has `front`, `back` and `edge`. A box has `front`, `back`, `left`, `right`, `top` and `bottom`.

| Side | Shows |
|---|---|
| `{ type: 'picture', src, area, fit }` | A picture. `area` is four `[x, y]` corners from 0 to 1, starting top left and going clockwise. `fit` can have `x`, `y`, `scale`, `width`, `height` and `rotation` |
| `{ type: 'copy' }` | The opposite side, as it is. Boxes only |
| `{ type: 'mirror' }` | The opposite side, flipped |
| `{ type: 'stretch' }` | The front's edge colours. Only for a cutout's `edge` |
| `{ type: 'average' }` | One colour, averaged from the front |
| `{ type: 'color', color }` | Any CSS colour |

## Without React

```ts
import { createPopmesh, createViewer } from 'popmesh'

const viewer = createViewer(document.querySelector('#model'))
await viewer.show({ shape: 'box', sides: { front: { type: 'picture', src: '/cereal.jpg' } } })

// Or add the mesh to your own three.js scene:
const { mesh, dispose } = await createPopmesh({ shape: 'box', sides: { front: { type: 'picture', src: '/cereal.jpg' } } })
scene.add(mesh)
```

The viewer's element needs a size and a CSS `position` such as `relative`.

## Good to know

- `src` can be a path in your app or a full link. Links to another site only work if that site allows it (CORS).
- Each `<Popmesh>` uses one WebGL view, and browsers allow about 16 on a page. To show more, use `createPopmesh` in one scene.
