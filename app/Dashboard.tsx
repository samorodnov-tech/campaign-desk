"use client";

import { useState } from "react";
import { Copy, Download, ExternalLink, Link2, Pause, Play } from "lucide-react";
import { base, useItems } from "@/lib/use-items";
import Shell from "./Shell";

type Campaign = {
  spend: number | null; id: string; name: string; source: string; medium: string;
  destination: string; active: boolean; _count: { clicks: number };
};

export default function Dashboard({ en }: { en: boolean }) {
  const { items, sync, pending, error } = useItems<Campaign>(en);
  const [feedback, setFeedback] = useState({ id: "", text: "" });
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("all");
  const sources = Array.from(new Set(items.map(item => item.source))).sort();
  const visible = items.filter(item => (!source || item.source === source) &&
    (status === "all" || item.active === (status === "active")))
    .sort((left, right) => right._count.clicks - left._count.clicks);
  const total = visible.reduce((sum, item) => sum + item._count.clicks, 0);

  const channels = Array.from(new Set(visible.map(row => row.source))).map(channel => {
    const rows = visible.filter(row => row.source === channel);
    const clicks = rows.reduce((sum, row) => sum + row._count.clicks, 0);
    const spend = rows.every(row => row.spend !== null)
      ? rows.reduce((sum, row) => sum + (row.spend ?? 0), 0) : null;
    return { channel, clicks, spend, cost: spend !== null && clicks ? spend / clicks : null };
  });
  const money = (value: number) => value.toLocaleString(en ? "en-GB" : "ru-RU", { maximumFractionDigits: 2 }) + " ₽";

  function downloadReport() {
    const report = visible.map(({ name, source, medium, active, destination, spend, _count }) => ({
      campaign: name, source, medium, active, destination, confirmedClicks: _count.clicks, spend,
      costPerClick: spend !== null && _count.clicks ? spend / _count.clicks : null,
    }));
    const file = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "campaign-report.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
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
    stats={[[en ? "Clicks" : "Переходы", total], [en ? "Live links" : "Активные", visible.filter(row => row.active).length],
      [en ? "Sources" : "Источники", new Set(visible.map(item => item.source)).size]]}
    refresh={() => sync()} pending={pending} error={error}>
    <section className="campaign-scenario">
      <div>
        <h2>{en ? "Portfolio launch" : "Запуск портфолио"}</h2>
        <p>{en ? "Create two example links for the same page. Test one and refresh the report to see which channel received the click." :
          "Создайте две тестовые ссылки на одну страницу. Проверьте одну из них и обновите отчёт, чтобы увидеть, какой канал получил переход."}</p>
      </div>
      <button className="quiet" disabled={pending} onClick={async () => {
        if (await sync({ action: "portfolio-example" })) {
          setSource("");
          setStatus("all");
        }
      }}>{en ? "Load example links" : "Загрузить пример"}</button>
    </section>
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
        {items.length > 0 && <div className="campaign-filters">
          <label>{en ? "Source" : "Источник"}
            <select value={source} onChange={event => setSource(event.target.value)}>
              <option value="">{en ? "All sources" : "Все источники"}</option>
              {sources.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>{en ? "Status" : "Статус"}
            <select value={status} onChange={event => setStatus(event.target.value)}>
              <option value="all">{en ? "All statuses" : "Все статусы"}</option>
              <option value="active">{en ? "Active" : "Активные"}</option>
              <option value="paused">{en ? "Paused" : "На паузе"}</option>
            </select>
          </label>
          <button className="quiet" disabled={!visible.length || pending} onClick={downloadReport}>
            <Download aria-hidden />{en ? "Export JSON" : "Скачать JSON"}
          </button>
        </div>}
        {items.length > 0 && !visible.length && <p role="status">{en ? "No matching links" : "Ссылок по этим фильтрам нет"}</p>}
        {channels.length > 0 && <section className="costs">
          <h3>{en ? "Cost per confirmed click" : "Цена подтверждённого перехода"}</h3>
          {channels.map(({ channel, spend, clicks, cost }) => <div key={channel} className="line">
            <strong>{channel}</strong>
            <span>{spend === null ? (en ? "Enter all link costs" : "Укажите расходы по всем ссылкам") :
              clicks ? money(spend) + " / " + clicks : (en ? "No clicks yet" : "Пока нет переходов")}</span>
            <b>{cost === null ? "—" : money(cost)}</b>
          </div>)}
        </section>}
        {visible.map(row => {
          const path = base + "/r/" + row.id;
          return <article className="row" key={row.id}>
            <div className="line"><h3>{row.name}</h3><strong>{row._count.clicks}</strong></div>
            <p>{row.source} / {row.medium} · {new URL(row.destination).hostname}</p>
            <form className="spend" key={row.spend ?? "unknown"} onSubmit={async event => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("spend");
              await sync({ id: row.id, spend: value === "" ? null : Number(value) });
            }}>
              <label>{en ? "Total spend, ₽" : "Расход за всё время, ₽"}
                <input name="spend" defaultValue={row.spend ?? ""} type="number" min="0" max="1000000000" placeholder="—" />
              </label>
              <button disabled={pending}>{en ? "Save" : "Сохранить"}</button>
            </form>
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
