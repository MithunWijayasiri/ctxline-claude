// Geometry for the hero's context tower: six rounded slabs, one per cell of the statusline's context bar.
type Point = [x: number, y: number]

const HALF_WIDTH = 150
const RATIO = 0.577 // 30° isometric
const CORNER = 0.17
export const SLAB = 34
export const GAP = 12
const CENTER = 170
const TOP = 12

export const SLABS = 6
export const VIEW_BOX = `0 0 ${CENTER * 2} ${TOP + HALF_WIDTH * RATIO * 2 + SLABS * (SLAB + GAP) + 6}`

export const project = ([x, y]: Point, offset = 0): Point => [
  CENTER + (x - y) * HALF_WIDTH,
  TOP + (x + y) * HALF_WIDTH * RATIO + offset,
]

// Outline of the unit square with rounded corners.
function outline(): Point[] {
  const points: Point[] = []
  const corners: [Point, number][] = [
    [[1 - CORNER, CORNER], -90],
    [[1 - CORNER, 1 - CORNER], 0],
    [[CORNER, 1 - CORNER], 90],
    [[CORNER, CORNER], 180],
  ]
  for (const [[cx, cy], start] of corners) {
    for (let i = 0; i <= 10; i++) {
      const angle = ((start + i * 9) * Math.PI) / 180
      points.push([cx + CORNER * Math.cos(angle), cy + CORNER * Math.sin(angle)])
    }
  }
  return points
}

const toPath = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`

export function slab(index: number) {
  const offset = (SLABS - 1 - index) * (SLAB + GAP)
  const top = outline().map((point) => project(point, offset))
  const rightmost = top.reduce((best, point, i) => (point[0] > top[best][0] ? i : best), 0)
  const leftmost = top.reduce((best, point, i) => (point[0] < top[best][0] ? i : best), 0)
  // The outline runs clockwise on screen, so right to left is the front edge.
  const front = top.slice(rightmost, leftmost + 1)
  const side = [...front, ...front.map(([x, y]): Point => [x, y + SLAB]).reverse()]
  const [labelX, labelY] = project([0, 1], offset)
  return {
    top: toPath(top),
    side: toPath(side),
    label: `matrix(.866 .5 0 1 ${labelX + 26} ${labelY + 39})`,
  }
}

/** The logo's two bars, lying on the top face. */
export function logoBar(x: number): string {
  const corners: Point[] = [
    [x, 0.3],
    [x + 0.17, 0.3],
    [x + 0.17, 0.7],
    [x, 0.7],
  ]
  return toPath(corners.map((point) => project(point)))
}
