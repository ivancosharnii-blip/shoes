"use client";

import { useState } from "react";
import type { Sneaker } from "@/types/sneaker";

const SUGGESTIONS = [
  "для бега",
  "на каждый день",
  "до $100",
  "до $200",
  "Nike",
  "Adidas",
  "New Balance",
  "широкая стопа",
] as const;

const getShopLinks = (name: string) => {
  const q = encodeURIComponent(name);
  return [
    { label: "ASOS", url: `https://www.asos.com/search/?q=${q}` },
    { label: "Zalando", url: `https://www.zalando.com/catalog/?q=${q}` },
    {
      label: "Farfetch",
      url: `https://www.farfetch.com/shopping/search/items.aspx?q=${q}`,
    },
    {
      label: "SSENSE",
      url: `https://www.ssense.com/en-us/search?q=${q}`,
    },
  ];
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sneakers, setSneakers] = useState<Sneaker[] | null>(null);

  function appendChip(text: string) {
    setQuery((prev) => {
      const t = prev.trim();
      return t ? `${t} ${text}` : text;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });

      const data: unknown = await res.json();

      if (!res.ok) {
        const msg =
          data &&
          typeof data === "object" &&
          "error" in data &&
          typeof (data as { error: unknown }).error === "string"
            ? (data as { error: string }).error
            : "Не удалось получить рекомендации";
        setSneakers(null);
        setError(msg);
        return;
      }

      if (
        data &&
        typeof data === "object" &&
        "sneakers" in data &&
        Array.isArray((data as { sneakers: unknown }).sneakers)
      ) {
        setSneakers((data as { sneakers: Sneaker[] }).sneakers);
        setError(null);
      } else {
        setSneakers(null);
        setError("Неверный ответ сервера");
      }
    } catch {
      setSneakers(null);
      setError("Ошибка сети. Проверьте подключение.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10 sm:py-14">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Sneaker Finder
          </h1>
          <p className="text-sm text-zinc-500">
            Опишите, какие кроссовки вам нужны
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="sr-only">Запрос</span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={4}
              placeholder="Например: удобные для длительных прогулок, нейтральные цвета…"
              className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 shadow-sm outline-none ring-zinc-900/10 placeholder:text-zinc-400 focus:border-zinc-300 focus:ring-2"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => appendChip(label)}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-start gap-2">
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Ищем…" : "Найти"}
            </button>
            {error ? (
              <p
                className="text-sm text-red-600"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </div>
        </form>

        {sneakers && sneakers.length > 0 ? (
          <section aria-label="Результаты" className="flex flex-col gap-4">
            <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
              Подборка
            </h2>
            <ul className="flex flex-col gap-4">
              {sneakers.map((s) => (
                <li key={`${s.brand}-${s.name}`}>
                  <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold text-zinc-900">
                        {s.name}
                      </h3>
                      <p className="text-sm font-medium text-zinc-600">
                        {s.brand}
                      </p>
                      <p className="text-sm font-medium text-emerald-700">
                        {s.price_range}
                      </p>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-zinc-600">
                      {s.reason}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {getShopLinks(s.name).map((shop) => (
                        <a
                          key={shop.label}
                          href={shop.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:border-zinc-400 hover:bg-zinc-50"
                        >
                          {shop.label}
                        </a>
                      ))}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {s.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}
