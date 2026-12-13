export interface ChatMessage {
  id: number;
  author: string;
  content: string;
  createdAt: string;
}

/** Mensagens enviadas do Frontend para o Backend via WebSocket */
export type ClientWsMessage = {
  type: "chat:send";
  author: string;
  content: string;
};

/** Mensagens enviadas do Backend para o Frontend via WebSocket */
export type ServerWsMessage =
  | {
      type: "chat:history";
      messages: ChatMessage[];
    }
  | {
      type: "chat:new";
      message: ChatMessage;
    }
  | {
      type: "error";
      message: string;
    };

export interface VoiceTokenRequest {
  nickname: string;
}

export interface VoiceTokenResponse {
  token: string;
  url: string;
  roomName: string;
}
