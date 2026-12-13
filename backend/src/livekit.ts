import { AccessToken } from "livekit-server-sdk";

// Chaves padrão do LiveKit em modo --dev (para facilitar testes em localhost)
export const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY ?? "devkey";
export const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET ?? "secret";
export const LIVEKIT_URL = process.env.LIVEKIT_URL ?? "wss://kelvorn.tail2a496f.ts.net:7880";
export const VOICE_ROOM_NAME = "voz-geral";

export async function createVoiceToken(nickname: string): Promise<string> {
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: nickname,
    name: nickname,
    ttl: "6h",
  });

  token.addGrant({
    roomJoin: true,
    room: VOICE_ROOM_NAME,
    canPublish: true,
    canSubscribe: true,
  });

  return await token.toJwt();
}
