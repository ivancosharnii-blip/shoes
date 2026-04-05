"use client";

import { useMemo, useState } from "react";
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

type SneakerRow = Sneaker & { uid: string };

function withStableIds(items: Sneaker[]): SneakerRow[] {
  return items.map((s) => ({
    ...s,
    uid:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  }));
}

function SkeletonCards() {
  return (
    <ul className="flex flex-col gap-4" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <li key={i}>
          <div
            className="animate-pulse rounded-2xl border border-[#222222] bg-[#111111] p-5"
            style={{ animationDuration: "1.5s" }}
          >
            <div className="h-5 w-3/4 max-w-md rounded bg-[#222222]" />
            <div className="mt-3 h-3 w-24 rounded bg-[#1a1a1a]" />
            <div className="mt-2 h-3 w-32 rounded bg-[#222222]" />
            <div className="mt-5 space-y-2">
              <div className="h-3 w-full rounded bg-[#1a1a1a]" />
              <div className="h-3 w-full rounded bg-[#1a1a1a]" />
              <div className="h-3 w-2/3 rounded bg-[#222222]" />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {[0, 1, 2, 3].map((j) => (
                <div
                  key={j}
                  className="h-8 w-16 rounded-full border border-[#333333] bg-[#1a1a1a]"
                />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {[0, 1, 2].map((j) => (
                <div
                  key={j}
                  className="h-6 w-20 rounded-full bg-[#1a1a1a]"
                />
              ))}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function fetchRecommendations(query: string): Promise<Sneaker[]> {
  const res = await fetch("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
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
    throw new Error(msg);
  }

  if (
    data &&
    typeof data === "object" &&
    "sneakers" in data &&
    Array.isArray((data as { sneakers: unknown }).sneakers)
  ) {
    return (data as { sneakers: Sneaker[] }).sneakers;
  }

  throw new Error("Неверный ответ сервера");
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sneakers, setSneakers] = useState<SneakerRow[] | null>(null);
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [brandFilter, setBrandFilter] = useState<string>("Все");

  const uniqueBrands = useMemo(() => {
    if (!sneakers?.length) return [];
    return [...new Set(sneakers.map((s) => s.brand))].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [sneakers]);

  const displayedSneakers = useMemo(() => {
    if (!sneakers?.length) return [];
    if (brandFilter === "Все") return sneakers;
    return sneakers.filter((s) => s.brand === brandFilter);
  }, [sneakers, brandFilter]);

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
      const raw = await fetchRecommendations(q);
      setSneakers(withStableIds(raw));
      setSubmittedQuery(q);
      setBrandFilter("Все");
      setError(null);
    } catch (err) {
      setSneakers(null);
      setSubmittedQuery(null);
      setError(err instanceof Error ? err.message : "Ошибка запроса");
    } finally {
      setLoading(false);
    }
  }

  async function handleMoreVariants() {
    const q = submittedQuery;
    if (!q || loadingMore || loading) return;

    setLoadingMore(true);
    setError(null);

    try {
      const raw = await fetchRecommendations(q);
      setSneakers((prev) => [...(prev ?? []), ...withStableIds(raw)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось загрузить ещё");
    } finally {
      setLoadingMore(false);
    }
  }

  const showResultsSection = sneakers && sneakers.length > 0;
  const showSkeletons = loading;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <main className="mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
        <header className="mb-10 space-y-3">
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Find your next sneaker
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-[#888888]">
            Опишите настроение, задачу и бюджет — подберём модели в духе
            современной sneaker-культуры.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="sr-only">Запрос</span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={4}
              placeholder="Например: минималистичные, на каждый день, до $150…"
              className="w-full resize-y rounded-xl border border-transparent bg-[#111111] px-4 py-3.5 text-base text-white outline-none ring-0 transition placeholder:text-[#555555] focus:border-[#e8ff00]/40 focus:ring-2 focus:ring-[#e8ff00]/25"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => appendChip(label)}
                className="rounded-full bg-[#333333] px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-[#e8ff00] hover:text-black"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="w-full rounded-xl bg-[#e8ff00] py-3.5 text-sm font-bold uppercase tracking-wide text-black transition hover:bg-[#d4eb00] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Найти
            </button>
            {error ? (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </form>

        <div className="mt-12">
              {showSkeletons ? (
                <section aria-label="Загрузка" className="flex flex-col gap-4">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#666666]">
                    Подборка
                  </h2>
                  <SkeletonCards />
                </section>
              ) : showResultsSection ? (
                <section aria-label="Результаты" className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#666666]">
                      Подборка
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setBrandFilter("Все")}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                          brandFilter === "Все"
                            ? "bg-[#e8ff00] text-black"
                            : "bg-[#333333] text-white hover:bg-[#404040]"
                        }`}
                      >
                        Все
                      </button>
                      {uniqueBrands.map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => setBrandFilter(brand)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            brandFilter === brand
                              ? "bg-[#e8ff00] text-black"
                              : "bg-[#333333] text-white hover:bg-[#404040]"
                          }`}
                        >
                          {brand}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ul className="flex flex-col gap-4">
                    {displayedSneakers.map((s) => (
                      <li key={s.uid}>
                        <article className="rounded-2xl border border-[#222222] bg-[#111111] p-5 sm:p-6">
                          <div className="space-y-1">
                            <h3 className="text-[18px] font-semibold leading-snug text-white">
                              {s.name}
                            </h3>
                            <p className="text-sm text-[#666666]">{s.brand}</p>
                            <p className="text-sm font-semibold text-[#e8ff00]">
                              {s.price_range}
                            </p>
                          </div>
                          <p className="mt-4 text-sm leading-relaxed text-[#999999]">
                            {s.reason}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {getShopLinks(s.name).map((shop) => (
                              <a
                                key={shop.label}
                                href={shop.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex rounded-full border border-white px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white hover:text-black"
                              >
                                {shop.label}
                              </a>
                            ))}
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {s.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#333333] bg-[#1a1a1a] px-2.5 py-1 text-xs font-medium text-[#aaaaaa]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </article>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={loadingMore || !submittedQuery}
                    onClick={handleMoreVariants}
                    className="w-full rounded-xl border-2 border-[#e8ff00] bg-transparent py-3.5 text-sm font-bold uppercase tracking-wide text-[#e8ff00] transition hover:bg-[#e8ff00]/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loadingMore ? "Загрузка…" : "Ещё варианты"}
                  </button>
                </section>
              ) : null}
        </div>
      </main>
    </div>
  );
}
