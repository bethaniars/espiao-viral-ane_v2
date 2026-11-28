
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");

const QUERIES = [
const QUERIES = [
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ "integrador solar" ("terceirização" OR "equipe de instalação" OR "mão de obra")'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ "integrador solar" ("terceirização" OR "equipe" OR "instalação")'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ ("empresa de energia solar" OR "empresa fotovoltaica") ("equipe terceirizada" OR "instalador solar")'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ ("terceirização de mão de obra" OR "equipe terceirizada") solar'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ ("obra fotovoltaica" OR "instalação fotovoltaica") ("montagem" OR "equipe" OR "instalador")'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ ("instalação fotovoltaica" OR "montagem solar") ("obra" OR "equipe")'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ ("manutenção de usina solar" OR "manutenção fotovoltaica" OR "vistoria solar")'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ ("manutenção solar" OR "vistoria técnica solar" OR "comissionamento solar")'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ ("gestão de obras" OR "gestão de equipe") "energia solar"'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ ("material elétrico" OR "kit de instalação") "energia solar"'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    q: 'site:tiktok.com/@ ("parceiro instalador" OR "integrador fotovoltaico" OR "empresa integradora")'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    q: 'site:instagram.com/reel/ ("planejamento de obra" OR "equipe de instalação") fotovoltaica'
  }
];
];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function decode(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function tag(xml, name) {
  const match = xml.match(
    new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i")
  );
  return match ? decode(match[1].trim()) : "";
}

function relevance(text) {
  const terms = [
    "energia solar", "solar", "fotovolta", "integrador",
    "instalação", "instalación", "paneles solares",
    "solar panel", "inversor", "manutenção",
    "maintenance", "obra", "installer"
  ];
  const content = text.toLowerCase();
  const hits = terms.filter(term => content.includes(term)).length;
  return Math.min(99, Math.round(20 + hits * 9));
}

function normalizeUrl(raw) {
  try {
    const url = new URL(raw);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (
        key.startsWith("utm_") ||
        ["igsh", "is_from_webapp", "sender_device"].includes(key)
      ) {
        url.searchParams.delete(key);
      }
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return raw;
  }
}

function identify(url) {
  const host = new URL(url).hostname;
  if (/(^|\.)tiktok\.com$/i.test(host)) return "TikTok";
  if (/(^|\.)instagram\.com$/i.test(host)) return "Instagram";
  return null;
}

async function fetchRss(query) {
  const url =
    `https://www.bing.com/search?format=rss&q=${encodeURIComponent(query.q)}&setlang=${encodeURIComponent(query.lang)}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ANEViralRadar/1.0)",
      "Accept": "application/rss+xml,application/xml,text/xml"
    }
  });

  if (!response.ok) {
    throw new Error(`Bing RSS HTTP ${response.status}`);
  }

  return await response.text();
}

await fs.mkdir(DATA, { recursive: true });

const videosFile = path.join(DATA, "videos.json");
const statusFile = path.join(DATA, "radar-status.json");
const historyFile = path.join(DATA, "history.json");

let existing = [];
try {
  existing = JSON.parse(await fs.readFile(videosFile, "utf8"));
} catch {}

const byUrl = new Map(
  existing.map(video => [normalizeUrl(video.url), video])
);

const errors = [];
let newCount = 0;
let checked = 0;

for (const query of QUERIES) {
  try {
    const xml = await fetchRss(query);
    const items = [
      ...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)
    ].map(match => match[1]);

    for (const item of items) {
      const title = tag(item, "title");
      const link = tag(item, "link");
      const description = tag(item, "description");
      const pubDate = tag(item, "pubDate");

      if (!link || !/^https?:\/\//i.test(link)) continue;

      const platform = identify(link);
      if (!platform) continue;

      checked++;

      const url = normalizeUrl(link);
      const prior = byUrl.get(url);

      const candidate = {
        id: prior?.id || Buffer.from(url).toString("base64url").slice(0, 24),
        platform,
        url,
        title: title.replace(/ - (TikTok|Instagram).*$/i, "").slice(0, 240),
        description: description.replace(/<[^>]+>/g, " ").slice(0, 500),
        creator: prior?.creator || "",
        publishedAt: pubDate ? new Date(pubDate).toISOString() : null,
        discoveredAt: prior?.discoveredAt || new Date().toISOString(),
        source: "Bing RSS — pesquisa pública indexada",
        sourceVerified: true,
        views: prior?.views ?? null,
        likes: prior?.likes ?? null,
        comments: prior?.comments ?? null,
        relevanceScore: relevance(`${title} ${description}`),
        metricsNote: "Métricas de popularidade não fornecidas pelo feed; não inferidas.",
        lastSeenAt: new Date().toISOString()
      };

      if (!prior) newCount++;
      byUrl.set(url, { ...prior, ...candidate });
    }
  } catch (error) {
    errors.push({
      query: query.q,
      error: String(error.message || error)
    });
  }

  await sleep(900);
}

const all = [...byUrl.values()].sort(
  (a, b) =>
    (b.relevanceScore || 0) - (a.relevanceScore || 0) ||
    new Date(b.discoveredAt) - new Date(a.discoveredAt)
);

const run = {
  lastRun: new Date().toISOString(),
  status:
    errors.length === QUERIES.length
      ? "error"
      : errors.length
        ? "partial"
        : "success",
  queries: QUERIES.length,
  queriesFailed: errors.length,
  resultsChecked: checked,
  totalVideos: all.length,
  newVideos: newCount,
  errors
};

await fs.writeFile(videosFile, JSON.stringify(all, null, 2) + "\n");
await fs.writeFile(statusFile, JSON.stringify(run, null, 2) + "\n");

let history = [];
try {
  history = JSON.parse(await fs.readFile(historyFile, "utf8"));
} catch {}

history.push({
  date: run.lastRun,
  totalVideos: all.length,
  newVideos: newCount,
  resultsChecked: checked,
  status: run.status
});

history = history.slice(-180);

await fs.writeFile(historyFile, JSON.stringify(history, null, 2) + "\n");

console.log(JSON.stringify(run, null, 2));

if (errors.length === QUERIES.length) {
  process.exitCode = 1;
}

