# Security Policy

## Privacy Guarantees

Claude Session Intelligence is designed to be completely local:

1. **No network access** — A network guard blocks all non-localhost outbound connections at the socket level
2. **No telemetry** — Zero analytics, tracking, or data collection
3. **No writes to source** — Never modifies your `~/.claude/` directory or session files
4. **PII detection** — Built-in regex scanner detects API keys, emails, IPs, AWS credentials, JWTs, private keys, and platform tokens (Anthropic, OpenAI, GitHub)
5. **Privacy mode** — Enabled by default. Hashes file paths, masks message content, and redacts detected PII

## Data Storage

- Session data is indexed into a local SQLite database at `~/.cache/claude-session-intelligence/index.db`
- The database uses WAL mode for safe concurrent access
- No data is transmitted outside your machine

## Reporting Vulnerabilities

If you discover a security vulnerability, please report it responsibly:

1. **Do not** open a public issue
2. Email: [security contact — to be configured]
3. Include: description, reproduction steps, and potential impact
4. We aim to respond within 48 hours

## Scope

Security concerns relevant to this project:
- Privacy leaks (data leaving localhost)
- PII detection bypasses
- Path traversal in file scanning
- SQLite injection in query construction
- XSS in the web dashboard
