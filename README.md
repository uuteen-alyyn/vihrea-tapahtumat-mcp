# Vihreät Tapahtumat MCP

An MCP (Model Context Protocol) server that exposes the [tapahtumat.vihreaturku.fi](https://tapahtumat.vihreaturku.fi) Green Party event calendar to Claude AI. Once deployed, anyone can connect it to their Claude account and ask about upcoming events in natural language.

> **What is MCP?**
> It's a standard way to give Claude access to external data sources. This server lets Claude fetch live calendar data — no copy-pasting, no manual updates.

---

## What Claude can do once connected

- *"What events are happening in Turku this spring?"*
- *"Are there any events by Turun Vihreät next month?"*
- *"Find events about raitiotie in Varsinais-Suomi"*

---

## Deploying to Azure App Service

You need an Azure account. No other tools or prior MCP experience required.

### 1. Fork this repository

Go to the GitHub repo page and click **Fork** (top-right). This creates your own copy that Azure will deploy from.

### 2. Create an Azure App Service

1. Go to [portal.azure.com](https://portal.azure.com)
2. Click **Create a resource** → search **Web App** → click **Create**
3. Fill in the form:
   | Field | Value |
   |---|---|
   | **Subscription** | Your nonprofit subscription |
   | **Resource Group** | Create new, e.g. `vihrea-tapahtumat` |
   | **Name** | Something unique, e.g. `vihrea-tapahtumat-mcp` — this becomes your URL |
   | **Publish** | Code |
   | **Runtime stack** | Node 20 LTS |
   | **Operating System** | Linux |
   | **Region** | North Europe (closest to Finland) |
   | **Pricing plan** | Free F1 (or B1 if you need it always-on) |
4. Click **Review + create** → **Create**

### 3. Connect to your GitHub fork

1. Once the App Service is created, go to it in the portal
2. Left menu → **Deployment Center**
3. Set **Source** to **GitHub**
4. Authorize Azure to access your GitHub if prompted
5. Choose your fork and the `main` branch
6. Click **Save**

Azure will now automatically deploy whenever you push to GitHub. The first deploy starts immediately and takes about 2 minutes.

### 4. Verify it's running

Open your browser and go to:
```
https://<your-app-name>.azurewebsites.net/health
```

You should see:
```json
{"status": "ok"}
```

If you see this, the server is live. If you get an error, wait 2 more minutes and try again — the first cold start can be slow.

### 5. Connect to Claude

1. Go to [claude.ai](https://claude.ai) → click your profile picture → **Settings**
2. Go to **Integrations**
3. Click **Add custom integration** (or **Add more** → scroll to custom)
4. Paste your server URL:
   ```
   https://<your-app-name>.azurewebsites.net/mcp
   ```
5. Give it a name, e.g. `Vihreät Tapahtumat`
6. Click **Add**

Done. Start a new conversation and ask Claude about events!

---

## Running locally (for development)

**Prerequisites:** Node.js 18 or newer

```bash
# Install dependencies
npm install

# Run as HTTP server (same as Azure)
npm start
# → Listening on http://localhost:3000/mcp

# Run as stdio (for Claude Desktop)
npm run start:stdio
```

### Connecting to Claude Desktop (local stdio mode)

Edit your Claude Desktop config file:

- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

Add:
```json
{
  "mcpServers": {
    "vihrea-tapahtumat": {
      "command": "node",
      "args": ["/absolute/path/to/index.js"]
    }
  }
}
```

Restart Claude Desktop completely (quit from system tray, then reopen).

---

## Architecture

```
Claude AI
   │  MCP protocol (HTTP POST /mcp)
   ▼
index.js          — MCP server, tool definitions, HTTP/stdio transport
tools.js          — Tool handler logic
apiClient.js      — Calls /api/v1/organisers/search (60 min cache)
icsClient.js      — Fetches and parses events.ics feed (20 min cache)
municipalities.js — Static city/region → Statistics Finland ID lookup
cache.js          — In-memory TTL cache
   │
   ▼
tapahtumat.vihreaturku.fi  (public API, no auth required)
```

### Available tools

| Tool | Description |
|---|---|
| `get_upcoming_events` | Upcoming events by city, region, or organiser |
| `search_events` | Keyword search within events |
| `get_events_by_date_range` | Events between two dates |
| `find_organiser` | Look up organiser names |

---

## Free tier notes

The Azure Free F1 tier **spins down** after 20 minutes of inactivity. The first request after a cold start may take 10–30 seconds. For an always-warm server, upgrade to **B1** (~13 €/month, or free under nonprofit credits).

---

## No secrets, no configuration required

This server calls only the public `tapahtumat.vihreaturku.fi` API — no API keys, no environment variables, nothing to configure. Just deploy and it works.
