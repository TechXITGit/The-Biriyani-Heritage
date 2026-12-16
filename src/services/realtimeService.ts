import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseDirectConfigured } from '@/lib/supabaseClient';

type RealtimeCallback = (payload: Record<string, unknown>) => void;

interface SubscriptionOptions {
  table: 'orders' | 'outlet_product_availability' | 'notifications';
  filter?: string;
  accessToken?: string | null;
  onChange: RealtimeCallback;
}

/**
 * Lightweight dependency-free Supabase Realtime client over standard WebSocket
 * (Phoenix v1 JSON protocol) that forwards the caller's JWT for RLS-enforced filtering.
 */
export function subscribeToRealtimeTable({
  table,
  filter,
  accessToken,
  onChange,
}: SubscriptionOptions): () => void {
  if (!isSupabaseDirectConfigured() || typeof WebSocket === 'undefined') {
    return () => {};
  }

  const wsBase = SUPABASE_URL.replace(/^http/i, 'ws');
  const url = `${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_ANON_KEY)}&vsn=1.0.0`;
  const topic = `realtime:public:${table}${filter ? `:${filter}` : ''}`;

  let socket: WebSocket | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let refCounter = 1;
  let closed = false;

  try {
    socket = new WebSocket(url);

    socket.onopen = () => {
      if (!socket || closed) return;
      socket.send(
        JSON.stringify({
          topic,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: '' },
              postgres_changes: [
                {
                  event: '*',
                  schema: 'public',
                  table,
                  ...(filter ? { filter } : {}),
                },
              ],
            },
            ...(accessToken ? { access_token: accessToken } : {}),
          },
          ref: String(refCounter++),
        })
      );

      heartbeat = setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              topic: 'phoenix',
              event: 'heartbeat',
              payload: {},
              ref: String(refCounter++),
            })
          );
        }
      }, 25000);
    };

    socket.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data || '{}')) as {
          event?: string;
          payload?: { data?: Record<string, unknown> } & Record<string, unknown>;
        };
        if (msg.event === 'postgres_changes' && msg.payload) {
          onChange(msg.payload.data || msg.payload);
        }
      } catch {
        // ignore malformed frames
      }
    };
  } catch {
    // Graceful silent noop — callers also pair with interval/focus API refreshes
  }

  return () => {
    closed = true;
    if (heartbeat) clearInterval(heartbeat);
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      try {
        socket.close();
      } catch {}
    }
  };
}
