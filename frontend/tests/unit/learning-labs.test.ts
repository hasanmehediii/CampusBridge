import { describe, expect, it } from 'vitest';
import { parseNumberList, traceFirstIndex } from '../../src/features/learning/labs/binarySearch';
import { toggleWall, traceBfs } from '../../src/features/learning/labs/bfs';
import { schedule } from '../../src/features/learning/labs/scheduling';
import { buildSql, runQuery } from '../../src/features/learning/labs/sqlTable';
import { describeSubnet, sameSubnet } from '../../src/features/learning/labs/subnet';
import { handshake } from '../../src/features/learning/labs/tcp';

describe('binary search lab', () => {
  it('finds the first occurrence like the lesson code', () => {
    const trace = traceFirstIndex([1, 3, 3, 3, 7, 9], 3);
    expect(trace.index).toBe(1);
    expect(trace.steps.map((s) => s.mid)).toEqual([3, 1, 0]);
    expect(trace.steps.map((s) => s.move)).toEqual(['left', 'left', 'right']);
  });

  it('reports a missing value and where the search stopped', () => {
    expect(traceFirstIndex([1, 3, 7, 9], 5)).toMatchObject({ index: -1, stop: 2 });
    expect(traceFirstIndex([], 5)).toEqual({ steps: [], index: -1, stop: 0 });
  });

  it('parses and sorts number lists and rejects bad input', () => {
    expect(parseNumberList('9, 1 3')).toEqual([1, 3, 9]);
    expect(parseNumberList('1, x')).toBeNull();
    expect(parseNumberList('')).toBeNull();
  });
});

describe('BFS lab', () => {
  const grid = ['..#', '..#', '...'];

  it('finds the shortest path and marks cells when they are queued', () => {
    const trace = traceBfs(grid, [0, 0], [0, 1]);
    expect(trace.distance).toBe(1);
    expect(trace.path).toEqual([
      [0, 0],
      [0, 1],
    ]);
    // First step from the start queues down (1,0) then right (0,1), in the lesson's order.
    expect(trace.steps[0].queue).toEqual([
      [1, 0],
      [0, 1],
    ]);
  });

  it('goes around walls and reports unreachable goals', () => {
    expect(traceBfs(grid, [0, 0], [2, 2]).distance).toBe(4);
    expect(traceBfs(['.#.', '.#.', '.#.'], [0, 0], [0, 2]).distance).toBe(-1);
  });

  it('toggles walls but never on the start or goal', () => {
    expect(toggleWall(grid, [1, 1], [])[1]).toBe('.##');
    expect(toggleWall(grid, [0, 0], [[0, 0]])).toEqual(grid);
  });
});

describe('CPU scheduling lab', () => {
  const lesson = [
    { id: 'A', arrival: 0, burst: 6 },
    { id: 'B', arrival: 0, burst: 2 },
    { id: 'C', arrival: 0, burst: 4 },
  ];

  it('matches the lesson numbers for FCFS and SJF', () => {
    const fcfs = schedule(lesson, 'FCFS');
    expect(fcfs.slices).toEqual([
      { id: 'A', start: 0, end: 6 },
      { id: 'B', start: 6, end: 8 },
      { id: 'C', start: 8, end: 12 },
    ]);
    expect(fcfs.averageWaiting).toBeCloseTo(4.67, 2);

    const sjf = schedule(lesson, 'SJF');
    expect(sjf.slices.map((s) => s.id)).toEqual(['B', 'C', 'A']);
    expect(sjf.averageWaiting).toBeCloseTo(2.67, 2);
  });

  it('runs Round Robin with the quantum and merges back-to-back slices', () => {
    const rr = schedule(lesson, 'RR', 2);
    expect(rr.slices.map((s) => `${s.id}${s.start}-${s.end}`)).toEqual([
      'A0-2',
      'B2-4',
      'C4-6',
      'A6-8',
      'C8-10',
      'A10-12',
    ]);
    expect(rr.waiting).toEqual({ A: 6, B: 2, C: 6 });
  });

  it('shows idle time before late arrivals', () => {
    const result = schedule([{ id: 'A', arrival: 3, burst: 2 }], 'FCFS');
    expect(result.slices).toEqual([
      { id: null, start: 0, end: 3 },
      { id: 'A', start: 3, end: 5 },
    ]);
    expect(result.waiting.A).toBe(0);
  });
});

describe('subnet lab', () => {
  it('matches the lesson examples', () => {
    expect(describeSubnet('192.168.10.37/24')).toMatchObject({
      network: '192.168.10.0',
      broadcast: '192.168.10.255',
      firstHost: '192.168.10.1',
      lastHost: '192.168.10.254',
      totalAddresses: 256,
      usableHosts: 254,
      mask: '255.255.255.0',
      isPrivate: true,
    });
    expect(describeSubnet('10.0.0.70/26')).toMatchObject({ network: '10.0.0.64', usableHosts: 62 });
  });

  it('handles edge prefixes and bad input', () => {
    expect(describeSubnet('8.8.8.8/32')).toMatchObject({ usableHosts: 1, isPrivate: false });
    expect(describeSubnet('0.0.0.0/0')?.totalAddresses).toBe(2 ** 32);
    expect(describeSubnet('300.1.1.1/24')).toBeNull();
    expect(describeSubnet('1.2.3.4/33')).toBeNull();
    expect(sameSubnet('192.168.10.5', '192.168.10.200', 24)).toBe(true);
    expect(sameSubnet('192.168.10.5', '192.168.11.5', 24)).toBe(false);
  });
});

describe('TCP handshake lab', () => {
  it('acknowledges each initial sequence number plus one', () => {
    const steps = handshake(100, 300);
    expect(steps.map((s) => s.flags)).toEqual(['', 'SYN', 'SYN-ACK', 'ACK']);
    expect(steps[2]).toMatchObject({ seq: 300, ack: 101, server: 'SYN_RECEIVED' });
    expect(steps[3]).toMatchObject({ ack: 301, client: 'ESTABLISHED', server: 'ESTABLISHED' });
  });
});

describe('SQL table lab', () => {
  it('matches the lesson query and builds the SQL text', () => {
    const q = { dept: 'CSE', yearOp: '>=' as const, year: 3, orderBy: 'name' as const };
    expect(runQuery(q).map((r) => r.name)).toEqual(['Ayesha', 'Rafi']);
    expect(buildSql(q)).toBe("SELECT name, dept, year\nFROM students\nWHERE dept = 'CSE' AND year >= 3\nORDER BY name;");
  });

  it('orders by year descending then name', () => {
    const rows = runQuery({ dept: null, yearOp: null, year: 1, orderBy: 'year-desc-name' });
    expect(rows.map((r) => r.name)).toEqual(['Rafi', 'Ayesha', 'Nusrat', 'Tanvir', 'Mitu']);
  });
});
