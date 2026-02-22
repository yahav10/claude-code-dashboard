# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-02-22

### Added

- **Overview Dashboard** with KPIs, daily activity charts, cost trends, model distribution, and activity heatmap
- **Sessions Browser** with virtual-scrolled table, multi-column sorting, filters, and column toggles
- **Session Detail** view with message timeline, tool breakdown, and cost waterfall
- **Advanced Timeline** with Gantt-style visualization, swim lanes, zoom, minimap, and click-to-inspect
- **Live Monitor** with real-time per-session tracking via SSE, session switching, message feed, KPIs, and task progress
- **Interactive Agent** for running Claude Code sessions from the dashboard (requires ANTHROPIC_API_KEY)
- **Cost Analytics** with per-model and per-day breakdowns and 30-day forecast
- **Cache Efficiency** with hit rate trends, per-model cache performance, savings breakdown, token flow visualization, and personalized caching recommendations
- **Tool & Skill Usage** with invocation counts, error rates, frequency tables, and time-range filtering
- **AI Insights** with 10 automated detection rules (cost spikes, tool loops, context bloat, error cascades, etc.)
- **Info Tooltips** on every cost and cache metric explaining what each number means
- **Themes** supporting dark, light, and high-contrast modes with system preference detection
- **Network Guard** blocking all non-localhost outbound connections at the socket level
- **PII Detection & Redaction** with regex scanner for API keys, emails, IPs, AWS credentials, JWTs, and tokens
- **Privacy Mode** with PII redaction on API responses, indexer storage, WebSocket, and SSE pipelines
- **CLI** with `npx claude-code-dashboard` quick start
- **SQLite indexing** with WAL mode and incremental re-indexing
- **CSP headers** and localhost-only server binding
