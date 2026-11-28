import fs from "node:fs/promises";
import path from "node:path";

const ROOT=process.cwd();
const DATA=path.join(ROOT,"data");
const QUERIES=[
  {platform:"TikTok",lang:"pt-BR",q:'site:tiktok.com/@ ("energia solar" OR "instalação solar" OR "integrador solar")'},
  {platform:"Instagram",lang:"pt-BR",q:'site:instagram.com/reel/ ("energia solar" OR "instalação fotovoltaica" OR "integrador solar")'},
  {platform:"TikTok",lang:"en",q:'site:tiktok.com/@ ("solar panel installation" OR "solar contractor" OR "solar installation")'},
  {platform:"Instagram",lang:"en",q:'site:instagram.com/reel/ ("solar panel installation" OR "solar installation")'},
  {platform:"TikTok",lang:"es",q:'site:tiktok.com/@ ("instalación solar" OR "paneles solares" OR "instalador solar")'},
  {platform:"Instagram",lang:"es",q:'site:instagram.com/reel/ ("instalación solar" OR "paneles solares")'},
  {platform:"TikTok",lang:"pt-BR",q:'site:tiktok.com/@ ("inversor solar" OR "obra fotovoltaica" OR "manutenção solar")'},
  {platform:"Instagram",lang:"pt-BR",q:'site:instagram.com/reel/ ("bastidores energia solar" OR "obra fotovoltaica" OR "manutenção solar")'}
];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const decode=s=>String(s||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
function tag(xml,name){const m=xml.match(new RegExp(`<${name}(?:\\\\s[^>]*)?>([\\\\s\\\\S]*?)<\\\\/${name}>`,"i"));return m?decode(m[1].trim()):""}
function relevance(text){const terms=["energia solar","solar","fotovolta","integrador","instalação","instalación","paneles solares","solar panel","inversor","manutenção","maintenance","obra","installer"];const t=text.toLowerCase();const hits=terms.filter(x=>t.includes(x)).length;return Math.min(99,Math.round(20+hits*9))}
function normalizeUrl(raw){try{const u=new URL(raw);u.hash="";for(const k of [...u.searchParams.keys()])if(k.startsWith("utm_")||["igsh","is_from_webapp","sender_device"].includes(k))u.searchParams.delete(k);return u.toString().replace(/\/$/,"")}catch{return raw}}
function identify(url){if(/(^|\.)tiktok\.com$/i.test(new URL(url).hostname))return "TikTok";if(/(^|\.)instagram\.com$/i.test(new URL(url).hostname))return "Instagram";return null}
async function fetchRss(query){
  const url=`https://www.bing.com/search?format=rss&q=${encodeURIComponent(query.q)}&setlang=${encodeURIComponent(query.lang)}`;
  const res=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 (compatible; ANEViralRadar/1.0; +https://github.com/)","Accept":"application/rss+xml,application/xml,text/xml"}});
  if(!res.ok)throw new Error(`Bing RSS HTTP ${res.status}`);
  return await res.text();
}
await fs.mkdir(DATA,{recursive:true});
const videosFile=path.join(DATA,"videos.json"),statusFile=path.join(DATA,"radar-status.json"),historyFile=path.join(DATA,"history.json");
let existing=[];try{existing=JSON.parse(await fs.readFile(videosFile,"utf8"))}catch{}
const byUrl=new Map(existing.map(v=>[normalizeUrl(v.url),v]));
let errors=[],newCount=0,checked=0;
for(const query of QUERIES){
  try{
    const xml=await fetchRss(query);
    const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(m=>m[1]);
    for(const item of items){
      const title=tag(item,"title"),link=tag(item,"link"),description=tag(item,"description"),pubDate=tag(item,"pubDate");
      if(!link||!/^https?:\/\//i.test(link))continue;
      let platform=identify(link);
      if(!platform)continue;
      checked++;
      const url=normalizeUrl(link);
      const prior=byUrl.get(url);
      const candidate={id:prior?.id||Buffer.from(url).toString("base64url").slice(0,24),platform,url,title:title.replace(/ - (TikTok|Instagram).*$/i,"").slice(0,240),description:description.replace(/<[^>]+>/g," ").slice(0,500),creator:prior?.creator||"",publishedAt:pubDate?new Date(pubDate).toISOString():null,discoveredAt:prior?.discoveredAt||new Date().toISOString(),source:"Bing RSS — pesquisa pública indexada",sourceVerified:true,views:prior?.views??null,likes:prior?.likes??null,comments:prior?.comments??null,relevanceScore:relevance(`${title} ${description}`),metricsNote:"Métricas de popularidade não fornecidas pelo feed; não inferidas.",lastSeenAt:new Date().toISOString()};
      if(!prior)newCount++;
      byUrl.set(url,{...prior,...candidate});
    }
  }catch(e){errors.push({query:query.q,error:String(e.message||e)});}
  await sleep(900);
}
const all=[...byUrl.values()].sort((a,b)=>(b.relevanceScore||0)-(a.relevanceScore||0)||new Date(b.discoveredAt)-new Date(a.discoveredAt));
const run={lastRun:new Date().toISOString(),status:errors.length===QUERIES.length?"error":errors.length?"partial":"success",queries:QUERIES.length,queriesFailed:errors.length,resultsChecked:checked,totalVideos:all.length,newVideos:newCount,errors};
await fs.writeFile(videosFile,JSON.stringify(all,null,2)+"\n");
await fs.writeFile(statusFile,JSON.stringify(run,null,2)+"\n");
let history=[];try{history=JSON.parse(await fs.readFile(historyFile,"utf8"))}catch{}
history.push({date:run.lastRun,totalVideos:all.length,newVideos:newCount,resultsChecked:checked,status:run.status});
history=history.slice(-180);
await fs.writeFile(historyFile,JSON.stringify(history,null,2)+"\n");
console.log(JSON.stringify(run,null,2));
if(errors.length===QUERIES.length)process.exitCode=1;
