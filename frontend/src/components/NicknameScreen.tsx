import { type FormEvent, useState } from "react";

interface NicknameScreenProps {
  onSave: (nickname: string) => void;
}

export function NicknameScreen({ onSave }: NicknameScreenProps) {
  const [value, setValue] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = value.trim();
    if (!cleaned) return;
    onSave(cleaned);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1e1f22] p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg bg-[#313338] p-6 shadow-xl"
      >
        <h1 className="text-xl font-bold text-white">Bem-vindo ao Bramwin</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Escolha um nickname para entrar no chat e na sala de voz.
        </p>

        <label
          htmlFor="nickname"
          className="mt-5 block text-xs font-semibold uppercase tracking-wide text-zinc-300"
        >
          Nickname
        </label>
        <input
          id="nickname"
          type="text"
          maxLength={32}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ex: conrado"
          className="mt-2 w-full rounded bg-[#1e1f22] px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <button
          type="submit"
          disabled={!value.trim()}
          className="mt-4 w-full rounded bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Entrar
        </button>
      </form>
    </div>
  );
}
