# AI Support Desk — Graftcode PS11 (AI Agents & MCP)

**Track:** PS11 — AI Agents & MCP  |  **Hackathon:** #BuildWithGraftCode  |  **Team:** Tech4hack

An AI agent that runs a customer-support desk. The backend is a **plain Node.js class**
(`index.js`). There is **no MCP server code, no tool schemas, no API wrappers**.
Graftcode Gateway (`gg`) inspects the public static methods and exposes each one
as an MCP tool automatically.

## Architecture

```
 Claude / Cursor / any MCP client
              │   MCP over HTTP  (/mcp)
              ▼
     Graftcode Gateway (gg)  ── auto-generates tools from public methods
              │
              ▼
   index.js  →  class SupportDesk { static CreateTicket(), ListTickets(), ... }
              │
              ▼
        data/tickets.json
```

## MCP tools (auto-generated from `SupportDesk`)

| Method | What the agent can do |
|---|---|
| `CreateTicket(title, description, customerEmail, priority)` | Open a ticket |
| `GetTicket(ticketId)` | Read one ticket + comments |
| `ListTickets(status)` | List by status (`open`, `in_progress`, `resolved`, `closed`, `all`) |
| `SearchTickets(keyword)` | Search titles, descriptions, comments |
| `UpdateStatus(ticketId, status)` | Move a ticket through its workflow |
| `SetPriority(ticketId, priority)` | Re-prioritise |
| `AssignTicket(ticketId, agentName)` | Assign (auto-moves open → in_progress) |
| `AddComment(ticketId, author, text)` | Add notes |
| `GetStats()` | Dashboard + unassigned urgent/high tickets |
| `SeedDemoData()` | Reset and load 6 demo tickets |

## Setup

1. Create an account at https://portal.graftcode.com and generate a project key.
2. `cp .env.example .env` and put your key in `GC_PROJECT_KEY` (`.env` is git-ignored).
3. Install the gateway:
   ```bash
   # Linux / macOS
   curl -fsSL https://grft.dev/get | sh
   # Windows (PowerShell)
   iwr https://grft.dev/get | iex
   ```
4. Run the tests (optional): `npm test`
5. Start the gateway with the module:
   ```bash
   gg --runtime nodejs --modules ./index.js --types SupportDesk
   ```
   The terminal prints the gateway address. Open **Graftcode Vision** in the browser
   (address shown by `gg`) to see the exposed methods and copy the **MCP configuration**.
6. Paste that MCP config into your client, e.g. Claude Desktop / Cursor:
   ```json
   { "mcpServers": { "support-desk": { "url": "http://localhost:<port>/mcp" } } }
   ```
7. Try the prompts in [`DEMO_PROMPTS.md`](DEMO_PROMPTS.md).

> Flags can vary by gateway version; run `gg --help` and check Vision for the exact MCP URL.

## Why Graftcode here

- Zero glue code: the same file that holds the business logic is the MCP server.
- Add a method → it becomes an agent tool instantly; nothing else to update.
- Value-type arguments and JSON-string results keep tools simple for LLMs.

## Project layout

```
index.js            SupportDesk class (all business logic)
test/desk.test.js   unit tests (npm test)
DEMO_PROMPTS.md     prompts for the demo video
.env.example        Graftcode key placeholder
```

## License
MIT
