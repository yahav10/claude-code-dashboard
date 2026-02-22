# Security Policy

## Privacy Guarantees

Claude Code Dashboard is designed to be completely local:

1. **Network isolation** — A network guard blocks all non-localhost outbound connections at the socket level (`net.Socket.prototype.connect` is monkey-patched at startup)
2. **No telemetry** — Zero analytics, tracking, or data collection
3. **No writes to source** — Never modifies your `~/.claude/` directory or session files
4. **PII detection** — Built-in regex scanner detects API keys, emails, IPs, AWS credentials, JWTs, private keys, and platform tokens (Anthropic, OpenAI, GitHub)
5. **PII redaction at pipeline level** — Detected PII is redacted before SQLite storage, before WebSocket transmission, and before SSE broadcast
6. **Privacy mode** — Enabled by default. All API response bodies are processed through the PII redaction engine
7. **CSP headers** — `default-src 'self'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`
8. **Localhost-only** — Server binds exclusively to `127.0.0.1`

## Data Storage

- Session data is indexed into a local SQLite database at `~/.cache/claude-code-dashboard/index.db`
- The database uses WAL mode for safe concurrent access
- Content previews are PII-redacted before storage
- No data is transmitted outside your machine

## Agent Feature Security

The optional Agent feature uses the `ANTHROPIC_API_KEY` environment variable:

- The key is read directly from `process.env` by the Claude Agent SDK — CSI code never reads, stores, or logs it
- Tool inputs sent to the browser are PII-redacted (this catches accidental key exposure in tool arguments)
- The network guard remains active during agent execution
- All agent communication uses WebSocket over localhost only

## Reporting Vulnerabilities

If you discover a security vulnerability, please report it responsibly:

1. **Do not** open a public issue
2. Use [GitHub private vulnerability reporting](https://github.com/yahav10/claude-code-dashboard/security/advisories/new)
3. Include: description, reproduction steps, and potential impact

### Response Timeline

- **48 hours** — Acknowledgment of your report
- **7 days** — Assessment and severity classification
- **14 days** — Fix for critical vulnerabilities

## Scope

Security concerns relevant to this project:

- Privacy leaks (data leaving localhost)
- PII detection bypasses
- Path traversal in file scanning
- SQLite injection in query construction
- XSS in the web dashboard
- API key exposure through any channel
