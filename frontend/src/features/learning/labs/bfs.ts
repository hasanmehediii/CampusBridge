export type Cell = readonly [number, number];

export interface BfsStep {
  /** Cell taken from the front of the queue in this step. */
  current: Cell;
  /** Queue after this step's neighbours were added. */
  queue: Cell[];
  /** Distance of every cell discovered so far, keyed "r,c". */
  dist: Record<string, number>;
}

export interface BfsTrace {
  steps: BfsStep[];
  /** Shortest number of moves, or -1 when the goal cannot be reached. */
  distance: number;
  /** Start-to-goal path when reachable. */
  path: Cell[];
}

export const key = (cell: Cell) => `${cell[0]},${cell[1]}`;

/** Neighbour order from the lesson: down, up, right, left. */
const MOVES: readonly Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * The lesson's `shortest_steps`: a cell is marked visited when it is added to the queue, and the search stops when the
 * goal is taken from the queue. `grid` rows use "#" for walls.
 */
export function traceBfs(grid: readonly string[], start: Cell, goal: Cell): BfsTrace {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const dist: Record<string, number> = { [key(start)]: 0 };
  const parent: Record<string, Cell | undefined> = { [key(start)]: undefined };
  const queue: Cell[] = [start];
  const steps: BfsStep[] = [];

  while (queue.length > 0) {
    const current = queue.shift() as Cell;
    if (current[0] === goal[0] && current[1] === goal[1]) {
      steps.push({ current, queue: [...queue], dist: { ...dist } });
      return { steps, distance: dist[key(current)], path: pathTo(goal, parent) };
    }
    for (const [dr, dc] of MOVES) {
      const next: Cell = [current[0] + dr, current[1] + dc];
      if (
        next[0] >= 0 &&
        next[0] < rows &&
        next[1] >= 0 &&
        next[1] < cols &&
        grid[next[0]][next[1]] !== '#' &&
        !(key(next) in dist)
      ) {
        dist[key(next)] = dist[key(current)] + 1;
        parent[key(next)] = current;
        queue.push(next);
      }
    }
    steps.push({ current, queue: [...queue], dist: { ...dist } });
  }
  return { steps, distance: -1, path: [] };
}

function pathTo(goal: Cell, parent: Record<string, Cell | undefined>): Cell[] {
  const path: Cell[] = [];
  let cell: Cell | undefined = goal;
  while (cell) {
    path.unshift(cell);
    cell = parent[key(cell)];
  }
  return path;
}

/** Flips one cell between open and wall; start and goal stay open. */
export function toggleWall(grid: readonly string[], cell: Cell, keep: readonly Cell[]): string[] {
  if (keep.some((k) => k[0] === cell[0] && k[1] === cell[1])) {
    return [...grid];
  }
  return grid.map((row, r) =>
    r !== cell[0] ? row : row.slice(0, cell[1]) + (row[cell[1]] === '#' ? '.' : '#') + row.slice(cell[1] + 1),
  );
}
