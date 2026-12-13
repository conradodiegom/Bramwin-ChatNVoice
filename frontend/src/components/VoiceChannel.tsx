import {
  type Participant,
  type RemoteTrack,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";
import { useEffect, useRef, useState } from "react";
import type {
  VoiceTokenRequest,
  VoiceTokenResponse,
} from "../../../shared/types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export interface VoiceParticipantView {
  identity: string;
  name: string;
  isLocal: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
}

interface VoiceChannelProps {
  nickname: string;
  onVoiceStateChange: (
    connected: boolean,
    participants: VoiceParticipantView[]
  ) => void;
}

function mapParticipants(room: Room): VoiceParticipantView[] {
  const all: Participant[] = [
    room.localParticipant,
    ...Array.from(room.remoteParticipants.values()),
  ];

  return all.map((p) => ({
    identity: p.identity,
    name: p.name || p.identity,
    isLocal: p.isLocal,
    isMuted: !p.isMicrophoneEnabled,
    isSpeaking: p.isSpeaking,
  }));
}

export function VoiceChannel({
  nickname,
  onVoiceStateChange,
}: VoiceChannelProps) {
  const [status, setStatus] = useState<
    "disconnected" | "connecting" | "connected"
  >("disconnected");
  const [isMuted, setIsMuted] = useState(false);
  const [participants, setParticipants] = useState<VoiceParticipantView[]>([]);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  function syncParticipants(room: Room | null) {
    const list = room ? mapParticipants(room) : [];
    setParticipants(list);
    onVoiceStateChange(Boolean(room), list);
  }

  function clearAudioElements() {
    if (audioContainerRef.current) {
      audioContainerRef.current.innerHTML = "";
    }
  }

  function attachAudioTrack(track: RemoteTrack) {
    if (track.kind !== Track.Kind.Audio) return;
    const element = track.attach();
    audioContainerRef.current?.appendChild(element);
  }

  async function joinCall() {
    if (status !== "disconnected") return;

    setStatus("connecting");
    setError(null);

    try {
      const payload: VoiceTokenRequest = { nickname };
      const res = await fetch(`${API_URL}/api/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Erro ao solicitar token do LiveKit.");
      }

      const data = (await res.json()) as VoiceTokenResponse;
      const room = new Room();
      roomRef.current = room;

      const refresh = () => syncParticipants(room);

      room.on(RoomEvent.ParticipantConnected, refresh);
      room.on(RoomEvent.ParticipantDisconnected, refresh);
      room.on(RoomEvent.TrackMuted, refresh);
      room.on(RoomEvent.TrackUnmuted, refresh);
      room.on(RoomEvent.LocalTrackPublished, refresh);
      room.on(RoomEvent.LocalTrackUnpublished, refresh);
      room.on(RoomEvent.ActiveSpeakersChanged, refresh);

      room.on(RoomEvent.TrackSubscribed, (track) => {
        attachAudioTrack(track);
        refresh();
      });

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach().forEach((el) => el.remove());
        refresh();
      });

      room.on(RoomEvent.Disconnected, () => {
        clearAudioElements();
        roomRef.current = null;
        setStatus("disconnected");
        setIsMuted(false);
        syncParticipants(null);
      });

      await room.connect(data.url, data.token);

      // Tenta ativar o microfone ao entrar; se não houver permissão/dispositivo, entra mutado
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        setIsMuted(false);
      } catch {
        setIsMuted(true);
        setError(
          "Conectado sem microfone (verifique a permissão de áudio do navegador)."
        );
      }

      setStatus("connected");
      syncParticipants(room);
    } catch (err) {
      roomRef.current?.disconnect();
      roomRef.current = null;
      setStatus("disconnected");
      syncParticipants(null);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível conectar à sala de voz."
      );
    }
  }

  async function toggleMute() {
    const room = roomRef.current;
    if (!room) return;

    const enableMic = isMuted;
    try {
      await room.localParticipant.setMicrophoneEnabled(enableMic);
      setIsMuted(!enableMic);
      setError(null);
      syncParticipants(room);
    } catch {
      setError("Não foi possível alterar o estado do microfone.");
    }
  }

  async function leaveCall() {
    const room = roomRef.current;
    if (!room) return;
    await room.disconnect();
  }

  useEffect(() => {
    return () => {
      roomRef.current?.disconnect();
      clearAudioElements();
    };
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#1e1f22] px-4">
        <div className="flex items-center gap-2">
          <span className="text-lg text-zinc-400">🔊</span>
          <h2 className="font-semibold text-white">Voz Geral</h2>
        </div>

        <span className="text-xs text-zinc-400">
          {status === "connected"
            ? `${participants.length} na sala`
            : status === "connecting"
              ? "Conectando..."
              : "Desconectado"}
        </span>
      </header>

      {error && (
        <div className="bg-amber-500/20 px-4 py-2 text-xs text-amber-200">
          {error}
        </div>
      )}

      {/* Elemento oculto onde os players <audio> remotos do LiveKit são anexados */}
      <div ref={audioContainerRef} className="hidden" />

      <div className="flex flex-1 flex-col items-center justify-center p-6">
        {status !== "connected" ? (
          <div className="text-center">
            <p className="text-base font-medium text-white">Voz Geral</p>
            <p className="mt-1 text-sm text-zinc-400">
              Clique abaixo para entrar na chamada de voz via LiveKit.
            </p>
            <button
              type="button"
              onClick={joinCall}
              disabled={status === "connecting"}
              className="mt-5 rounded-md bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {status === "connecting"
                ? "Conectando..."
                : "Entrar na chamada"}
            </button>
          </div>
        ) : (
          <div className="flex w-full max-w-2xl flex-col items-center gap-6">
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              {participants.map((p) => (
                <div
                  key={p.identity}
                  className={`flex items-center justify-between rounded-lg bg-[#2b2d31] p-4 ring-2 transition ${
                    p.isSpeaking ? "ring-emerald-500" : "ring-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold uppercase text-white">
                      {p.name.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {p.name}{" "}
                        {p.isLocal && (
                          <span className="text-xs text-zinc-400">(você)</span>
                        )}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {p.isMuted
                          ? "Microfone mutado"
                          : p.isSpeaking
                            ? "Falando..."
                            : "Microfone ativo"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      p.isMuted
                        ? "bg-red-500/20 text-red-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {p.isMuted ? "Mutado" : "Ativo"}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                className={`rounded-md px-4 py-2 text-sm font-medium text-white transition ${
                  isMuted
                    ? "bg-amber-600 hover:bg-amber-500"
                    : "bg-[#383a40] hover:bg-[#45474f]"
                }`}
              >
                {isMuted ? "Desmutar microfone" : "Mutar microfone"}
              </button>

              <button
                type="button"
                onClick={leaveCall}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500"
              >
                Sair da chamada
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
