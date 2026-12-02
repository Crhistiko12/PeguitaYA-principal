const API_BASE = "https://abacus.jasoncameron.dev";
const NAMESPACE = "peguita-ya-portal";
const HOSTNAME = window.location.hostname.toLowerCase();
const IS_LOCAL =
  ["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"].includes(HOSTNAME) ||
  HOSTNAME.endsWith(".local");
const KEY = IS_LOCAL ? "visitas-local-dev" : "visitas-portal";
const VISITED_KEY = `peguita-visited:${KEY}`;
const CACHE_KEY = `peguita-visit-count:${KEY}`;

const numberFormat = new Intl.NumberFormat("es-BO");

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

function getCounter(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-visit-count]");
}

function render(value: number) {
  const counter = getCounter();
  if (!counter) return;

  counter.textContent = numberFormat.format(value);
  counter.removeAttribute("title");
}

function renderCached() {
  const cached = readStorage(CACHE_KEY);
  if (cached === null) return;

  const value = Number(cached);
  if (Number.isFinite(value)) render(value);
}

async function requestCount(action: "hit" | "get"): Promise<number | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE}/${action}/${NAMESPACE}/${KEY}`, {
      cache: "no-store",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (response.status === 404 && action === "get") {
      return requestCount("hit");
    }

    if (!response.ok) return null;

    const data = (await response.json()) as { value?: unknown };
    return typeof data.value === "number" ? data.value : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function initVisitCounter() {
  const counter = getCounter();
  if (!counter) return;

  renderCached();

  const alreadyVisited = readStorage(VISITED_KEY) === "1";
  const value = await requestCount(alreadyVisited ? "get" : "hit");

  if (value === null) {
    counter.title =
      counter.textContent === "—"
        ? "No se pudo cargar el contador de visitantes"
        : "Mostrando el último valor guardado; no se pudo actualizar";
    return;
  }

  render(value);
  writeStorage(CACHE_KEY, String(value));

  if (!alreadyVisited) {
    writeStorage(VISITED_KEY, "1");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initVisitCounter, { once: true });
} else {
  initVisitCounter();
}
