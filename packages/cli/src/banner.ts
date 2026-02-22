export function printBanner(options: {
  port: number;
  privacyMode: boolean;
  scanDir: string;
  sessionsIndexed: number;
}) {
  const lines = [
    '',
    ' ╔═══════════════════════════════════════════╗',
    ' ║  Claude Code Dashboard v0.1.0              ║',
    ' ║  Local-first analytics for Claude Code    ║',
    ' ╠═══════════════════════════════════════════╣',
    ` ║  Dashboard: http://localhost:${options.port}${' '.repeat(9 - String(options.port).length)}║`,
    ` ║  Privacy mode: ${options.privacyMode ? 'ON ' : 'OFF'}                        ║`,
    ` ║  Scanning: ${options.scanDir.length > 27 ? '...' + options.scanDir.slice(-24) : options.scanDir.padEnd(27)}  ║`,
    ` ║  Sessions indexed: ${String(options.sessionsIndexed).padEnd(22)}║`,
    ' ╚═══════════════════════════════════════════╝',
    '',
  ];
  console.log(lines.join('\n'));
}
