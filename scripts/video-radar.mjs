
import fs from "node:fs/promises";
import path from "node:path";

// ======================================================
// ESPIÃO VIRAL A.N.E. — RADAR DE CONTEÚDO SOLAR
// Busca pública de referências no Bing RSS.
// Node.js 20+ | Sem API paga | Sem dependências externas
// ======================================================

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");

const VIDEOS_FILE = path.join(DATA, "videos.json");
const STATUS_FILE = path.join(DATA, "radar-status.json");
const HISTORY_FILE = path.join(DATA, "history.json");

const MINIMUM_TARGET = 10;
const MAX_STORED_VIDEOS = 300;
const REQUEST_DELAY_MS = 700;
const REQUEST_TIMEOUT_MS = 15000;

// ======================================================
// PESQUISAS
// Cada consulta busca um assunto específico.
// ======================================================

const QUERIES = [
  // INTEGRADORES SOLARES
  {
    platform: "TikTok",
    topic: "Integradores",
    q: 'site:tiktok.com/@ "integrador solar"'
  },
  {
    platform: "Instagram",
    topic: "Integradores",
    q: 'site:instagram.com/reel/ "integrador solar"'
  },
  {
    platform: "TikTok",
    topic: "Integradores",
    q: 'site:tiktok.com/@ "integrador fotovoltaico"'
  },
  {
    platform: "Instagram",
    topic: "Integradores",
    q: 'site:instagram.com/reel/ "empresa de energia solar"'
  },

  // TERCEIRIZAÇÃO E MÃO DE OBRA
  {
    platform: "TikTok",
    topic: "Terceirização",
    q: 'site:tiktok.com/@ energia solar terceirização equipe instalação'
  },
  {
    platform: "Instagram",
    topic: "Terceirização",
    q: 'site:instagram.com/reel/ energia solar terceirização mão de obra'
  },
  {
    platform: "TikTok",
    topic: "Terceirização",
    q: 'site:tiktok.com/@ "equipe de instalação" solar'
  },
  {
    platform: "Instagram",
    topic: "Terceirização",
    q: 'site:instagram.com/reel/ "equipe terceirizada" solar'
  },

  // INSTALAÇÃO E MONTAGEM
  {
    platform: "TikTok",
    topic: "Instalação",
    q: 'site:tiktok.com/@ instalação fotovoltaica obra solar'
  },
  {
    platform: "Instagram",
    topic: "Instalação",
    q: 'site:instagram.com/reel/ instalação fotovoltaica montagem'
  },
  {
    platform: "TikTok",
    topic: "Instalação",
    q: 'site:tiktok.com/@ montagem estrutura painel solar'
  },
  {
    platform: "Instagram",
    topic: "Instalação",
    q: 'site:instagram.com/reel/ instalação placa solar telhado'
  },

  // MANUTENÇÃO E VISTORIA
  {
    platform: "TikTok",
    topic: "Manutenção",
    q: 'site:tiktok.com/@ manutenção sistema fotovoltaico solar'
  },
  {
    platform: "Instagram",
    topic: "Manutenção",
    q: 'site:instagram.com/reel/ manutenção usina solar fotovoltaica'
  },
  {
    platform: "TikTok",
    topic: "Manutenção",
    q: 'site:tiktok.com/@ vistoria técnica energia solar'
  },
  {
    platform: "Instagram",
    topic: "Manutenção",
    q: 'site:instagram.com/reel/ limpeza inspeção painel solar'
  },

  // GESTÃO E PLANEJAMENTO DE OBRAS
  {
    platform: "TikTok",
    topic: "Gestão de obras",
    q: 'site:tiktok.com/@ gestão obra energia solar planejamento'
  },
  {
    platform: "Instagram",
    topic: "Gestão de obras",
    q: 'site:instagram.com/reel/ planejamento obra fotovoltaica'
  },
  {
    platform: "TikTok",
    topic: "Gestão de obras",
    q: 'site:tiktok.com/@ empresa solar gestão equipe instalação'
  },
  {
    platform: "Instagram",
    topic: "Gestão de obras",
    q: 'site:instagram.com/reel/ integrador solar gestão empresa'
  },

  // CONTEÚDO EDUCATIVO
  {
    platform: "TikTok",
    topic: "Educativo",
    q: 'site:tiktok.com/@ energia solar erros instalação dicas'
  },
  {
    platform: "Instagram",
    topic: "Educativo",
    q: 'site:instagram.com/reel/ energia solar erros instalação'
  },
  {
    platform: "TikTok",
    topic: "Educativo",
    q: 'site:tiktok.com/@ dimensionamento sistema fotovoltaico inversor'
  },
  {
    platform: "Instagram",
    topic: "Educativo",
    q: 'site:instagram.com/reel/ projeto fotovoltaico dimensionamento'
  },

  // PROBLEMAS E OPORTUNIDADES COMERCIAIS
  {
    platform: "TikTok",
    topic: "Problemas do integrador",
    q: 'site:tiktok.com/@ integrador solar problemas obra equipe'
  },
  {
    platform: "Instagram",
    topic: "Problemas do integrador",
    q: 'site:instagram.com/reel/ integrador solar falta material obra'
  },
  {
    platform: "TikTok",
    topic: "Problemas do integrador",
    q: 'site:tiktok.com/@ energia solar retrabalho instalação'
  },
  {
    platform: "Instagram",
    topic: "Problemas do integrador",
    q: 'site:instagram.com/reel/ empresa solar erros prejuízo instalação'
  },

  // MATERIAIS E EQUIPAMENTOS
  {
    platform: "TikTok",
    topic: "Materiais",
    q: 'site:tiktok.com/@ material elétrico instalação solar'
  },
  {
    platform: "Instagram",
    topic: "Materiais",
    q: 'site:instagram.com/reel/ materiais elétricos energia solar'
  },
  {
    platform: "TikTok",
    topic: "Equipamentos",
    q: 'site:tiktok.com/@ inversor solar string instalação'
  },
  {
    platform: "Instagram",
    topic: "Equipamentos",
    q: 'site:instagram.com/reel/ estrutura fixação painel fotovoltaico'
  }
];

// ======================================================
// TERMOS PARA CLASSIFICAÇÃO E RELEVÂNCIA
// ======================================================

const SOLAR_TERMS = [
  "energia solar",
  "solar",
  "fotovolta",
  "painel solar",
  "placa solar",
  "usina solar",
  "inversor",
  "módulo solar",
  "integrador"
];

const BUSINESS_TERMS = [
  "integrador",
  "empresa",
  "terceirização",
  "terceirizada",
  "mão de obra",
  "equipe",
  "instalador",
  "instalação",
  "montagem",
  "obra",
  "planejamento",
  "gestão",
  "projeto",
  "dimensionamento",
  "manutenção",
  "vistoria",
  "comissionamento",
  "material elétrico",
  "retrabalho",
  "homologação",
  "cliente",
  "venda",
  "orçamento",
  "engenharia",
  "estrutura",
  "telhado"
];

const EDUCATIONAL_TERMS = [
  "como fazer",
  "dica",
  "erro",
  "aprenda",
  "tutorial",
  "passo a passo",
  "atenção",
  "cuidado",
  "problema",
  "solução",
  "vale a pena",
  "diferença",
  "entenda",
  "evite",
  "guia",
  "antes e depois",
  "o que fazer"
];

// ======================================================
// FUNÇÕES BÁSICAS
// ======================================================

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

function decode(value = "") {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCodePoint(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16))
    );
}

function extractTag(xml, name) {
  const regex = new RegExp(
    `<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,
    "i"
  );

  const match = xml.match(regex);

  return match ? decode(match[1].trim()) : "";
}

function cleanText(value = "") {
  return decode(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function safeDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

function normalizeUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);

    url.hash = "";

    const removeParams = [
      "igsh",
      "igshid",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "is_from_webapp",
      "sender_device"
    ];

    for (const param of removeParams) {
      url.searchParams.delete(param);
    }

    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function identifyPlatform(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();

    if (
      host === "tiktok.com" ||
      host.endsWith(".tiktok.com")
    ) {
      return "TikTok";
    }

    if (
      host === "instagram.com" ||
      host.endsWith(".instagram.com")
    ) {
      return "Instagram";
    }

    return null;
  } catch {
    return null;
  }
}

function isVideoUrl(rawUrl, platform) {
  try {
    const url = new URL(rawUrl);
    const pathname = url.pathname.toLowerCase();

    if (platform === "TikTok") {
      return (
        pathname.includes("/video/") ||
        pathname.startsWith("/@")
      );
    }

    if (platform === "Instagram") {
      return (
        pathname.includes("/reel/") ||
        pathname.includes("/p/")
      );
    }

    return false;
  } catch {
    return false;
  }
}

// ======================================================
// CLASSIFICAÇÃO DO CONTEÚDO
// ======================================================

function countMatches(text, terms) {
  const normalized = text.toLowerCase();

  return terms.filter(term =>
    normalized.includes(term.toLowerCase())
  );
}

function classifyContent(text, fallbackTopic) {
  const value = text.toLowerCase();

  if (
    value.includes("terceirização") ||
    value.includes("terceirizada") ||
    value.includes("mão de obra")
  ) {
    return "Terceirização";
  }

  if (
    value.includes("integrador") ||
    value.includes("empresa fotovoltaica")
  ) {
    return "Integradores";
  }

  if (
    value.includes("manutenção") ||
    value.includes("vistoria") ||
    value.includes("comissionamento")
  ) {
    return "Manutenção";
  }

  if (
    value.includes("planejamento") ||
    value.includes("gestão de obra")
  ) {
    return "Gestão de obras";
  }

  if (
    value.includes("material elétrico") ||
    value.includes("equipamento")
  ) {
    return "Materiais";
  }

  if (
    value.includes("instalação") ||
    value.includes("montagem")
  ) {
    return "Instalação";
  }

  if (
    value.includes("dimensionamento") ||
    value.includes("projeto")
  ) {
    return "Projetos";
  }

  return fallbackTopic || "Energia solar";
}

function calculateRelevance(text) {
  const solarMatches = countMatches(text, SOLAR_TERMS);
  const businessMatches = countMatches(text, BUSINESS_TERMS);
  const educationalMatches = countMatches(text, EDUCATIONAL_TERMS);

  let score = 0;

  score += Math.min(solarMatches.length * 8, 32);
  score += Math.min(businessMatches.length * 5, 40);
  score += Math.min(educationalMatches.length * 4, 20);

  // Prioriza conteúdos próximos do público da A.N.E.
  const priorityTerms = [
    "integrador",
    "terceirização",
    "mão de obra",
    "equipe",
    "instalação",
    "obra",
    "planejamento"
  ];

  for (const term of priorityTerms) {
    if (text.toLowerCase().includes(term)) {
      score += 3;
    }
  }

  return Math.min(score, 100);
}

function isRelevant(text) {
  const normalized = text.toLowerCase();

  const hasSolar = countMatches(
    normalized,
    SOLAR_TERMS
  ).length > 0;

  const hasBusinessContext = countMatches(
    normalized,
    BUSINESS_TERMS
  ).length > 0;

  return hasSolar && hasBusinessContext;
}

function generateContentAngle(text, category) {
  const value = text.toLowerCase();

  if (
    value.includes("terceirização") ||
    value.includes("mão de obra")
  ) {
    return "Quando vale a pena terceirizar a instalação solar?";
  }

  if (
    value.includes("integrador") ||
    value.includes("empresa fotovoltaica")
  ) {
    return "O que todo integrador solar precisa organizar para crescer?";
  }

  if (
    value.includes("falta material") ||
    value.includes("material elétrico")
  ) {
    return "Como evitar que a equipe pare a obra por falta de material?";
  }

  if (
    value.includes("retrabalho") ||
    value.includes("erro")
  ) {
    return "Erros de instalação que podem gerar retrabalho e prejuízo";
  }

  if (
    value.includes("planejamento") ||
    value.includes("gestão")
  ) {
    return "Por que o planejamento da obra faz diferença no resultado?";
  }

  if (category === "Manutenção") {
    return "O que observar na manutenção de um sistema fotovoltaico?";
  }

  if (category === "Instalação") {
    return "Boas práticas para uma instalação solar bem executada";
  }

  return "Uma dica prática para melhorar a operação de uma empresa solar";
}

// ======================================================
// BUSCA NO BING RSS
// ======================================================

async function fetchRss(query) {
  const url = new URL("https://www.bing.com/search");

  url.searchParams.set("format", "rss");
  url.searchParams.set("q", query.q);
  url.searchParams.set("setlang", "pt-BR");
  url.searchParams.set("cc", "BR");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; ANEViralRadar/2.0)",
      "Accept":
        "application/rss+xml, application/xml, text/xml"
    }
  });

  if (!response.ok) {
    throw new Error(`Bing RSS HTTP ${response.status}`);
  }

  return await response.text();
}

// ======================================================
// LEITURA DOS RESULTADOS
// ======================================================

function parseRss(xml, query) {
  const items = [
    ...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)
  ];

  const results = [];

  for (const match of items) {
    const item = match[1];

    const title = cleanText(extractTag(item, "title"));
    const rawLink = cleanText(extractTag(item, "link"));
    const description = cleanText(
      extractTag(item, "description")
    );
    const pubDate = extractTag(item, "pubDate");

    if (!rawLink || !/^https?:\/\//i.test(rawLink)) {
      continue;
    }

    const url = normalizeUrl(rawLink);

    if (!url) continue;

    const platform = identifyPlatform(url);

    if (!platform) continue;

    if (!isVideoUrl(url, platform)) {
      continue;
    }

    const combinedText = `${title} ${description}`;

    if (!isRelevant(combinedText)) {
      continue;
    }

    const category = classifyContent(
      combinedText,
      query.topic
    );

    const relevanceScore = calculateRelevance(
      combinedText
    );

    results.push({
      platform,
      url,
      title: title || "Vídeo encontrado em pesquisa pública",
      description: description.slice(0, 700),
      publishedAt: safeDate(pubDate),
      category,
      relevanceScore,
      contentAngle: generateContentAngle(
        combinedText,
        category
      ),
      tags: [
        category,
        "energia solar",
        "integradores",
        "A.N.E."
      ]
    });
  }

  return results;
}

// ======================================================
// CARREGAMENTO DOS DADOS EXISTENTES
// ======================================================

async function readJson(file, fallback) {
  try {
    const content = await fs.readFile(file, "utf8");
    return JSON.parse(content);
  } catch {
    return fallback;
  }
}

function createId(url) {
  return Buffer
    .from(url)
    .toString("base64url")
    .slice(0, 32);
}

// ======================================================
// EXECUÇÃO PRINCIPAL
// ======================================================

async function main() {
  await fs.mkdir(DATA, { recursive: true });

  const existing = await readJson(
    VIDEOS_FILE,
    []
  );

  const previousHistory = await readJson(
    HISTORY_FILE,
    []
  );

  const previousByUrl = new Map(
    existing
      .filter(video => video.url)
      .map(video => [
        normalizeUrl(video.url),
        video
      ])
  );

  const errors = [];
  const successfulQueries = [];

  let checked = 0;
  let newVideos = 0;

  const now = new Date().toISOString();

  console.log("======================================");
  console.log("ESPIÃO VIRAL A.N.E.");
  console.log("Iniciando pesquisa de conteúdo solar");
  console.log("======================================");

  for (const query of QUERIES) {
    console.log(
      `Pesquisando: ${query.platform} | ${query.topic}`
    );

    try {
      const xml = await fetchRss(query);
      const results = parseRss(xml, query);

      checked += results.length;
      successfulQueries.push(query);

      for (const result of results) {
        const prior = previousByUrl.get(result.url);

        const video = {
          id: prior?.id || createId(result.url),

          platform: result.platform,
          url: result.url,

          title: result.title,
          description: result.description,

          creator: prior?.creator || "",

          publishedAt:
            result.publishedAt ||
            prior?.publishedAt ||
            null,

          discoveredAt:
            prior?.discoveredAt ||
            now,

          source:
            "Bing RSS — pesquisa pública indexada",

          // Indica que o link veio de um resultado público.
          // Não significa que as métricas do vídeo foram verificadas.
          sourceVerified: true,

          views: prior?.views ?? null,
          likes: prior?.likes ?? null,
          comments: prior?.comments ?? null,

          relevanceScore: result.relevanceScore,

          category: result.category,
          tags: result.tags,
          contentAngle: result.contentAngle,

          viralStatus: "não verificado",

          metricsNote:
            "Visualizações, curtidas e compartilhamentos não foram fornecidos pelo feed e não são estimados.",

          lastSeenAt: now
        };

        if (!prior) {
          newVideos++;
        }

        previousByUrl.set(result.url, video);
      }
    } catch (error) {
      errors.push({
        platform: query.platform,
        topic: query.topic,
        query: query.q,
        error: String(error.message || error)
      });

      console.error(
        `Falha na pesquisa: ${error.message}`
      );
    }

    await sleep(REQUEST_DELAY_MS);
  }

  // ====================================================
  // ORDENAÇÃO E ARMAZENAMENTO
  // ====================================================

  const allVideos = [...previousByUrl.values()]
    .filter(video => video.url)
    .sort((a, b) => {
      const scoreDifference =
        (b.relevanceScore || 0) -
        (a.relevanceScore || 0);

      if (scoreDifference !== 0) {
        return scoreDifference;
      }

      return (
        new Date(b.discoveredAt || 0) -
        new Date(a.discoveredAt || 0)
      );
    })
    .slice(0, MAX_STORED_VIDEOS);

  const instagramCount = allVideos.filter(
    video => video.platform === "Instagram"
  ).length;

  const tiktokCount = allVideos.filter(
    video => video.platform === "TikTok"
  ).length;

  const relevantCount = allVideos.filter(
    video => (video.relevanceScore || 0) >= 30
  ).length;

  // ====================================================
  // STATUS DA EXECUÇÃO
  // ====================================================

  const runStatus =
    errors.length === QUERIES.length
      ? "error"
      : errors.length > 0
        ? "partial"
        : "success";

  const status = {
    lastRun: now,
    status: runStatus,

    queries: QUERIES.length,
    queriesSuccessful: successfulQueries.length,
    queriesFailed: errors.length,

    resultsChecked: checked,

    totalVideos: allVideos.length,
    newVideos,

    instagramVideos: instagramCount,
    tiktokVideos: tiktokCount,

    relevantVideos: relevantCount,

    minimumTarget: MINIMUM_TARGET,
    targetMet: relevantCount >= MINIMUM_TARGET,

    errors
  };

  // ====================================================
  // SALVAR ARQUIVOS JSON
  // ====================================================

  await fs.writeFile(
    VIDEOS_FILE,
    JSON.stringify(allVideos, null, 2) + "\n"
  );

  await fs.writeFile(
    STATUS_FILE,
    JSON.stringify(status, null, 2) + "\n"
  );

  const history = [
    ...previousHistory,
    {
      date: now,
      status: runStatus,
      totalVideos: allVideos.length,
      newVideos,
      resultsChecked: checked,
      relevantVideos: relevantCount
    }
  ].slice(-180);

  await fs.writeFile(
    HISTORY_FILE,
    JSON.stringify(history, null, 2) + "\n"
  );

  // ====================================================
  // RELATÓRIO FINAL
  // ====================================================

  console.log("");
  console.log("======================================");
  console.log("RESULTADO DO RADAR");
  console.log("======================================");

  console.log(
    JSON.stringify(status, null, 2)
  );

  console.log("");
  console.log(`Total armazenado: ${allVideos.length}`);
  console.log(`Novos vídeos: ${newVideos}`);
  console.log(`Instagram: ${instagramCount}`);
  console.log(`TikTok: ${tiktokCount}`);
  console.log(`Relevantes: ${relevantCount}`);
  console.log(`Meta de ${MINIMUM_TARGET}: ${
    status.targetMet ? "ATINGIDA" : "AINDA NÃO ATINGIDA"
  }`);

  console.log("======================================");

  // Só falha completamente se nenhuma pesquisa funcionar.
  // Falhas isoladas não impedem o salvamento dos resultados.
  if (successfulQueries.length === 0) {
    throw new Error(
      "Todas as pesquisas falharam. Verifique o acesso ao Bing RSS."
    );
  }
}

main().catch(error => {
  console.error("ERRO NO RADAR:", error);
  process.exitCode = 1;
});
