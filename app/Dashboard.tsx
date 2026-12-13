"use client";

import { useState } from "react";
import { Copy, ExternalLink, Link2, Pause, Play } from "lucide-react";
import { base, useItems } from "@/lib/use-items";
import Shell from "./Shell";

type Campaign = {
  id: string; name: string; source: string; medium: string;
  destination: string; active: boolean; _count: { clicks: number };
};

export default function Dashboard({ en }: { en: boolean }) {
  const { items, sync, pending, error } = useItems<Campaign>(en);
  const [feedback, setFeedback] = useState({ id: "", text: "" });
  const total = items.reduce((sum, item) => sum + item._count.clicks, 0);
  async function copy(id: string, path: string) {
    const url = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ id, text: en ? "Copied" : "Скопировано" });
    } catch {
      setFeedback({ id, text: url });
    }
  }

  return <Shell en={en} title={en ? "Campaign links" : "Рекламные ссылки"}
    stats={[[en ? "Clicks" : "Переходы", total], [en ? "Live links" : "Активные", items.filter(row => row.active).length],
      [en ? "Sources" : "Источники", new Set(items.map(item => item.source)).size]]}
    refresh={() => sync()} pending={pending} error={error}>
    <div className="workspace">
      <form className="panel" onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        if (await sync(Object.fromEntries(new FormData(form)))) form.reset();
      }}>
        <h2>{en ? "Create a link" : "Новая ссылка"}</h2>
        <label>{en ? "Landing page" : "Адрес страницы"}<input name="url" type="url" required maxLength={1500} placeholder="https://example.com" /></label>
        <label>{en ? "Campaign" : "Кампания"}<input name="name" required maxLength={80} placeholder="winter_launch" /></label>
        <div className="grid">
          <label>{en ? "Source" : "Источник"}<input name="source" required maxLength={80} placeholder="telegram" /></label>
          <label>{en ? "Medium" : "Канал"}<input name="medium" required maxLength={80} placeholder="social" /></label>
        </div>
        <button disabled={pending}><Link2 aria-hidden />{en ? "Create link" : "Создать ссылку"}</button>
      </form>
      <section className="panel stack">
        <h2>{en ? "Traffic by link" : "Переходы по ссылкам"}</h2>
        <p>{en ? "Counts confirmations, including repeat clicks. Refresh after testing a link." :
          "Считаем нажатия «Перейти», включая повторные. После проверки обновите список."}</p>
        {!pending && !items.length && <p className="empty">{en ? "Create your first link to see it here." : "Здесь появится первая ссылка."}</p>}
        {items.map(row => {
          const path = base + "/r/" + row.id;
          return <article className="row" key={row.id}>
            <div className="line"><h3>{row.name}</h3><strong>{row._count.clicks}</strong></div>
            <p>{row.source} / {row.medium} · {new URL(row.destination).hostname}</p>
            <meter aria-label={row.name} value={row._count.clicks} max={total || 1} />
            <div className="line">
              {row.active && <>
                <button className="quiet" onClick={() => copy(row.id, path)}><Copy aria-hidden />{en ? "Copy" : "Копировать"}</button>
                <a className="button" href={path} target="_blank" rel="noreferrer"><ExternalLink aria-hidden />{en ? "Test" : "Проверить"}</a>
              </>}
              <button disabled={pending} onClick={() => sync({ id: row.id, active: !row.active })}>
                {row.active ? <Pause aria-hidden /> : <Play aria-hidden />}
                {row.active ? (en ? "Pause" : "Пауза") : (en ? "Resume" : "Включить")}
              </button>
            </div>
            <small role="status">{feedback.id === row.id && row.active && feedback.text}</small>
            <details><summary>UTM</summary><p>{row.destination}</p></details>
          </article>;
        })}
      </section>
    </div>
  </Shell>;
}
