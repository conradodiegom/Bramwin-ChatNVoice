import type { ServerWebSocket } from "bun";
import { Hono } from "hono";
import { createBunWebSocket } from "hono/bun";
import { cors } from "hono/cors";
import type { WSContext } from "hono/ws";
import type {
  ClientWsMessage,
  ServerWsMessage,
  VoiceTokenRequest,
  VoiceTokenResponse,
} from "../../shared/types";
import { getRecentMessages, saveMessage } from "./db";
import { createVoiceToken, LIVEKIT_URL, VOICE_ROOM_NAME } from "./livekit";

const PORT = Number(process.env.PORT ?? 3001);

const app = new Hono();
const { upgradeWebSocket, websocket } = createBunWebSocket<ServerWebSocket>();

// Mantém todas as conexões WebSocket ativas para broadcast simples
const connectedClients = new Set<WSContext<ServerWebSocket>>();

function sendWs(ws: WSContext<ServerWebSocket>, payload: ServerWsMessage) {
  ws.send(JSON.stringify(payload));
}

function broadcast(payload: ServerWsMessage) {
  const serialized = JSON.stringify(payload);
  for (const client of connectedClients) {
    client.send(serialized);
  }
}

app.use("/api/*", cors());

app.get("/api/health", (c) => c.json({ ok: true }));

app.post("/api/token", async (c) => {
  const body = await c.req
    .json<Partial<VoiceTokenRequest>>()
    .catch((): Partial<VoiceTokenRequest> => ({}));
  const nickname = body.nickname?.trim();

  if (!nickname) {
    return c.json({ error: "Nickname é obrigatório." }, 400);
  }

  const token = await createVoiceToken(nickname);
  const response: VoiceTokenResponse = {
    token,
    url: LIVEKIT_URL,
    roomName: VOICE_ROOM_NAME,
  };

  return c.json(response);
});

app.get(
  "/ws",
  upgradeWebSocket(() => ({
    onOpen(_event, ws) {
      connectedClients.add(ws);
      sendWs(ws, {
        type: "chat:history",
        messages: getRecentMessages(50),
      });
    },

    onMessage(event, ws) {
      try {
        const raw = typeof event.data === "string" ? event.data : "";
        const data = JSON.parse(raw) as Partial<ClientWsMessage>;

        if (data.type !== "chat:send") {
          sendWs(ws, { type: "error", message: "Tipo de mensagem inválido." });
          return;
        }

        const author = data.author?.trim();
        const content = data.content?.trim();

        if (!author || !content) {
          sendWs(ws, {
            type: "error",
            message: "Autor e conteúdo são obrigatórios.",
          });
          return;
        }

        const saved = saveMessage(author.slice(0, 32), content.slice(0, 2000));
        broadcast({ type: "chat:new", message: saved });
      } catch {
        sendWs(ws, { type: "error", message: "Payload JSON inválido." });
      }
    },

    onClose(_event, ws) {
      connectedClients.delete(ws);
    },
  }))
);

Bun.serve({
  port: PORT,
  fetch: app.fetch,
  websocket,
});

console.log(`Backend rodando em http://localhost:${PORT}`);
