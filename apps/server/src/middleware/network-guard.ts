import * as net from 'net';

const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '0.0.0.0']);

let isInstalled = false;
const blockedAttempts: Array<{ host: string; port: number; timestamp: string }> = [];

export function installNetworkGuard(): void {
  if (isInstalled) return;
  isInstalled = true;

  const originalConnect = net.Socket.prototype.connect;

  net.Socket.prototype.connect = function (...args: unknown[]): net.Socket {
    let host: string | undefined;
    let port: number | undefined;

    // Parse the various connect() call signatures
    const firstArg = args[0];
    if (typeof firstArg === 'object' && firstArg !== null && !Array.isArray(firstArg)) {
      const opts = firstArg as { host?: string; port?: number };
      host = opts.host;
      port = opts.port;
    } else if (typeof firstArg === 'number') {
      port = firstArg;
      host = typeof args[1] === 'string' ? args[1] : undefined;
    }

    // Allow localhost connections
    if (!host || ALLOWED_HOSTS.has(host)) {
      return originalConnect.apply(this, args as Parameters<typeof originalConnect>);
    }

    // Block non-localhost
    blockedAttempts.push({
      host: host ?? 'unknown',
      port: port ?? 0,
      timestamp: new Date().toISOString(),
    });

    console.warn(`[network-guard] Blocked outbound connection to ${host}:${port}`);

    this.destroy(new Error(`Network guard: outbound connection to ${host}:${port} blocked. Only localhost connections are allowed.`));
    return this;
  };
}

export function getBlockedAttempts(): Array<{ host: string; port: number; timestamp: string }> {
  return [...blockedAttempts];
}
