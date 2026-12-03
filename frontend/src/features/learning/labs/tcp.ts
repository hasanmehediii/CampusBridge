export type TcpState = 'CLOSED' | 'LISTEN' | 'SYN_SENT' | 'SYN_RECEIVED' | 'ESTABLISHED';

export interface HandshakeStep {
  from: 'client' | 'server' | null;
  flags: string;
  seq: number | null;
  ack: number | null;
  client: TcpState;
  server: TcpState;
}

/** The three-way handshake with initial sequence numbers x (client) and y (server). Step 0 is before anything is sent. */
export function handshake(x: number, y: number): HandshakeStep[] {
  return [
    { from: null, flags: '', seq: null, ack: null, client: 'CLOSED', server: 'LISTEN' },
    { from: 'client', flags: 'SYN', seq: x, ack: null, client: 'SYN_SENT', server: 'LISTEN' },
    { from: 'server', flags: 'SYN-ACK', seq: y, ack: x + 1, client: 'SYN_SENT', server: 'SYN_RECEIVED' },
    { from: 'client', flags: 'ACK', seq: x + 1, ack: y + 1, client: 'ESTABLISHED', server: 'ESTABLISHED' },
  ];
}
