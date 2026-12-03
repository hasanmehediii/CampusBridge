export type Algorithm = 'FCFS' | 'SJF' | 'RR';

export interface Job {
  id: string;
  arrival: number;
  burst: number;
}

/** A block of time on the CPU. `id` null means idle. */
export interface Slice {
  id: string | null;
  start: number;
  end: number;
}

export interface ScheduleResult {
  slices: Slice[];
  waiting: Record<string, number>;
  turnaround: Record<string, number>;
  averageWaiting: number;
  averageTurnaround: number;
}

/**
 * Runs FCFS, non-preemptive SJF or Round Robin. Ties break by arrival, then input order. In Round Robin, jobs that
 * arrive while a job runs join the queue before the preempted job goes to the back.
 */
export function schedule(jobs: readonly Job[], algorithm: Algorithm, quantum = 2): ScheduleResult {
  const order = jobs.map((job, index) => ({ ...job, index }));
  const byArrival = [...order].sort((a, b) => a.arrival - b.arrival || a.index - b.index);
  const remaining: Record<string, number> = Object.fromEntries(order.map((j) => [j.id, j.burst]));
  const finish: Record<string, number> = {};
  const slices: Slice[] = [];
  const run = (id: string | null, start: number, end: number) => {
    if (end <= start) return;
    const last = slices[slices.length - 1];
    if (last && last.id === id && last.end === start) {
      last.end = end;
    } else {
      slices.push({ id, start, end });
    }
  };

  let time = 0;
  if (algorithm === 'RR') {
    const q = Math.max(1, Math.floor(quantum));
    const queue: typeof order = [];
    let next = 0;
    const admit = (until: number) => {
      while (next < byArrival.length && byArrival[next].arrival <= until) {
        queue.push(byArrival[next]);
        next += 1;
      }
    };
    while (Object.keys(finish).length < order.length) {
      admit(time);
      if (queue.length === 0) {
        const arrival = byArrival[next].arrival;
        run(null, time, arrival);
        time = arrival;
        continue;
      }
      const job = queue.shift() as (typeof order)[number];
      const slice = Math.min(q, remaining[job.id]);
      run(job.id, time, time + slice);
      time += slice;
      remaining[job.id] -= slice;
      admit(time);
      if (remaining[job.id] > 0) {
        queue.push(job);
      } else {
        finish[job.id] = time;
      }
    }
  } else {
    const pending = [...byArrival];
    while (pending.length > 0) {
      const ready = pending.filter((j) => j.arrival <= time);
      if (ready.length === 0) {
        run(null, time, pending[0].arrival);
        time = pending[0].arrival;
        continue;
      }
      const job =
        algorithm === 'SJF'
          ? ready.reduce((best, j) => (j.burst < best.burst ? j : best))
          : ready[0];
      run(job.id, time, time + job.burst);
      time += job.burst;
      finish[job.id] = time;
      pending.splice(pending.indexOf(job), 1);
    }
  }

  const waiting: Record<string, number> = {};
  const turnaround: Record<string, number> = {};
  for (const job of order) {
    turnaround[job.id] = finish[job.id] - job.arrival;
    waiting[job.id] = turnaround[job.id] - job.burst;
  }
  const average = (values: Record<string, number>) =>
    order.length === 0 ? 0 : Object.values(values).reduce((sum, v) => sum + v, 0) / order.length;
  return { slices, waiting, turnaround, averageWaiting: average(waiting), averageTurnaround: average(turnaround) };
}
