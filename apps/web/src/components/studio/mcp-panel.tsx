"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Check, Copy, Key, Robot } from "@phosphor-icons/react";
import { createTokenAction, revokeTokenAction } from "@/app/author/cases/actions";
import type { ApiToken } from "@/lib/api-tokens";
import { DeleteButton } from "./fields";

const noop = () => () => {};

export function McpPanel({ tokens }: { tokens: ApiToken[] }) {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "https://lastcase.app");
  const [name, setName] = useState("");
  const [token, setToken] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const url = `${origin}/mcp`;
  const shown = token || "ВАШ_ТОКЕН";
  const command = `claude mcp add --transport http lastcase ${url} --header "Authorization: Bearer ${shown}"`;
  const config = JSON.stringify({ mcpServers: { lastcase: { type: "http", url, headers: { Authorization: `Bearer ${shown}` } } } }, null, 2);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await createTokenAction(name).catch(() => null);
    setBusy(false);
    setProblem(result?.ok ? "" : (result?.error ?? "Нет связи с сервером"));
    if (!result?.ok) return;
    setToken(result.data);
    setName("");
  };

  const revoke = async (id: string) => {
    const result = await revokeTokenAction(id).catch(() => null);
    setProblem(result?.ok ? "" : (result?.error ?? "Нет связи с сервером"));
  };

  return (
    <section id="mcp" className="panel mt-10 scroll-mt-24 p-5 sm:p-7">
      <h2 className="flex items-center gap-2.5 text-[22px] font-bold"><Robot size={28} weight="duotone" className="text-red" /> Подключить ИИ</h2>
      <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed text-ink-soft">
        Claude Code, Cursor и другие программы с поддержкой MCP могут собрать дело за вас: придумать сюжет, заполнить таблицы, написать этапы и проверить решения. Правки сразу видны в открытой студии.
      </p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
        <div>
          <h3 className="font-bold">1. Создайте токен</h3>
          <p className="mt-1 text-[13px] text-ink-soft">Он даёт доступ к вашим делам, включая публикацию. Никому его не показывайте.</p>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={create}>
            <input className="field min-w-[180px] flex-1" style={{ width: "auto" }} required maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Название, например «Мой ноутбук»" aria-label="Название токена" />
            <button className="btn" disabled={busy}><Key size={16} weight="fill" /> Создать</button>
          </form>
          {problem && <p role="alert" className="mt-2 text-[13px] text-red">{problem}</p>}
          {token && (
            <div className="animate-reveal mt-3 rounded-lg border border-gold/40 bg-gold/10 p-3">
              <p className="mb-2 text-[13px]">Скопируйте токен сейчас, второй раз мы его не покажем. В команды для подключения он уже подставлен.</p>
              <Code text={token} />
            </div>
          )}
          {tokens.length > 0 && (
            <ul className="mt-4 divide-y divide-paper-line border-y border-paper-line">
              {tokens.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13.5px]">
                  <span>
                    <b className="font-semibold">{t.name}</b>
                    <span className="block text-[12.5px] text-ink-soft">создан {t.createdAt}, {t.lastUsedAt ? `последний вход ${t.lastUsedAt}` : "ещё не использован"}</span>
                  </span>
                  <DeleteButton label="Отозвать" question="Программа потеряет доступ." onDelete={() => revoke(t.id)} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="font-bold">2. Подключите программу</h3>
          <p className="mb-2 mt-1 text-[13px] text-ink-soft">Claude Code: выполните в терминале</p>
          <Code text={command} />
          <p className="mb-2 mt-4 text-[13px] text-ink-soft">Cursor и другие: добавьте в настройки MCP</p>
          <Code text={config} />
          <h3 className="mt-6 font-bold">3. Попросите</h3>
          <p className="mt-1 text-[14px] text-ink-soft">«Собери в LastCase дело о краже в музее: 4 таблицы, 5 этапов, от простого к JOIN. Не публикуй, я сначала посмотрю».</p>
        </div>
      </div>
    </section>
  );
}

function Code({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="relative">
      <pre className="whitespace-pre-wrap break-all rounded-lg border border-paper-line bg-editor p-3 pr-12 font-mono text-[12.5px] leading-relaxed text-[#f1e9de]">{text}</pre>
      <button type="button" onClick={copy} aria-label={copied ? "Скопировано" : "Скопировать"} title="Скопировать" className="absolute right-2 top-2 rounded p-1.5 text-ink-soft hover:bg-white/10 hover:text-ink">
        {copied ? <Check size={17} className="text-green" /> : <Copy size={17} />}
      </button>
    </div>
  );
}
