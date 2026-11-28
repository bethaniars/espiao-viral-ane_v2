
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");

const MAX_RESULTS = 150;
const REQUEST_DELAY = 900;

// ======================================================
// 1. PESQUISAS DO RADAR — MERCADO SOLAR B2B
// ======================================================

const QUERIES = [
  // INTEGRADORES SOLARES
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Integradores",
    q: 'site:tiktok.com/@ "integrador solar" dicas'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Integradores",
    q: 'site:instagram.com/reel/ "integrador solar" dicas'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Integradores",
    q: 'site:tiktok.com/@ "empresa de energia solar" como funciona'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Integradores",
    q: 'site:instagram.com/reel/ "empresa de energia solar" dicas'
  },

  // EDUCAÇÃO E CONTEÚDO TÉCNICO
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:tiktok.com/@ energia solar tutorial passo a passo'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:instagram.com/reel/ energia solar tutorial passo a passo'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:tiktok.com/@ erros comuns instalação fotovoltaica'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:instagram.com/reel/ erros instalação fotovoltaica'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:tiktok.com/@ dimensionamento sistema solar fotovoltaico'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Educativo",
    q: 'site:instagram.com/reel/ dimensionamento sistema solar'
  },

  // TERCEIRIZAÇÃO E EQUIPES
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Terceirização",
    q: 'site:tiktok.com/@ energia solar equipe instalação terceirização'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Terceirização",
    q: 'site:instagram.com/reel/ energia solar equipe terceirizada'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Terceirização",
    q: 'site:tiktok.com/@ instalador solar rotina trabalho'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Terceirização",
    q: 'site:instagram.com/reel/ instalador solar bastidores obra'
  },

  // INSTALAÇÃO E MONTAGEM
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Instalação",
    q: 'site:tiktok.com/@ montagem estrutura painel solar obra'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Instalação",
    q: 'site:instagram.com/reel/ montagem estrutura painel solar'
  },
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Instalação",
    q: 'site:tiktok.com/@ instalação fotovoltaica dicas técnicas'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Instalação",
    q: 'site:instagram.com/reel/ instalação fotovoltaica dicas técnicas'
  },

  // MANUTENÇÃO E VISTORIA
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Manutenção",
    q: 'site:tiktok.com/@ manutenção sistema fotovoltaico dicas'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Manutenção",
    q: 'site:instagram.com/reel/ manutenção sistema fotovoltaico'
  },

  // GESTÃO E VENDAS
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Gestão",
    q: 'site:tiktok.com/@ gestão empresa integradora solar vendas'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Gestão",
    q: 'site:instagram.com/reel/ gestão integrador solar vendas'
  },

  // PLANEJAMENTO E MATERIAIS
  {
    platform: "TikTok",
    lang: "pt-BR",
    category: "Planejamento",
    q: 'site:tiktok.com/@ planejamento obra fotovoltaica material elétrico'
  },
  {
    platform: "Instagram",
    lang: "pt-BR",
    category: "Planejamento",
    q: 'site:instagram.com/reel/ planejamento obra fotovoltaica materiais'
  }
];

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

// ======================================================
// 2. TRATAMENTO DE TEXTO E XML
// ======================================================

function decode(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCodePoint(Number(code))
    );
}

function tag(xml, name) {
  const match = xml.match(
    new RegExp(
      `<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,
      "i"
    )
  );

  return match ? decode(match[1].trim()) : "";
}

function cleanText(value) {
  return decode(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ======================================================
// 3. DATAS SEGURAS
// ======================================================

function safeIsoDate(value) {
  if (!value) return null;

  const timestamp = Date.parse(value);

  if (Number.isNaN(timestamp)) {
    return null;
  }

  return new Date(timestamp).toISOString();
}

function safeTimestamp(value) {
  const timestamp = Date.parse(value || "");

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

// ======================================================
// 4. CLASSIFICAÇÃO DE CONTEÚDO
// ======================================================

const CATEGORIES = [
  {
    name: "Integradores",
    terms: [
      "integrador solar",
      "integrador fotovoltaico",
      "empresa integradora",
      "empresa de energia solar"
    ],
    points: 25
  },
  {
    name: "Terceirização",
    terms: [
      "terceirização",
      "terceirizado",
      "mão de obra",
      "equipe terceirizada",
      "equipe de instalação"
    ],
    points: 25
  },
  {
    name: "Educativo",
    terms: [
      "como fazer",
      "dicas",
      "tutorial",
      "passo a passo",
      "erros comuns",
      "dimensionamento",
      "aprenda",
      "explicação"
    ],
    points: 20
  },
  {
    name: "Instalação",
    terms: [
      "instalação fotovoltaica",
      "instalador solar",
      "montagem solar",
      "painel solar",
      "estrutura fotovoltaica"
    ],
    points: 15
  },
  {
    name: "Manutenção",
    terms: [
      "manutenção solar",
      "vistoria técnica",
      "comissionamento",
      "limpeza de módulos"
    ],
    points: 12
  },
  {
    name: "Gestão",
    terms: [
      "gestão de obras",
      "vendas",
      "produtividade",
      "planejamento",
      "gestão de equipe"
    ],
    points: 12
  },
  {
    name: "Materiais",
    terms: [
      "material elétrico",
      "kit solar",
      "inversor",
      "cabo solar",
      "conector solar"
    ],
    points: 10
  }
];

function classify(text) {
  const content = String(text || "").toLowerCase();

  const matches = CATEGORIES.filter(category =>
    category.terms.some(term => content.includes(term))
  );

  const score = Math.min(
    99,
    matches.reduce((total, item) => total + item.points, 10)
  );

  return {
    category: matches[0]?.name || "Energia solar",
    categories: matches.map(item => item.name),
    relevanceScore: score
  };
}

// ======================================================
// 5. IDENTIFICAÇÃO DAS PLATAFORMAS
// ======================================================

function identify(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname;

    if (/(^|\.)tiktok\.com$/i.test(host)) {
      return "TikTok";
    }

    if (/(^|\.)instagram\.com$/i.test(host)) {
      return "Instagram";
    }

    return null;
  } catch {
    return null;
  }
}

// ======================================================
// 6. NORMALIZAÇÃO DOS LINKS
// ======================================================

function normalizeUrl(raw) {
  try {
    const url = new URL(raw);

    url.hash = "";

    for (const key of [...url.searchParams.keys()]) {
      if (
        key.startsWith("utm_") ||
        [
          "igsh",
          "is_from_webapp",
          "sender_device"
        ].includes(key)
      ) {
        url.searchParams.delete(key);
      }
    }

    return url.toString().replace(/\/$/, "");
  } catch {
    return raw;
  }
}

// ======================================================
// 7. BUSCA PÚBLICA NO BING RSS
// ======================================================

async function fetchRss(query) {
  const url =
    "https://www.bing.com/search?format=rss" +
    `&q=${encodeURIComponent(query.q)}` +
    `&setlang=${encodeURIComponent(query.lang)}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; ANEViralRadar/1.0)",
      "Accept":
        "application/rss+xml,application/xml,text/xml"
    },
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    throw new Error(`Bing RSS HTTP ${response.status}`);
  }

  return await response.text();
}

// ======================================================
// 8. LEITURA DOS RESULTADOS
// ======================================================

function parseItems(xml) {
  const items = [
    ...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)
  ];

  return items.map(match => {
    const item = match[1];

    return {
      title: cleanText(tag(item, "title")),
      link: tag(item, "link"),
      description: cleanText(tag(item, "description")),
      pubDate: tag(item, "pubDate")
    };
  });
}

// ======================================================
// 9. INICIALIZAÇÃO DOS ARQUIVOS
// ======================================================

await fs.mkdir(DATA, { recursive: true });

const videosFile = path.join(DATA, "videos.json");
const statusFile = path.join(DATA, "radar-status.json");
const historyFile = path.join(DATA, "history.json");

let existing = [];

try {
  existing = JSON.parse(
    await fs.readFile(videosFile, "utf8")
  );

  if (!Array.isArray(existing)) {
    existing = [];
  }
} catch {
  existing = [];
}

const byUrl = new Map(
  existing
    .filter(video => video.url)
    .map(video => [
      normalizeUrl(video.url),
      video
    ])
);

// ======================================================
// 10. EXECUÇÃO DO RADAR
// ======================================================

const errors = [];
let newCount = 0;
let checked = 0;
let validItems = 0;

for (const query of QUERIES) {
  try {
    console.log(
      `Pesquisando ${query.platform} | ${query.category}: ${query.q}`
    );

    const xml = await fetchRss(query);
    const items = parseItems(xml);

    for (const item of items) {
      const {
        title,
        link,
        description,
        pubDate
      } = item;

      if (
        !link ||
        !/^https?:\/\//i.test(link)
      ) {
        continue;
      }

      const platform = identify(link);

      if (!platform) {
        continue;
      }

      checked++;

      const url = normalizeUrl(link);
      const prior = byUrl.get(url);

      const fullText = `${title} ${description}`;
      const classification = classify(fullText);

      const candidate = {
        id:
          prior?.id ||
          Buffer.from(url)
            .toString("base64url")
            .slice(0, 24),

        platform,
        url,

        title: title
          .replace(/ - (TikTok|Instagram).*$/i, "")
          .slice(0, 240),

        description: description.slice(0, 500),

        creator: prior?.creator || "",

        publishedAt: safeIsoDate(pubDate),

        discoveredAt:
          prior?.discoveredAt ||
          new Date().toISOString(),

        source:
          "Bing RSS — pesquisa pública indexada",

        sourceVerified: true,

        category: classification.category,

        categories: classification.categories,

        relevanceScore:
          classification.relevanceScore,

        viralPotential:
          classification.relevanceScore >= 60
            ? "Alta relevância temática"
            : classification.relevanceScore >= 35
              ? "Relevância média"
              : "Relevância baixa",

        views: prior?.views ?? null,
        likes: prior?.likes ?? null,
        comments: prior?.comments ?? null,

        metricsNote:
          "Visualizações, curtidas e comentários não foram fornecidos pelo feed. Não são estimados.",

        lastSeenAt: new Date().toISOString()
      };

      if (!prior) {
        newCount++;
      }

      validItems++;

      byUrl.set(url, {
        ...prior,
        ...candidate
      });
    }
  } catch (error) {
    console.error(
      `Falha na pesquisa ${query.q}:`,
      error
    );

    errors.push({
      query: query.q,
      error: String(error.message || error)
    });
  }

  await sleep(REQUEST_DELAY);
}

// ======================================================
// 11. ORGANIZAÇÃO E PRIORIZAÇÃO
// ======================================================

const all = [...byUrl.values()]
  .sort((a, b) => {
    const scoreDifference =
      (b.relevanceScore || 0) -
      (a.relevanceScore || 0);

    if (scoreDifference !== 0) {
      return scoreDifference;
    }

    return (
      safeTimestamp(b.publishedAt) -
      safeTimestamp(a.publishedAt)
    );
  })
  .slice(0, MAX_RESULTS);

// ======================================================
// 12. STATUS DA EXECUÇÃO
// ======================================================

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
  validItems,

  totalVideos: all.length,
  newVideos: newCount,

  targetVideos: 10,
  targetReached: newCount >= 10,

  errors
};

// ======================================================
// 13. SALVAMENTO DOS RESULTADOS
// ======================================================

await fs.writeFile(
  videosFile,
  JSON.stringify(all, null, 2) + "\n"
);

await fs.writeFile(
  statusFile,
  JSON.stringify(run, null, 2) + "\n"
);

// ======================================================
// 14. HISTÓRICO DO RADAR
// ======================================================

let history = [];

try {
  history = JSON.parse(
    await fs.readFile(historyFile, "utf8")
  );

  if (!Array.isArray(history)) {
    history = [];
  }
} catch {
  history = [];
}

history.push({
  date: run.lastRun,
  totalVideos: all.length,
  newVideos: newCount,
  resultsChecked: checked,
  status: run.status
});

history = history.slice(-180);

await fs.writeFile(
  historyFile,
  JSON.stringify(history, null, 2) + "\n"
);

// ======================================================
// 15. RELATÓRIO FINAL
// ======================================================

console.log("\n================================");
console.log("ESPIÃO VIRAL A.N.E. — RESULTADO");
console.log("================================");

console.log(
  JSON.stringify(run, null, 2)
);

console.log("\nVídeos por categoria:");

const summary = {};

for (const video of all) {
  const category = video.category || "Outros";

  summary[category] = (summary[category] || 0) + 1;
}

console.log(JSON.stringify(summary, null, 2));

if (errors.length === QUERIES.length) {
  process.exitCode = 1;
}
