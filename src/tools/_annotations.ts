// One table for every tool: what a client may run without asking, what it must show the person first.
// MCP clients read these hints to auto-approve reads and to warn before a change; this server also uses them to
// ask the person directly (elicitation) before anything destructive or paid — see _register.ts.
// test/annotations.test.* fails when a registered tool is missing here or a name here is not registered.

export interface ToolAnnotation {
  readOnlyHint: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint: boolean;
}

/** Reads. */
const RO: ToolAnnotation = { readOnlyHint: true, openWorldHint: false };
/** Changes nothing, but shows a password or a secret address: never run without asking. */
const SECRET: ToolAnnotation = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false };
/** Adds a way out of the account: copies of events or of mail go to an address outside, a name points somewhere else. */
const SEND_OUT: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true };
/** Adds something; nothing existing is replaced or removed. */
const ADD: ToolAnnotation = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
/** Adds something and reaches outside the account (support staff, a remote endpoint, a certificate authority). */
const ADD_WORLD: ToolAnnotation = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true };
/** Sets a value that is easy to set back; repeating the call changes nothing more. */
const SET: ToolAnnotation = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false };
/** Replaces or removes something; repeating the call changes nothing more. */
const CHANGE: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };
/** Replaces, removes or interrupts something, and every call does it again. */
const CHANGE_ONCE: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };
/** Replaces site files from a repository outside the account. */
const CHANGE_WORLD: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true };
/** Spends the account balance (or sets up automatic charging). */
const PAY: ToolAnnotation = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

const of = (a: ToolAnnotation, names: string[]): Record<string, ToolAnnotation> => Object.fromEntries(names.map((n) => [n, a]));

export const TOOL_ANNOTATIONS: Record<string, ToolAnnotation> = {
  ...of(RO, [
    'sunucu_get_account', 'sunucu_list_invoices', 'sunucu_get_invoice', 'sunucu_get_wallet',
    'sunucu_list_wallet_transactions', 'sunucu_list_domains', 'sunucu_get_domain', 'sunucu_get_hosting_dns',
    'sunucu_get_hosting_dns_defaults', 'sunucu_hosting_stats', 'sunucu_hosting_logs', 'sunucu_hosting_get_cron',
    'sunucu_hosting_list_databases', 'sunucu_hosting_list_backups', 'sunucu_hosting_list_files',
    'sunucu_hosting_read_file', 'sunucu_hosting_list_protected_dirs', 'sunucu_hosting_waf_status',
    'sunucu_hosting_waf_access', 'sunucu_hosting_ssh_access', 'sunucu_hosting_git_status',
    'sunucu_hosting_git_deploy_key', 'sunucu_hosting_visitor_stats',
    'sunucu_list_hosting', 'sunucu_get_hosting', 'sunucu_mail_setup', 'sunucu_list_mail_domains',
    'sunucu_list_domain_mailboxes', 'sunucu_list_domain_aliases', 'sunucu_list_mailboxes',
    'sunucu_list_pool_products', 'sunucu_quote_pool', 'sunucu_list_pools', 'sunucu_get_pool',
    'sunucu_quote_pool_resize', 'sunucu_list_pool_ips', 'sunucu_list_servers', 'sunucu_get_server',
    'sunucu_get_server_stats', 'sunucu_list_snapshots', 'sunucu_list_server_ips', 'sunucu_list_plan_options',
    'sunucu_get_server_stats_history', 'sunucu_list_addons', 'sunucu_list_tickets', 'sunucu_get_ticket',
    'sunucu_list_webhook_events', 'sunucu_list_webhooks', 'sunucu_get_webhook', 'sunucu_list_webhook_deliveries',
  ]),
  ...of(SECRET, [
    'sunucu_hosting_git_webhook', 'sunucu_server_sso',
  ]),
  ...of(SEND_OUT, [
    'sunucu_create_webhook', 'sunucu_update_webhook', 'sunucu_create_alias', 'sunucu_add_hosting_dns_record',
  ]),
  ...of(ADD, [
    'sunucu_hosting_add_database', 'sunucu_hosting_create_backup',
    'sunucu_hosting_make_dir', 'sunucu_hosting_enable_git_webhook', 'sunucu_add_mail_domain',
    'sunucu_create_mailbox', 'sunucu_create_pool_server', 'sunucu_create_snapshot',
  ]),
  ...of(ADD_WORLD, [
    'sunucu_hosting_request_waf_access', 'sunucu_hosting_request_ssh_access', 'sunucu_open_ticket',
    'sunucu_reply_ticket', 'sunucu_redeliver_webhook', 'sunucu_hosting_retry_ssl',
    'sunucu_verify_hosting_custom_domain',
  ]),
  ...of(SET, [
    'sunucu_rename_server', 'sunucu_close_ticket',
  ]),
  ...of(CHANGE, [
    'sunucu_hosting_protect_dir', 'sunucu_set_hosting_custom_domain',
    'sunucu_update_hosting_dns_record', 'sunucu_delete_hosting_dns_record', 'sunucu_set_hosting_dns_mail',
    'sunucu_reset_hosting_dns', 'sunucu_hosting_set_php', 'sunucu_hosting_set_cron',
    'sunucu_hosting_remove_database', 'sunucu_hosting_delete_backup', 'sunucu_hosting_write_file',
    'sunucu_hosting_delete_file', 'sunucu_hosting_unprotect_dir', 'sunucu_hosting_disable_git_webhook',
    'sunucu_hosting_git_disconnect', 'sunucu_remove_hosting_custom_domain', 'sunucu_delete_mail_domain',
    'sunucu_reset_mailbox_password', 'sunucu_delete_mailbox', 'sunucu_delete_alias', 'sunucu_remove_addon',
    'sunucu_delete_snapshot', 'sunucu_set_server_ptr', 'sunucu_delete_server_ptr', 'sunucu_delete_webhook',
    'sunucu_update_domain', 'sunucu_terminate_pool', 'sunucu_terminate_server',
  ]),
  ...of(CHANGE_ONCE, [
    'sunucu_hosting_restore_backup', 'sunucu_hosting_rename_file', 'sunucu_power_server', 'sunucu_reinstall_server',
    'sunucu_revert_snapshot', 'sunucu_rotate_webhook_secret', 'sunucu_assign_pool_ips',
  ]),
  ...of(CHANGE_WORLD, [
    'sunucu_hosting_git_deploy', 'sunucu_hosting_git_pull',
  ]),
  ...of(PAY, [
    'sunucu_create_pool', 'sunucu_resize_pool', 'sunucu_change_plan', 'sunucu_purchase_addon',
    'sunucu_set_auto_recharge',
  ]),
};

/** Tools that spend the balance — the person is told so when asked to confirm. */
export const MONEY_TOOLS: ReadonlySet<string> = new Set([
  'sunucu_create_pool', 'sunucu_resize_pool', 'sunucu_change_plan', 'sunucu_purchase_addon',
  'sunucu_set_auto_recharge',
]);

/** Tools that show a password or a secret address. */
export const SECRET_TOOLS: ReadonlySet<string> = new Set([
  'sunucu_hosting_git_webhook', 'sunucu_server_sso',
]);

/** Tools whose result carries text written by other people or programs (visitors, logs, files, replies from a
 *  remote endpoint, a support conversation). Returned behind a notice and without a structured copy, so an
 *  instruction hidden in that text is never acted on. */
export const UNTRUSTED_TOOLS: ReadonlySet<string> = new Set([
  'sunucu_hosting_logs', 'sunucu_hosting_visitor_stats', 'sunucu_hosting_read_file', 'sunucu_hosting_list_files',
  'sunucu_hosting_git_status', 'sunucu_list_tickets', 'sunucu_get_ticket', 'sunucu_list_webhook_deliveries',
]);
