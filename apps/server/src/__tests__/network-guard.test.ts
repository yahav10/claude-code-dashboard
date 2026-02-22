import { describe, it, expect, beforeAll } from 'vitest';
import * as net from 'net';
import { installNetworkGuard, getBlockedAttempts } from '../middleware/network-guard';

beforeAll(() => {
  installNetworkGuard();
});

describe('network-guard', () => {
  it('blocks outbound connections to non-localhost hosts', () => {
    const socket = new net.Socket();
    // Suppress the error event so it doesn't become an uncaught exception
    socket.on('error', () => {});

    const blockedBefore = getBlockedAttempts().length;
    socket.connect({ host: 'example.com', port: 443 });

    const blockedAfter = getBlockedAttempts();
    expect(blockedAfter.length).toBeGreaterThan(blockedBefore);

    const last = blockedAfter[blockedAfter.length - 1];
    expect(last.host).toBe('example.com');
    expect(last.port).toBe(443);
  });

  it('records blocked attempts with timestamp', () => {
    const socket = new net.Socket();
    socket.on('error', () => {});

    socket.connect({ host: '8.8.8.8', port: 53 });

    const attempts = getBlockedAttempts();
    const last = attempts[attempts.length - 1];
    expect(last.host).toBe('8.8.8.8');
    expect(last.port).toBe(53);
    expect(last.timestamp).toBeTruthy();
    expect(new Date(last.timestamp).getTime()).not.toBeNaN();
  });

  it('allows localhost connections', () => {
    const server = net.createServer();

    return new Promise<void>((resolve, reject) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as net.AddressInfo;
        const client = new net.Socket();

        client.connect({ host: '127.0.0.1', port: addr.port }, () => {
          client.destroy();
          server.close();
          resolve();
        });

        client.on('error', (err) => {
          server.close();
          reject(err);
        });
      });
    });
  });
});
