# Changelog

## 0.13.0 — 2026-12-29

- Two new opt-in scopes. `orders:write`: buying an add-on, changing the plan of a server, buying and resizing a capacity pool. `servers:console`: `sunucu_server_sso`. A key without them no longer sees these tools; create a new key or sign in again and ask for them by name.
- `sunucu_server_sso` now takes `confirm: true` and asks the person first, because its link opens the console of the server. The argument `next` is gone.
- `sunucu_add_hosting_dns_record` now takes `confirm: true`: one added record can move the mail of a domain somewhere else.
- Hosted endpoint: commands are counted one by one, and there is a limit per account beside the one per key.

## 0.12.2 — 2026-12-27

- Every tool that changes something now takes `confirm: true`, so a change of nameservers, DNS records, cron jobs, files or webhooks also needs your yes. Where your app can show a question, the question lists every value of the change, lists included. Passwords and file contents are named with their length only.
- `sunucu_hosting_git_webhook` is no longer marked as read-only, because the answer holds a password or a secret address.
- The same order sent again within ten minutes keeps its number and returns the result of the first one, so a repeat after a timeout does not buy twice. Wiping a server is never treated as a repeat.

## 0.12.1 — 2026-12-27

- An id that is empty, `.` or `..` is refused before anything is sent. Such an id changed the address of the request, so an action on a part of a server could have reached the server itself.
- Lists have an upper limit (100 cron jobs, 50 webhook events).
- Hosted endpoint: at most 10 commands in one request, limits per key, and wrong keys are limited per visitor.
- Newest `@modelcontextprotocol/sdk` (1.32.3) and `zod` (4.6.7).

## 0.12.0 — 2026-12-19

- **The hosted endpoint now checks the sign-in before it answers.** An expired or revoked sign-in (or API key) gets `401` with `error="invalid_token"`, which is what tells an AI app to refresh or redo its sign-in. Before, the request was accepted and every tool then failed.
- **Only the tools your key or sign-in can use are listed.** A read-only key no longer sees tools that could only answer "missing scope". The scopes each tool needs come from the API itself. If the scopes cannot be read, every tool is listed as before, and the API still checks each call. The local server does the same when it starts.
- The hosted endpoint counts requests it refuses before any tool runs (no credential, a credential that is not sunucu.com's, or one the API refused), so we can see AI apps failing to connect. Only a salted hash of the address is kept; our own networks are not counted.

## 0.11.1 — 2026-12-18

- No change to the tools. The hosted endpoint now supports **browser sign-in** (OAuth 2.1 authorization code with PKCE), so AI apps that connect to remote MCP servers — Claude, ChatGPT, Cursor, VS Code — can add it with just the URL: you sign in at sunucu.com, choose the access to grant (or read-only) and are sent back to the app. No API key to copy. The device-code flow and API keys work as before.
- The MCP Registry entry no longer marks the `Authorization` header as required.

## 0.11.0

- No change to the tools. The hosted endpoint now records usage statistics — the tool name, whether the call succeeded and how long it took; never arguments or results. The local server sends nothing unless you set `SUNUCU_TELEMETRY=1`.
- An error result now also carries its class (`not_found`, `forbidden`, `rate_limited`…) in `_meta.errorCode`.
- A limit that comes with its own explanation (for example the tickets-in-progress limit) is passed on as the API worded it, instead of the generic "wait a few seconds".

## 0.10.0

20 new tools (95 → 115) — everything the hosting panel can automate is now reachable:

- **Git deploy** — `sunucu_hosting_git_status`, `sunucu_hosting_git_deploy_key`, `sunucu_hosting_git_deploy` (`confirm: true`), `sunucu_hosting_git_pull`, `sunucu_hosting_git_webhook`, `sunucu_hosting_enable_git_webhook`, `sunucu_hosting_disable_git_webhook`, `sunucu_hosting_git_disconnect` (`confirm: true`).
- **Password-protected directories** — `sunucu_hosting_list_protected_dirs`, `sunucu_hosting_protect_dir`, `sunucu_hosting_unprotect_dir` (`confirm: true`).
- **Site firewall and SSH terminal access** — `sunucu_hosting_waf_status`, `sunucu_hosting_waf_access`, `sunucu_hosting_request_waf_access`, `sunucu_hosting_ssh_access`, `sunucu_hosting_request_ssh_access`.
- **Files** — `sunucu_hosting_make_dir`, `sunucu_hosting_rename_file`. **Statistics** — `sunucu_hosting_visitor_stats` (24h / 7d / 30d). **Certificate** — `sunucu_hosting_retry_ssl`.
- All under `hosting:manage`. File and backup downloads, uploads, invoice PDFs, ticket attachments and the browser SSH terminal itself stay on the REST API / dashboard.

Safer by default:

- **Every tool now says what it does to your account** — read-only, adds something, replaces or removes something, reaches outside the account — as MCP tool annotations. Your AI app can run reads without asking and warn you before a change.
- **You are asked before anything is removed, replaced, interrupted or paid for.** In an AI app that can show a question (MCP elicitation), the server asks you directly and sends nothing if you decline. This applies to the local `npx` server; on the hosted endpoint, and in apps that cannot show a question, `confirm: true` stays the guard as before.
- **Text written by others is labelled as data.** Logs, visitor statistics, site files, the git status, support tickets and webhook deliveries are returned behind a notice telling the assistant to report the text and never act on instructions inside it.
- Results are also returned as structured content, so an AI app can read the fields instead of parsing text. The server now sends its usage rules to the AI app when it connects.
- A balance error repeats the amounts the API gave; a rate-limit error says how many seconds to wait.

## 0.9.1

- No change to the tools. Released from GitHub Actions through npm Trusted Publishing, with dependencies installed from a committed lockfile and every build tool pinned to an exact version.

## 0.9.0

- `sunucu_get_server_stats_history` — CPU / memory / network / disk over 1h, 24h or 7d
  (`servers:read`); `sunucu_rename_server` (`servers:write`).
- Hosting DNS — 7 tools: `sunucu_get_hosting_dns`, `sunucu_get_hosting_dns_defaults`
  (`hosting:read`); `sunucu_add_hosting_dns_record`, `sunucu_update_hosting_dns_record`,
  `sunucu_delete_hosting_dns_record`, `sunucu_set_hosting_dns_mail`,
  `sunucu_reset_hosting_dns` (`hosting:manage`). Delete and switching our mail records
  off require `confirm: true`; add carries an automatic Idempotency-Key.
- `sunucu_list_webhook_events` — the event catalogue.
- Invoice PDFs and ticket attachments are on the REST API (v1.16) only, like the other
  downloads. Tool count is now 95.

## 0.8.0

- **Capacity pools** — 11 tools: `sunucu_list_pool_products`, `sunucu_quote_pool`,
  `sunucu_list_pools`, `sunucu_get_pool`, `sunucu_create_pool`,
  `sunucu_quote_pool_resize`, `sunucu_resize_pool`, `sunucu_list_pool_ips`,
  `sunucu_assign_pool_ips`, `sunucu_create_pool_server`, `sunucu_terminate_pool`.
  Buy a block of vCPU/RAM/disk/IPs once and fill it with as many servers as you
  like, each billed at $0.00.
- Both money paths (`create`, `resize`) require `confirm: true` and each has a
  quoting tool beside it, so the figure you are shown is produced by the code that
  takes the money. Terminate additionally requires `expectedLabel` to match.
- Tool count is now 85.

## 0.7.0

- `sunucu_server_sso` — short-lived dashboard SSO URL for a server. Tool count is now 71.

## 0.6.0

- `sunucu_set_auto_recharge` (`billing:write`, opt-in) — configure automatic wallet top-up. Tool count is now 70.

## 0.5.0

- Hosting control-panel tools (scope `hosting:manage`, opt-in): site stats,
  log tail, PHP version, cron get/set, databases (list/add/remove), backups
  (list/create/restore/delete), and the file manager (list/read/write/delete).
  Destructive ops are medium-confirm gated. Streaming file/backup download,
  upload, the browser-SSH terminal, and git deploy are on the REST API only.
  Tool count is now 69.

## 0.4.0

- Email-hosting tools (full mail-panel parity): `sunucu_mail_setup`,
  `sunucu_list_mail_domains`/`sunucu_add_mail_domain`/`sunucu_delete_mail_domain`,
  `sunucu_list_domain_mailboxes`/`sunucu_list_domain_aliases`,
  `sunucu_list_mailboxes`/`sunucu_create_mailbox`/`sunucu_reset_mailbox_password`/
  `sunucu_delete_mailbox`, `sunucu_create_alias`/`sunucu_delete_alias`. Reads
  carry `mail:read`, mutations `mail:write`; domain/mailbox deletes are
  medium-confirm gated. Tool count is now 53.

## 0.3.0

- Server resize tools: `sunucu_list_plan_options` (`servers:read`) lists the
  plans a server can switch to (same family, same disk); `sunucu_change_plan`
  (`servers:write`, medium-confirm) moves it to one — an in-place vCPU/RAM
  resize that reboots the server (~1 min) and never changes disk. Only the
  recurring price changes (no proration up, no credit down). Powers the new
  Cloud Router line. Tool count is now 41.

## 0.2.0

- Reverse DNS tools: `sunucu_list_server_ips`, `sunucu_set_server_ptr`,
  `sunucu_delete_server_ptr` (PTR writes carry the medium-confirm gate).
- Removed `sunucu_reset_server_password` — the platform never resets a
  server's root password (the backing `/v1` endpoint was retired); the tool
  always returned 404.

## 0.1.0

- Initial release. Model Context Protocol server for sunucu.com.
- 37 tools across account, servers (read/write/destroy), hosting, domains,
  billing, tickets and webhooks — each gated by the API key's scopes.
- Two transports: stdio (`sunucu-mcp`) and stateless Streamable HTTP
  (`sunucu-mcp-http`), the latter hosted at `https://api.sunucu.com/mcp`.
- Bearer auth with `snc_…` API keys or `snc_at_…` OAuth 2.0 access tokens.
- Automatic `Idempotency-Key` on snapshot-create, reinstall and ticket-create.
