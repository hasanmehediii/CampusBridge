/** One loop iteration of the lesson's `first_index`: half-open range a[lo:hi], `hi = mid` when a[mid] >= target. */
export interface BinarySearchStep {
  lo: number;
  hi: number;
  mid: number;
  value: number;
  /** `right`: a[mid] < target, so lo = mid + 1. `left`: a[mid] >= target, so hi = mid. */
  move: 'right' | 'left';
}

export interface BinarySearchTrace {
  steps: BinarySearchStep[];
  /** Index of the first occurrence, or -1. */
  index: number;
  /** Where lo and hi met. */
  stop: number;
}

/** Mirrors the lesson's Python `first_index` exactly, recording every comparison. */
export function traceFirstIndex(values: readonly number[], target: number): BinarySearchTrace {
  const steps: BinarySearchStep[] = [];
  let lo = 0;
  let hi = values.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const value = values[mid];
    if (value < target) {
      steps.push({ lo, hi, mid, value, move: 'right' });
      lo = mid + 1;
    } else {
      steps.push({ lo, hi, mid, value, move: 'left' });
      hi = mid;
    }
  }
  const index = lo < values.length && values[lo] === target ? lo : -1;
  return { steps, index, stop: lo };
}

/** Parses "1, 3, 3, 7" into sorted integers; returns null when the text is not a list of integers. */
export function parseNumberList(text: string, max = 16): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0 || parts.length > max || parts.some((p) => !/^-?\d{1,4}$/.test(p))) {
    return null;
  }
  return parts.map(Number).sort((a, b) => a - b);
}
