export interface SubnetInfo {
  address: string;
  prefix: number;
  mask: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  isPrivate: boolean;
}

const toInt = (octets: number[]) => ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
const toText = (value: number) =>
  [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.');

/** Parses "192.168.10.37/26". Returns null for anything that is not an IPv4 address with a /0–/32 prefix. */
export function parseCidr(text: string): { octets: number[]; prefix: number } | null {
  const match = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*\/\s*(\d{1,2})\s*$/.exec(text);
  if (!match) return null;
  const octets = match.slice(1, 5).map(Number);
  const prefix = Number(match[5]);
  if (octets.some((o) => o > 255) || prefix > 32) return null;
  return { octets, prefix };
}

/**
 * Network facts as the lesson teaches them: 2^(32 - prefix) addresses; the network and broadcast addresses are not
 * usable, so a /24 has 254 hosts. /31 (point-to-point) and /32 (one host) are the usual exceptions.
 */
export function describeSubnet(text: string): SubnetInfo | null {
  const parsed = parseCidr(text);
  if (!parsed) return null;
  const { octets, prefix } = parsed;
  const ip = toInt(octets);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const total = 2 ** (32 - prefix);
  const broadcast = (network + total - 1) >>> 0;
  const usable = prefix >= 31 ? total : total - 2;
  const first = prefix >= 31 ? network : network + 1;
  const last = prefix >= 31 ? broadcast : broadcast - 1;
  const isPrivate =
    octets[0] === 10 || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168);
  return {
    address: octets.join('.'),
    prefix,
    mask: toText(mask),
    network: toText(network),
    broadcast: toText(broadcast),
    firstHost: toText(first),
    lastHost: toText(last),
    totalAddresses: total,
    usableHosts: usable,
    isPrivate,
  };
}

/** True when both addresses fall in the same network for the prefix. */
export function sameSubnet(a: string, b: string, prefix: number): boolean | null {
  const x = parseCidr(`${a}/${prefix}`);
  const y = parseCidr(`${b}/${prefix}`);
  if (!x || !y) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((toInt(x.octets) & mask) >>> 0) === ((toInt(y.octets) & mask) >>> 0);
}
