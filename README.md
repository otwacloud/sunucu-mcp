# @otwa/sunucu-mcp

[![npm version](https://img.shields.io/npm/v/@otwa/sunucu-mcp.svg?style=flat)](https://www.npmjs.com/package/@otwa/sunucu-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![MCP](https://img.shields.io/badge/MCP-Streamable_HTTP-blue.svg)](https://modelcontextprotocol.io)

Model Context Protocol server for [sunucu.com](https://sunucu.com). Manage your
servers, web hosting, domains, billing, support tickets and webhooks from Claude
Code, Claude Desktop, Cursor, VS Code and other MCP-capable AI tools — just by
talking to them.

```
> "Reboot my web server and show me its CPU usage"

Claude → calls sunucu_list_servers, sunucu_power_server, sunucu_get_server_stats
       → reboots the box and reports the live stats
```

## Two ways to connect

| Option | Best for | Setup |
|---|---|---|
| **Hosted (no install)** | Any client that supports remote HTTP MCP | Add `https://api.sunucu.com/mcp` — sign in through the browser, or send `Authorization: Bearer snc_…` |
| **Local stdio** | Older clients, offline, full control | `npx -y @otwa/sunucu-mcp` (set `SUNUCU_API_KEY`) |

Get an API key at **https://sunucu.com/account/api-keys** (read/write/destroy
scopes are per-key) — or skip the key and sign in through the browser (below).

### Hosted endpoint (recommended)

```
URL:    https://api.sunucu.com/mcp
Auth:   Authorization: Bearer snc_…        (API key)
  OR    browser sign-in                    (OAuth 2.1 authorization code + PKCE)
  OR    Authorization: Bearer snc_at_…     (OAuth 2.0 device-code, RFC 8628)
```

**Sign in with your browser (no key).** Apps that connect to remote MCP servers
by URL — Claude (Settings → Connectors → Add custom connector), ChatGPT, Cursor,
VS Code — only need `https://api.sunucu.com/mcp`. The app opens sunucu.com, you
sign in, choose the access to grant (or read-only), confirm with a one-time
security code, and you are sent back. Server metadata:
`api.sunucu.com/.well-known/oauth-authorization-server`.

Claude Code:

```bash
claude mcp add --transport http sunucu https://api.sunucu.com/mcp \
  --header "Authorization: Bearer snc_…"
```

### Local stdio

```bash
SUNUCU_API_KEY=snc_… npx -y @otwa/sunucu-mcp
```

Claude Desktop / Cursor (`mcpServers`) — VS Code uses `servers`:

```json
{
  "mcpServers": {
    "sunucu": {
      "command": "npx",
      "args": ["-y", "@otwa/sunucu-mcp"],
      "env": { "SUNUCU_API_KEY": "snc_…" }
    }
  }
}
```

## Environment

| Var | Required | Default | Notes |
|---|---|---|---|
| `SUNUCU_API_KEY` | yes (stdio) | — | Your `snc_…` key from the dashboard |
| `SUNUCU_API_BASE` | no | `https://api.sunucu.com` | Override for staging/dev |
| `SUNUCU_TELEMETRY` | no | off | `1` lets the local server report tool name, outcome and timing (never arguments or results) |

## Tools

115 tools, each gated by your key's scopes — your AI app is shown only the ones your key or sign-in can use:

- **account** — `sunucu_get_account`
- **servers** — list / get / live stats / usage history (1h/24h/7d) / snapshots / IPs+reverse-DNS / plan-options; rename, power, snapshot create/delete, set/clear PTR (`servers:write`); buy an add-on, change-plan/resize (`servers:write` + `orders:write`); open the console (`servers:console`, needs `confirm: true`); reinstall, snapshot revert, terminate (`servers:destroy`, with confirm + data-loss acknowledgement)
- **capacity pools** — catalogue / quote / list / get; create and resize (`orders:write`; each needs `confirm: true` and has a quoting tool beside it, so the amount you are shown is produced by the code that charges it); the pool's own IP block (list / assign); build free servers inside a pool; terminate (`servers:destroy`, with a typed-label guard)
- **hosting** — list / get; set / verify / remove custom domain (`hosting:write`)
- **hosting DNS** — zone + default-record preview (`hosting:read`); add / update / delete records, switch our mail records off/on, restore defaults (`hosting:manage`; add, delete and mail-off need `confirm: true`)
- **hosting-panel** — site stats, visitor statistics, logs, PHP, cron, databases, backups, files (read / write / delete / mkdir / rename), git deploy (connect, pull, deploy-on-push), password-protected directories, certificate retry, site-firewall and SSH-terminal access (`hosting:manage`, opt-in)
- **mail** — setup DNS + list mail domains / mailboxes / aliases (`mail:read`); add/remove domains, create/delete mailboxes + aliases, reset mailbox password (`mail:write`)
- **domains** — list / get; update auto-renew / lock / WHOIS / nameservers (`domains:write`)
- **billing** — invoices, wallet, transactions (`billing:read`)
- **tickets** — list / get; open / reply / close (`tickets:write`)
- **webhooks** — event catalogue / list / get / deliveries; create / update / delete / rotate-secret / redeliver (`webhooks:write`)

Every tool carries MCP annotations (read-only / changes something / removes or
replaces something), so your AI app can run reads without asking and warn you
before a change. Before anything is removed, replaced, interrupted or paid for,
the local `npx` server asks **you** directly in apps that can show a question,
and sends nothing if you decline; elsewhere `confirm: true` stays the guard.
Logs, visitor statistics, site files, the git status, support tickets and webhook deliveries are returned as
data behind a notice — the assistant reports that text, it does not act on it.

Destructive operations require the opt-in `servers:destroy` scope on the key
(not granted by default). So do paid orders (`orders:write`) and the server
console (`servers:console`). Snapshot-create, reinstall and ticket-create carry an
automatic `Idempotency-Key` so a retried LLM call can't act twice.

## Usage statistics

The hosted endpoint (`api.sunucu.com/mcp`) records which tool was called, whether it
succeeded and how long it took — never the arguments or the result. The local
`npx` server sends nothing unless you set `SUNUCU_TELEMETRY=1`.

## Docs

Full API reference, scopes and changelog: **https://sunucu.com/developers**

## License

MIT
