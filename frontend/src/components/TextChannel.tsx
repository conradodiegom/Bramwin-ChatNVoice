import { type FormEvent, useEffect, useRef, useState } from "react";
import type {
  ChatMessage,
  ClientWsMessage,
  ServerWsMessage,
} from "../../../shared/types";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:3001/ws";

interface TextChannelProps {
  nickname: string;
}

export function TextChannel({ nickname }: TextChannelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let isUnmounted = false;
    let reconnectTimer: number | undefined;

    function connect() {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setError(null);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as ServerWsMessage;

          if (data.type === "chat:history") {
            setMessages(data.messages);
          } else if (data.type === "chat:new") {
            setMessages((prev) => [...prev, data.message]);
          } else if (data.type === "error") {
            setError(data.message);
          }
        } catch {
          setError("Erro ao ler mensagem do servidor.");
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (!isUnmounted) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    }

    connect();

    return () => {
      isUnmounted = true;
      window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const content = input.trim();
    const ws = wsRef.current;

    if (!content || !ws || ws.readyState !== WebSocket.OPEN) return;

    const payload: ClientWsMessage = {
      type: "chat:send",
      author: nickname,
      content,
    };

    ws.send(JSON.stringify(payload));
    setInput("");
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#1e1f22] px-4">
        <div className="flex items-center gap-2">
          <span className="text-xl font-semibold text-zinc-400">#</span>
          <h2 className="font-semibold text-white">geral</h2>
        </div>

        <span
          className={`flex items-center gap-1.5 text-xs ${
            isConnected ? "text-emerald-400" : "text-amber-400"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isConnected ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          {isConnected ? "Conectado" : "Reconectando..."}
        </span>
      </header>

      {error && (
        <div className="bg-red-500/20 px-4 py-2 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-zinc-400">
            Nenhuma mensagem ainda. Envie a primeira em #geral!
          </p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold uppercase text-white">
                {msg.author.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-medium text-white">{msg.author}</span>
                  <span className="text-xs text-zinc-400">
                    {new Date(msg.createdAt).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-zinc-200">
                  {msg.content}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 p-4 pt-2">
        <div className="flex gap-2 rounded-lg bg-[#383a40] px-3 py-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isConnected
                ? "Conversar em #geral"
                : "Aguardando conexão com o servidor..."
            }
            disabled={!isConnected}
            className="flex-1 bg-transparent text-sm text-white placeholder-zinc-400 outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!isConnected || !input.trim()}
            className="rounded bg-indigo-500 px-3 py-1 text-xs font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Enviar
          </button>
        </div>
      </form>
    </div>
  );
}
