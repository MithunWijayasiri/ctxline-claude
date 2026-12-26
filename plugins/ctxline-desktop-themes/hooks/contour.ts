// The Contour background's map lines, traced from a smooth made-up landscape: the same lines every run.

const WIDTH = 1600 // the scene's viewBox
const HEIGHT = 1000
const CELL = 10
const SPACING = 26 // between the points kept on a line: fewer means a smaller file, evenly spread means no corners
const LOWEST = -1.3
const LEVEL_GAP = 0.23
const LEVELS = 16
const BRIGHT_EVERY = 4

type Point = readonly [number, number]

const COLS = WIDTH / CELL + 1
const ROWS = HEIGHT / CELL + 1

function height(col: number, row: number): number {
  const x = col * CELL * 0.0105
  const y = row * CELL * 0.0105
  const hill = (cx: number, cy: number, spread: number): number => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / spread)

  return (
    Math.sin(x * 1.3 + Math.sin(y * 0.9) * 1.4) * 0.55 +
    Math.cos(y * 1.1 - x * 0.45) * 0.5 +
    Math.sin((x + y) * 0.7 + 1.7) * 0.35 +
    hill(4.6, 0.9, 1.4) * 1.3 +
    hill(11, 6, 2.2) * 1.1
  )
}

const GRID = Array.from({ length: COLS * ROWS }, (_, i) => height(i % COLS, Math.floor(i / COLS)))

// Every line at one height, as points on the grid's edges. Going clockwise round a cell, a line enters where the
// ground drops below the level and leaves where it rises again. The neighbor sees that edge the other way round,
// so each edge leads to exactly one next edge.
function trace(level: number): Point[][] {
  const points = new Map<string, Point>()
  const next = new Map<string, string>()

  for (let cell = 0; cell < COLS * (ROWS - 1); cell++) {
    if (cell % COLS === COLS - 1) {
      continue
    }
    const corners = [cell, cell + 1, cell + COLS + 1, cell + COLS]
    const crossings = corners.flatMap((from, i) => {
      const to = corners[(i + 1) % 4]!
      const isDrop = GRID[from]! >= level
      if (isDrop === GRID[to]! >= level) {
        return []
      }
      const [a, b] = from < to ? [from, to] : [to, from]
      const share = (level - GRID[a]!) / (GRID[b]! - GRID[a]!)
      const at = (p: number, q: number): number => Math.round((p + (q - p) * share) * CELL)
      const edge = `${a}-${b}`
      points.set(edge, [at(a % COLS, b % COLS), at(Math.floor(a / COLS), Math.floor(b / COLS))])

      return [{ edge, isDrop }]
    })
    crossings.forEach(({ edge, isDrop }, i) => {
      if (isDrop) {
        next.set(edge, crossings[(i + 1) % crossings.length]!.edge)
      }
    })
  }

  // Lines that run off the map first, from their start. Only closed rings are left after those.
  const ends = new Set(next.values())
  const starts = [...[...next.keys()].filter(edge => !ends.has(edge)), ...next.keys()]

  return starts.flatMap(start => {
    const line: Point[] = []
    for (let edge: string | undefined = start; edge !== undefined && next.has(edge);) {
      const to: string = next.get(edge)!
      next.delete(edge)
      line.push(points.get(edge)!)
      edge = to
      if (!next.has(edge)) {
        line.push(points.get(edge)!) // a ring ends on its own first point
      }
    }

    return line.length > 0 ? [line] : []
  })
}

// Undefined for a line too short to read as one.
function thin(line: Point[]): Point[] | undefined {
  const distance = ([ax, ay]: Point, [bx, by]: Point): number => Math.hypot(bx - ax, by - ay)
  const end = line.at(-1)!
  const kept: Point[] = []
  for (const point of line) {
    if (kept.length === 0 || (distance(kept.at(-1)!, point) >= SPACING && distance(point, end) >= SPACING)) {
      kept.push(point)
    }
  }

  return kept.length < 4 ? undefined : [...kept, end]
}

// A smooth curve through the middle of each step, with the traced points as controls. `t` mirrors the last control,
// which lands on the next traced point only because whole-number points keep the middles exact.
function toPath(line: Point[]): string {
  const middle = ([ax, ay]: Point, [bx, by]: Point): Point => [(ax + bx) / 2, (ay + by) / 2]
  const move = ([ax, ay]: Point, [bx, by]: Point): string => `${bx - ax} ${by - ay}`
  const first = line[0]!
  const last = line.at(-1)!
  const isRing = first[0] === last[0] && first[1] === last[1]
  const controls = isRing ? line.slice(1) : line.slice(1, -1)
  const middles = line.slice(1).map((point, i) => middle(line[i]!, point))
  if (isRing) {
    middles.push(middles[0]!)
  }
  const curve = controls
    .map((control, i) =>
      i === 0
        ? `q${move(middles[0]!, control)} ${move(middles[0]!, middles[1]!)}`
        : `t${move(middles[i]!, middles[i + 1]!)}`,
    )
    .join('')

  return isRing
    ? `M${middles[0]!.join(' ')}${curve}`
    : `M${first.join(' ')}L${middles[0]!.join(' ')}${curve}L${last.join(' ')}`
}

const levels = Array.from({ length: LEVELS }, (_, i) =>
  trace(LOWEST + i * LEVEL_GAP)
    .flatMap(line => {
      const thinned = thin(line)

      return thinned === undefined ? [] : [toPath(thinned)]
    })
    .join(''),
)

/** SVG path data: every fourth height is a bright line. */
export const CONTOUR = {
  lines: levels.filter((_, i) => i % BRIGHT_EVERY !== 0).join(''),
  bright: levels.filter((_, i) => i % BRIGHT_EVERY === 0).join(''),
}
