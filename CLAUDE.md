# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A local MCP (Model Context Protocol) server that exposes the `tapahtumat.vihreaturku.fi` Green Party event calendar to Claude Cowork. It fetches ICS feeds and resolves organiser/place names dynamically via REST API — no IDs are ever hardcoded.

**Status:** Implementation not yet started. The PRD.md is the authoritative specification.

## Commands

Once implemented:

```bash
npm install          # Install dependencies
node index.js        # Run the MCP server (stdio transport)
```

Register in Claude Cowork's `claude_desktop_config.json` under `mcpServers`:
```json
{
  "vihrea-tapahtumat": {
    "command": "node",
    "args": ["/ABSOLUTE/PATH/TO/index.js"]
  }
}
```

Config file locations:
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

## Architecture

### File Structure

```
├── index.js        — MCP server entry point; registers the 4 tools
├── tools.js        — Tool handler logic; orchestrates apiClient + icsClient
├── apiClient.js    — Calls /api/v1/organisers/search and /api/v1/places/search
├── icsClient.js    — Fetches and parses ICS feed (using node-ical)
├── cache.js        — In-memory TTL cache (no disk persistence)
└── package.json    — Dependencies: @modelcontextprotocol/sdk, node-ical
```

### Tech Stack

- Node.js 18+ (JavaScript), stdio transport
- `@modelcontextprotocol/sdk` — official MCP SDK
- `node-ical` — ICS parser (handles recurring events)
- Native `fetch` — no axios or node-fetch needed

### External API (Base URL: `https://tapahtumat.vihreaturku.fi`)

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/organisers/search?name=...` | Resolve organiser name → `{ id, name }` |
| `GET /api/v1/places/search?q=...` | Resolve place/city name → `{ id, name, municipality }` |
| `GET /events.ics?organiser=X` / `?city=X` / `?region=X` | Fetch filtered ICS feed |

### The 4 MCP Tools

| Tool | Key Parameters |
|---|---|
| `get_upcoming_events` | `filter_type`, `filter_name`, `days_ahead` (default 14) |
| `search_events` | `filter_type`, `filter_name`, `keyword`, `days_ahead` (default 60) |
| `get_events_by_date_range` | `filter_type`, `filter_name`, `start_date`, `end_date` |
| `find_organiser` | `name` |

`filter_type` is always `"organiser"`, `"city"`, or `"region"`.

### Core Constraint: Dynamic ID Resolution

**Never hardcode organiser IDs, city codes, or region codes.** All IDs are resolved at query time:
1. Receive a human-readable name
2. Call the appropriate search endpoint to get the ID
3. Fetch the ICS feed with that ID
4. Cache both the API response and the ICS feed

### Caching

| Resource | TTL | Cache key |
|---|---|---|
| Organiser/place search results | 60 min | Full search URL |
| ICS feed | 20 min | Full feed URL |

### Event Schema

All returned events must use this shape, with datetimes in `Europe/Helsinki` (never UTC):

```json
{
  "title": "string",
  "start": "ISO 8601 Helsinki time",
  "end": "ISO 8601 Helsinki time",
  "location": "string or null",
  "description": "string or null",
  "url": "string or null",
  "uid": "string"
}
```

### Error Handling Rules

- Network failures and parse errors → return human-readable string, do not throw
- No matching organiser/place → `"No organiser found matching 'X'. Try find_organiser to see available options."`
- Multiple matches → use closest match; note ambiguity in response
- No events found → return `[]`, not an error
