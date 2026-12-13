import { useCallback, useState } from "react";
import { NicknameScreen } from "./components/NicknameScreen";
import { TextChannel } from "./components/TextChannel";
import {
  VoiceChannel,
  type VoiceParticipantView,
} from "./components/VoiceChannel";

const NICKNAME_STORAGE_KEY = "bramwin_nickname";

type ActiveChannel = "text" | "voice";

export default function App() {
  const [nickname, setNickname] = useState<string>(
    () => localStorage.getItem(NICKNAME_STORAGE_KEY)?.trim() ?? ""
  );
  const [activeChannel, setActiveChannel] = useState<ActiveChannel>("text");
  const [voiceConnected, setVoiceConnected] = useState(false);
  const [voiceParticipants, setVoiceParticipants] = useState<
    VoiceParticipantView[]
  >([]);

  const handleSaveNickname = (value: string) => {
    localStorage.setItem(NICKNAME_STORAGE_KEY, value);
    setNickname(value);
  };

  const handleResetNickname = () => {
    localStorage.removeItem(NICKNAME_STORAGE_KEY);
    setNickname("");
    setVoiceConnected(false);
    setVoiceParticipants([]);
  };

  const handleVoiceStateChange = useCallback(
    (connected: boolean, participants: VoiceParticipantView[]) => {
      setVoiceConnected(connected);
      setVoiceParticipants(participants);
    },
    []
  );

  if (!nickname) {
    return <NicknameScreen onSave={handleSaveNickname} />;
  }

  return (
    <div className="flex h-screen bg-[#313338] text-zinc-100">
      {/* Barra lateral fixa */}
      <aside className="flex w-64 shrink-0 flex-col bg-[#2b2d31]">
        <div className="flex h-12 items-center border-b border-[#1e1f22] px-4">
          <h1 className="font-bold tracking-tight text-white">Bramwin</h1>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          <div>
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Canal de Texto
            </p>
            <button
              type="button"
              onClick={() => setActiveChannel("text")}
              className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition ${
                activeChannel === "text"
                  ? "bg-[#404249] font-medium text-white"
                  : "text-zinc-400 hover:bg-[#35373c] hover:text-zinc-200"
              }`}
            >
              <span className="text-zinc-400">#</span>
              <span>geral</span>
            </button>
          </div>

          <div>
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Canal de Voz
            </p>
            <button
              type="button"
              onClick={() => setActiveChannel("voice")}
              className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm transition ${
                activeChannel === "voice"
                  ? "bg-[#404249] font-medium text-white"
                  : "text-zinc-400 hover:bg-[#35373c] hover:text-zinc-200"
              }`}
            >
              <span className="flex items-center gap-2">
                <span>🔊</span>
                <span>Voz Geral</span>
              </span>
              {voiceConnected && (
                <span
                  title="Conectado na call"
                  className="h-2 w-2 rounded-full bg-emerald-400"
                />
              )}
            </button>

            {voiceConnected && voiceParticipants.length > 0 && (
              <ul className="mt-1 space-y-1 pl-6">
                {voiceParticipants.map((p) => (
                  <li
                    key={p.identity}
                    className="flex items-center justify-between pr-2 text-xs text-zinc-300"
                  >
                    <span className="truncate">{p.name}</span>
                    {p.isMuted && <span className="text-red-400">🔇</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>

        {/* Rodapé com o usuário atual */}
        <div className="flex items-center justify-between bg-[#232428] px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold uppercase text-white">
              {nickname.slice(0, 2)}
            </div>
            <span className="truncate text-sm font-medium text-white">
              {nickname}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetNickname}
            className="text-xs text-zinc-400 hover:text-white"
          >
            Trocar
          </button>
        </div>
      </aside>

      {/* Área principal: ambos os canais permanecem montados para não derrubar o WS ou a call ao alternar */}
      <main className="flex-1 overflow-hidden">
        <div className={activeChannel === "text" ? "h-full" : "hidden"}>
          <TextChannel nickname={nickname} />
        </div>
        <div className={activeChannel === "voice" ? "h-full" : "hidden"}>
          <VoiceChannel
            nickname={nickname}
            onVoiceStateChange={handleVoiceStateChange}
          />
        </div>
      </main>
    </div>
  );
}
