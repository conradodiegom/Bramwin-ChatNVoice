# Arquitetura do Bramwin (MVP de Estudo)

Este projeto é um clone mínimo e self-hosted do Discord com 1 canal de texto (`#geral`) e 1 canal de voz (`Voz Geral`), estruturado para ser direto de ler e estudar.

## Estrutura de Pastas e Papel de Cada Arquivo

```text
.
├── docker-compose.yml            # Sobe apenas o livekit-server em modo --dev
├── ARCHITECTURE.md               # Este documento
├── shared/
│   └── types.ts                  # Contratos TypeScript compartilhados (WebSocket + Token)
├── backend/
│   ├── package.json              # Dependências Bun, Hono e livekit-server-sdk
│   ├── tsconfig.json             # Configuração TypeScript do backend
│   └── src/
│       ├── db.ts                 # Conexão bun:sqlite, tabela única `messages`, insert e últimas 50
│       ├── livekit.ts            # Geração de JWT do LiveKit com chaves locais fixas (--dev)
│       └── index.ts              # Servidor Hono + WebSocket nativo do Bun + POST /api/token
└── frontend/
    ├── index.html                # Página raiz do Vite
    ├── package.json              # Dependências React, Vite, Tailwind CSS e livekit-client
    ├── tsconfig.json             # Configuração TypeScript do frontend
    ├── vite.config.ts            # Configuração do Vite e plugin Tailwind
    └── src/
        ├── main.tsx              # Ponto de entrada React
        ├── index.css             # Importação do Tailwind CSS
        ├── App.tsx               # Estado do nickname (localStorage), barra lateral e alternância de canais
        └── components/
            ├── NicknameScreen.tsx # Tela inicial simples que pede apenas o nickname
            ├── TextChannel.tsx    # Cliente WebSocket do canal #geral
            └── VoiceChannel.tsx   # Cliente LiveKit da sala Voz Geral (entrar, sair, mutar, participantes)
```

---

## Fluxo de Dados — Chat de Texto (`#geral`)

1. Ao abrir o app com um nickname salvo no `localStorage`, o componente `TextChannel` abre uma conexão WebSocket para `ws://localhost:3001/ws`.
2. No backend (`backend/src/index.ts`), o evento `onOpen` registra o socket no `Set` `connectedClients`, busca as últimas 50 mensagens em `backend/src/db.ts` (`getRecentMessages(50)`) e envia um evento `chat:history` somente para esse cliente.
3. Quando o usuário envia uma mensagem, o frontend manda `{ type: "chat:send", author, content }` (tipado em `shared/types.ts`).
4. O backend valida os campos, grava a linha na tabela `messages` do SQLite (`chat.sqlite`) com `saveMessage` e faz broadcast de `{ type: "chat:new", message }` para todos os clientes conectados.
5. Cada aba/navegador recebe o `chat:new` e adiciona a mensagem na lista em tempo real.

```text
[Frontend: TextChannel]
   │  1. Conecta em ws://localhost:3001/ws
   │◄─ 2. Recebe { type: "chat:history", messages[<=50] } do SQLite
   │
   │  3. Envia { type: "chat:send", author, content }
   ▼
[Backend: Hono + Bun WebSocket] ──► [SQLite: tabela messages]
   │
   │  4. Broadcast { type: "chat:new", message } para todos os clientes
   ▼
[Todos os Frontends conectados]
```

---

## Fluxo de Dados — Sala de Voz (`Voz Geral`)

1. O usuário clica em **Entrar na chamada** dentro de `VoiceChannel`.
2. O frontend faz `POST http://localhost:3001/api/token` enviando `{ nickname }`.
3. O backend (`backend/src/livekit.ts`) usa `livekit-server-sdk` com as chaves fixas de desenvolvimento (`devkey` / `secret`) para assinar um token JWT concedendo permissão de entrada, publicação e assinatura na sala fixa `voz-geral`.
4. O frontend recebe `{ token, url, roomName }` e conecta diretamente ao servidor LiveKit (`ws://localhost:7880`) via `livekit-client` (`new Room().connect(url, token)`).
5. O LiveKit gerencia toda a sinalização e mídia WebRTC entre os participantes:
   - O áudio local é publicado/mutado com `room.localParticipant.setMicrophoneEnabled(...)`.
   - Tracks de áudio remotos (`RoomEvent.TrackSubscribed`) são anexados dinamicamente como elementos `<audio>`.
   - Eventos da sala (`ParticipantConnected`, `ParticipantDisconnected`, `TrackMuted`, `TrackUnmuted`, `ActiveSpeakersChanged`) atualizam a lista de quem está na chamada.
6. Como `TextChannel` e `VoiceChannel` permanecem montados em `App.tsx`, você pode alternar para `#geral` para conversar por texto sem desconectar da call de voz.

```text
[Frontend: VoiceChannel]
   │  1. POST /api/token { nickname }
   ▼
[Backend: Hono + livekit-server-sdk]
   │  2. Retorna { token (JWT), url: "ws://localhost:7880", roomName: "voz-geral" }
   ▼
[Frontend: livekit-client] ◄═══ WebSocket + WebRTC (áudio) ═══► [Docker: livekit-server --dev]
```

---

## Como Rodar Localmente

1. **Subir o LiveKit (Docker):**
   ```bash
   docker compose up -d
   ```
2. **Instalar e rodar o Backend (Bun):**
   ```bash
   cd backend
   bun install
   bun run dev
   ```
3. **Instalar e rodar o Frontend (Vite):**
   ```bash
   cd frontend
   bun install
   bun run dev
   ```
4. Acesse `http://localhost:5173` em duas abas diferentes com nicknames distintos para testar o chat em tempo real e a sala de voz.
