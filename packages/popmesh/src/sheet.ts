/** Where a side's picture sits on the texture sheet. A side's own u and v run 0 to 1 from its top left. */
export type Region = { u0: number; v0: number; u1: number; v1: number }

export type Cell = { x: number; y: number; width: number; height: number }

/** Share of each cell kept as a border, so neighbouring pictures never bleed into each other. */
export const CELL_BORDER = 0.02

// Game engines compress and scale power-of-two textures best.
function sheetSide(pixels: number, maxSize: number) {
  return Math.min(maxSize, Math.max(32, 2 ** Math.ceil(Math.log2(Math.max(pixels, 1)))))
}

/** Lays out equal cells for pictures, with a strip of plain colours underneath. */
export function layoutSheet(pictures: { width: number; height: number }[], colourCount: number, maxSize: number) {
  const columns = Math.min(Math.max(pictures.length, 1), pictures.length > 4 ? 3 : 2)
  const rows = Math.max(1, Math.ceil(pictures.length / columns))
  const width = sheetSide(columns * Math.max(1, ...pictures.map((p) => p.width)), maxSize)
  const height = sheetSide(rows * Math.max(1, ...pictures.map((p) => p.height)), maxSize)
  const stripHeight = colourCount ? Math.max(8, height / 32) : 0
  const cellWidth = Math.floor(width / columns)
  const cellHeight = Math.floor((height - stripHeight) / rows)

  const cells: Cell[] = pictures.map((_, i) => ({
    x: (i % columns) * cellWidth,
    y: Math.floor(i / columns) * cellHeight,
    width: cellWidth,
    height: cellHeight,
  }))
  const swatches: Cell[] = Array.from({ length: colourCount }, (_, i) => ({
    x: (i * width) / colourCount,
    y: height - stripHeight,
    width: width / colourCount,
    height: stripHeight,
  }))
  return { width, height, cells, swatches }
}

export function insideBorder({ x, y, width, height }: Cell): Cell {
  return {
    x: x + width * CELL_BORDER,
    y: y + height * CELL_BORDER,
    width: width * (1 - CELL_BORDER * 2),
    height: height * (1 - CELL_BORDER * 2),
  }
}

export function regionOf(cell: Cell, sheet: { width: number; height: number }): Region {
  const { x, y, width, height } = insideBorder(cell)
  return {
    u0: x / sheet.width,
    v0: y / sheet.height,
    u1: (x + width) / sheet.width,
    v1: (y + height) / sheet.height,
  }
}

export function flipped({ u0, v0, u1, v1 }: Region): Region {
  return { u0: u1, v0, u1: u0, v1 }
}
