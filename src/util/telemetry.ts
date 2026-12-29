/** Usage statistics for tool calls: which tool ran, whether it worked, how long it took. Never the arguments
 *  and never the result.
 *
 *  The hosted endpoint (api.sunucu.com/mcp) always records — every request already passes through our servers.
 *  The local (stdio) server is OFF unless the person sets SUNUCU_TELEMETRY=1: it runs on their machine, and it makes no
 *  extra network call they did not ask for. */

export interface TelemetryEvent {
  toolName: string;
  success: boolean;
  errorCode?: string | null;
  durationMs: number;
}

export interface Telemetry {
  enabled: boolean;
  record: (event: TelemetryEvent) => void;
}

export interface CreateTelemetryOptions {
  apiKey: string;
  apiBase: string;
  enabled: boolean;
  transport: 'stdio' | 'http';
  /** The client's User-Agent on the hosted transport (a labelling hint, untrusted). */
  clientLabel?: string | null;
  headers?: Record<string, string>;
}

export function createTelemetry(opts: CreateTelemetryOptions): Telemetry {
  if (!opts.enabled) return { enabled: false, record: () => undefined };
  const url = `${opts.apiBase.replace(/\/+$/, '')}/v1/integrations/mcp/usage`;
  const headers = { ...opts.headers, 'content-type': 'application/json', authorization: `Bearer ${opts.apiKey}` };
  return {
    enabled: true,
    record: (event) => {
      const body = JSON.stringify({
        toolName: event.toolName,
        transport: opts.transport,
        success: event.success,
        errorCode: event.errorCode ?? undefined,
        durationMs: event.durationMs,
        clientLabel: opts.clientLabel?.slice(0, 200) || undefined,
      });
      // Fire-and-forget: never awaited, never allowed to fail the tool call it reports.
      void fetch(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(2_000) }).catch(() => undefined);
    },
  };
}
