const API_BASE = "https://abacus.jasoncameron.dev";
const NAMESPACE = "peguita-ya-portal";
const HOSTNAME = window.location.hostname.toLowerCase();
const IS_LOCAL =
  ["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"].includes(HOSTNAME) ||
  HOSTNAME.endsWith(".local");
const KEY = IS_LOCAL ? "descargas-local-dev" : "descargas-app";
const DOWNLOADED_KEY = `peguita-downloaded:${KEY}`;
const CACHE_KEY = `peguita-download-count:${KEY}`;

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
  return document.querySelector<HTMLElement>("[data-download-count]");
}

function getTrigger(): HTMLAnchorElement | null {
  return document.querySelector<HTMLAnchorElement>("[data-download-app]");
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
      keepalive: true,
      headers: { Accept: "application/json" },
    });

    if (response.status === 404) {
      return action === "get" ? 0 : null;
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

async function refreshCount() {
  const value = await requestCount("get");
  if (value === null) return;

  render(value);
  writeStorage(CACHE_KEY, String(value));
}

async function initDownloadCounter() {
  const trigger = getTrigger();
  if (!trigger || !getCounter()) return;

  renderCached();
  refreshCount();

  trigger.addEventListener(
    "click",
    async () => {
      if (readStorage(DOWNLOADED_KEY) === "1") return;

      writeStorage(DOWNLOADED_KEY, "1");

      const value = await requestCount("hit");
      if (value === null) {
        writeStorage(DOWNLOADED_KEY, "0");
        return;
      }

      render(value);
      writeStorage(CACHE_KEY, String(value));
    },
    { passive: true },
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initDownloadCounter, {
    once: true,
  });
} else {
  initDownloadCounter();
}
