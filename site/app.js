"use strict";
const {cards, items, sources, synced, manual, units, quiz, weights} = window.ATLAS;
const repo = "https://github.com/Sebastian-Bian/quant-research-observatory";
const $ = s => document.querySelector(s);
const esc = t => String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icons = {
  book:"M12 6C9 3 5 3 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2Zm0 0v14",
  mark:"M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z",
  signal:"M2 12h5l3-8 4 16 3-8h5",
  arrow:"M4 12h16m-6-6 6 6-6 6",
  right:"m9 5 7 7-7 7", external:"M6 18 18 6M7 6h11v11",
  close:"m5 5 14 14M19 5 5 19",search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  github:"M12 .9a11.3 11.3 0 0 0-3.57 22.02c.57.1.77-.25.77-.55v-2.1c-3.13.68-3.8-1.33-3.8-1.33-.51-1.31-1.25-1.66-1.25-1.66-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1 1.73 2.65 1.23 3.3.94.1-.73.39-1.23.72-1.52-2.5-.28-5.14-1.25-5.14-5.58 0-1.24.44-2.25 1.16-3.04-.12-.28-.5-1.44.11-3.01 0 0 .95-.3 3.11 1.16a10.8 10.8 0 0 1 5.65 0c2.16-1.46 3.1-1.16 3.1-1.16.63 1.57.24 2.73.12 3.01.73.79 1.16 1.8 1.16 3.04 0 4.34-2.64 5.29-5.16 5.57.4.35.77 1.04.77 2.1v3.1c0 .3.2.65.78.55A11.3 11.3 0 0 0 12 .9Z",
  pencil:"m3 21 5-1 13-13-4-4L4 16Zm11-15 4 4",
  layers:"m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5",
  clock:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-5v5l3 2",
  bars:"M4 20v-4m5 4v-9m5 9V7m5 13V3",
};
function icon(name,size=18,fill=false){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill||name==="github"?"currentColor":"none"}" stroke="currentColor" stroke-width="${name==="github"?0:1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}
for(const p of cards) p.oversight ||= "待查审稿记录";
const nav = {home:"研究总览",library:"前沿文库",learn:"学习路径",review:"评审体系",sources:"信息源",saved:"我的收藏"};
const directions={P:"P 实证",Q:"Q 定价","交叉":"P × Q","待分":"待分","共通":"共通"};
const src = Object.fromEntries(sources.map(s=>[s.key,s]));
const all = [...cards,...items], byId = new Map(all.map(x=>[x.id,x]));
const human = d=>d?new Date(Date.parse(d)+8*3600000).toISOString().slice(0,16).replace("T"," "):"尚无成功记录";
const ext=(url,text,cls="textlink")=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}${icon("external",15)}</a>`;
const doc=(file,text)=>ext(repo+"/blob/main/docs/"+file+".md",text,"outline");
const jump=(href,text,cls="textlink")=>`<a class="${cls}" href="#${href}">${esc(text)}${icon("arrow",16)}</a>`;
const badge=t=>`<span class="badge ${t==="交叉"?"cross":esc(t)}">${directions[t]||esc(t)}</span>`;
const yearDate=d=>esc(d.replaceAll("-","."));
const chips=l=>l.filter(Boolean).map(x=>`<span class="label">${esc(x)}</span>`).join(" ");
const panelHead=(title,ico,extra="")=>`<div class="panel-head"><h2>${icon(ico,22)}${title}</h2>${extra}</div>`;
const pageHead=(title,sub,extra="")=>`<div class="pagehead"><div><h1>${title}</h1><p class="muted">${sub}</p></div>${extra}</div>`;
const notesKey="quant-atlas-v1";
let local={saved:{},notes:{},done:[]}, page="", displayed=20, prevHash="", focused, scrollBefore;
try{local={...local,...JSON.parse(localStorage.getItem(notesKey)||"{}")};}catch{}
function persist(){
  try{localStorage.setItem(notesKey,JSON.stringify(local));}
  catch{alert("浏览器未能保存，请导出备份。")}
}
const saved=id=>Boolean(local.saved[id]);
function mark(p){
  return `<button type="button" class="save ${saved(p.id)?"saved":""}" aria-pressed="${saved(p.id)}" aria-label="${saved(p.id)?"取消收藏":"收藏论文"}" title="${saved(p.id)?"取消收藏":"收藏论文"}" data-save="${p.id}">${icon("mark",19,saved(p.id))}</button>`;
}
function download(name,obj){
  const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function trackbar(key,options,active){
  return `<div class="trackbar">${Object.entries(options).map(([v,t])=>`<button data-key="${key}" data-val="${v}" class="${v===active?"active":""}" aria-pressed="${v===active}">${t}</button>`).join("")}</div>`;
}
const tNames={all:"全部",P:"P 实证",Q:"Q 定价","交叉":"P × Q"};
function renderNav(){
  $("#nav").innerHTML=Object.entries(nav).slice(0,5).map(([v,t])=>`<a class="${page===v?"active":""}" href="#${v}">${t}</a>`).join("");
  $("#actions").innerHTML=`<a href="#saved" class="${page==="saved"?"active":""}" aria-label="我的收藏">${icon("mark",19)}<span>我的收藏</span></a><i class="sep"></i><a href="${repo}" target="_blank" rel="noopener" aria-label="GitHub">${icon("github",21)}</a>`;
}

// Decorative analytic surface. It does not encode a market series.
function surface(){
  const el=$("#surface");if(!el)return;
  const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2.5,window.devicePixelRatio||1.5);
  el.width=w*dpr;el.height=h*dpr;
  const c=el.getContext("2d");c.scale(w*dpr/920,h*dpr/220);
  let seed=117;
  function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let i=0;i<360;i++){
    c.fillStyle=`rgba(143,200,255,${rand()*.48})`;
    c.beginPath();c.arc(160+rand()*760,rand()*220,rand()*.97,0,7);c.fill();
  }
  c.strokeStyle="#8fb7ff19";c.lineWidth=.65;
  for(let i=0;i<22;i++){
    c.beginPath();c.moveTo(90+i*56,226);c.lineTo(420+i*56,-5);c.stroke();
  }
  for(let i=0;i<11;i++){
    c.beginPath();c.moveTo(10,95+i*26);c.lineTo(930,-38+i*26);c.stroke();
  }
  function point(i,j){
    const t=j/75,x=i*5.4+166*t-26;
    const g=(a,b)=>Math.exp(-(((x-a)/b)**2));
    const y=128+98*t-115*g(622+106*t,99+26*t)*(1-.44*t)-68*g(367+88*t,91+17*t)*(1-t*.81)
      +31*Math.sin(x/74+t*5.7)-69*g(962,93)+13*Math.sin(t*8+x/80);
    return [x,y];
  }
  for(let j=0;j<=75;j++){
    const t=j/75;
    const gradient=c.createLinearGradient(90,0,930,0);
    gradient.addColorStop(0,"#779aff00");gradient.addColorStop(.26,"#5088ff");gradient.addColorStop(.48,"#93caff");gradient.addColorStop(.66,"#5cf0ff");gradient.addColorStop(.86,"#819aff");gradient.addColorStop(1,"#b7d5ff");
    c.strokeStyle=gradient;c.fillStyle=gradient;
    c.globalAlpha=.21+.16*Math.cos(t*5.7);
    c.lineWidth=j%5===0?.9:.55;c.beginPath();
    for(let i=0;i<=180;i++){const [x,y]=point(i,j);c.lineTo(x,y)}
    c.stroke();
    c.globalAlpha=.29+.59*(1-t)**.8;
    for(let i=0;i<=180;i++){
      const [x,y]=point(i,j);if(x<132||x>922)continue;
      c.beginPath();c.arc(x,y,j%4===0?1.01:.59,0,7);c.fill();
    }
  }
  c.strokeStyle="#95c6ff";c.lineWidth=.6;c.globalAlpha=.2;
  for(let i=32;i<=178;i+=3){c.beginPath();for(let j=0;j<=75;j++)c.lineTo(...point(i,j));c.stroke()}
  c.globalAlpha=1;
  for(const [i,j] of [[73,13],[112,19],[130,11],[138,55],[80,57],[149,22],[92,37]]){
    const [x,y]=point(i,j); const glow=c.createRadialGradient(x,y,0,x,y,12);
    glow.addColorStop(0,"#d2ffffcc");glow.addColorStop(1,"#5eecff00");c.fillStyle=glow;c.fillRect(x-12,y-12,24,24);
    c.fillStyle="#e4ffff";c.beginPath();c.arc(x,y,2,0,7);c.fill();
  }
  const fade=c.createLinearGradient(25,0,420,0);fade.addColorStop(0,"#000");fade.addColorStop(1,"#0000");
  c.globalCompositeOperation="destination-out";c.fillStyle=fade;c.fillRect(0,0,440,220);
}
window.addEventListener("resize",surface);

function art(p){
  const [bg,fg]=({P:["#e9f1ff","#2865de"],Q:["#f1ebff","#7753db"],"交叉":["#e1f6f2","#0d978c"]})[p.track];
  let lines="",randomSeed=12;
  const rand=()=>((randomSeed=randomSeed*16807%2147483647)/2147483647);
  const path=(fn,a=.7,width=.8)=>{let d="";for(let i=0;i<123;i++)d+=(i?"L":"M")+i+" "+fn(i).toFixed(1);return `<path d="${d}" opacity="${a}" stroke-width="${width}"/>`;};
  if(p.track==="Q"){
    for(let j=0;j<25;j++)lines+=path(i=>37+2.3*j+29*Math.sin(.047*i+.068*j)-40*Math.exp(-(((i-75-j)/29)**2)),.32+j*.02);
  }else if(p.track==="交叉"){
    for(let j=0;j<24;j++)lines+=path(i=>69+.92*(j-12)+(34*Math.sin(.09*i+j*.08)+13*Math.sin(.15*i+j*.2))*Math.exp(-(((i-56)/50)**2)),.28+j*.025);
  }else if(p.id==="implementable-frontier"||p.id.includes("replication")){
    for(let i=0;i<240;i++){const x=rand()*104+9,y=112-8.2*Math.sqrt(x-8)+rand()*36-12;lines+=`<circle cx="${x}" cy="${y}" r="${rand()*1.35+.4}" fill="${fg}" opacity="${.1+rand()*.46}" stroke="none"/>`;}
    for(let j=0;j<7;j++)lines+=path(x=>115-9.6*Math.sqrt(x+1)+j*3.4,.89-j*.1,j?1:1.7);
  }else{
    for(let j=0;j<13;j++){let z=0;lines+=path(i=>{z=.93*z+(rand()-.5)*11;return 88-i*.45+z+Math.sin(.11*i)*11+j-6},j===12?.95:.22,j===12?1.6:.7);}
  }
  return `<div class="art" aria-hidden="true"><svg viewBox="0 0 122 127" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" style="background:${bg}" fill="none" stroke="${fg}">${Array.from({length:9},(_,i)=>`<path stroke-width=".4" opacity=".18" d="M0 ${i*16}h122M${i*16} 0v127"/>`).join("")}${lines}</svg></div>`;
}
function gradeLine(p){
  return `<span class="score ${p.hold||p.score<55?"low":p.score<75?"mid":""}">${icon("bars",14)}${p.score} 分 · ${p.level}</span>`;
}
function card(p){
  return `<article data-open="${p.id}" class="pcard">${art(p)}<div class="ptext">
    <div class="byline">${badge(p.track)}<span>${esc(p.venue)}</span><time>${yearDate(p.date)}</time></div>
    <h3><a href="#paper/${p.id}" class="titlelink">${esc(p.zh)}</a></h3><p>${esc(p.delta)}</p>
    <div class="tags">${gradeLine(p)}<i class="tagsep"></i>${esc(p.topic)} · ${esc(p.asset)} · ${p.scope==="全文"?"正文核对":"仅摘要"}</div>
    </div>${mark(p)}</article>`;
}
function timeline(p){
  const source=src[p.source];
  return `<article data-open="${p.id}" class="lineitem ${p.source==="arXiv"?"pre":source.kind==="期刊题录"?"":"working"}">
  <div class="byline"><time>${yearDate(p.date)}</time> · <strong>${esc(p.source)}</strong> · ${source.kind}</div>
  <h4><a class="titlelink" href="#paper/${p.id}">${esc(p.title)}</a></h4></article>`;
}
let homeTrack="all";
function home(){
  const ok=sources.filter(s=>s.ok).length;
  const late=Date.now()-Date.parse(synced)>12*3600000;
  const health=late?"同步延迟":ok===sources.length?"监测正常":ok?"部分源延迟":"同步异常";
  const newest=cards.filter(p=>!p.hold).sort((a,b)=>b.date.localeCompare(a.date));
  const notable=["implementable-frontier",newest.find(p=>p.track==="Q")?.id,newest.find(p=>p.track==="交叉")?.id,...newest.slice(0,2).map(p=>p.id),"china-anomaly-replication","forecast-static-hedge","retail-limit-orders"];
  const ranking=[...new Set([...notable.map(k=>byId.get(k)).filter(p=>p&&!p.hold),...newest])];
  const seenSources=new Map();
  const latest=items.filter(p=>{
    if(p.priority<2)return false;
    const n=seenSources.get(p.source)||0;
    seenSources.set(p.source,n+1);return n<(src[p.source].kind==="期刊题录"?2:1);
  }).slice(0,7);
  $("#main").innerHTML=`
  <section class="hero"><canvas id="surface" aria-hidden="true"></canvas>
  <a href="#sources" class="status"><i class="dot ${late||ok!==sources.length?"warn":""}"></i><b class="${late||ok!==sources.length?"warn":""}">${health}</b> <span>·</span> 最近同步 ${human(synced).replaceAll("-",".")} (UTC+8)</a>
  <h1>量化金融前沿</h1>
  <div class="metrics">
    ${[["sources",sources.length,"监测源"],["library/new",items.length.toLocaleString("en-US"),"待研读"],["library",cards.length,"精选研读"]].map(([to,n,t])=>`<a href="#${to}" class="metric"><strong>${n}</strong>${t}</a>`).join("")}
  </div></section>
  <div class="grid"><section class="panel">
  ${panelHead("精选研读","book",trackbar("homeTrack",tNames,homeTrack))}
  <div class="inset sectionline">${ranking.filter(p=>homeTrack==="all"||p.track===homeTrack).slice(0,6).map(card).join("")}</div>
  ${jump("library","浏览全部研读","more")}</section>
  <aside><section class="panel">${panelHead("最新收录","signal",jump("library/new","查看全部"))}
  <div class="stream">${latest.map(timeline).join("")}</div></section>
  <section class="panel pad prose"><h3>从独立复核开始</h3><p>先用 6 道题检查信息时点、检验次数、执行缺口和无套利定价。按答题结果选择学习单元。</p><br>${jump("learn","开始闭卷诊断","smallbtn")}</section></aside></div>`;
  surface();
}

const sortNames={latest:"发表日期 ↓",priority:"初筛优先度 ↓",score:"研读分数 ↓",seen:"收录时间 ↓"};
const criteria=["问题匹配","增量证据","稳健性","复现条件","实施条件"];
let filters={};
function select(key,label,opts){
  return `<select aria-label="${label}" data-filter="${key}"><option value="">${label}</option>${opts.map(x=>`<option value="${esc(x)}" ${filters[key]===x?"selected":""}>${esc(x)}</option>`).join("")}</select>`;
}
function queueRow(p){
  return `<article class="item" data-open="${p.id}">
  <div class="byline">${badge(p.track)}${esc(p.source)} · ${src[p.source].kind} · ${yearDate(p.date)} <span class="label">${p.priority>=5?"优先核查":p.priority>=3?"相关候选":"宽口径"}</span></div>
  <h3><a class="titlelink" href="#paper/${p.id}">${esc(p.title)}</a></h3>
  <p>${esc([p.topic,...[p.market,p.asset].filter(t=>t!=="未识别"),...p.methods,...p.hints].join(" · "))}</p>${mark(p)}</article>`;
}
function library(view,sourceKey){
  const collection=page==="saved", raw=view==="new";
  const entries=collection?Object.values(local.saved).map(p=>byId.get(p.id)||p):raw?items:cards;
  filters={track:"all",q:"",sort:raw?"latest":collection?"latest":"score",source:sourceKey&&src[sourceKey]?sourceKey:""};
  displayed=20;
  const unique=k=>[...new Set(entries.map(p=>p[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"zh"));
  const kinds=raw?["latest","priority","seen"]:collection?["latest","score"]:["score","latest"];
  $("#main").innerHTML=`${collection?pageHead("我的收藏","收藏、复核笔记和学习进度仅存于当前浏览器。",'<button class="outline" data-export>导出学习记录 ↓</button>'):
  pageHead("前沿文库",raw?"按题名与可见摘要初筛，标签可能有误。打开题录核实方法和证据。":"逐篇核对原文或摘要。评分分配复核时间，未进行独立复现。",trackbar("view",{"cards":"精选研读 "+cards.length,"new":"最新收录 "+items.length},raw?"new":"cards"))}
  <section class="panel">
  <div class="tools">
  <div class="between">${trackbar("track",raw?{...tNames,"待分":"待分"}:tNames,"all")}
  <label class="search">${icon("search",18)}<input id="query" type="search" aria-label="搜索文库" placeholder="搜标题、作者、方法、DOI…" autocomplete="off"></label></div>
  <div class="filters">${select("market","全部市场",unique("market"))}${select("asset","全部资产",unique("asset"))}${select("topic","全部主题",unique("topic"))}
  ${raw?select("source","全部来源",unique("source"))+select("kind","出版类型",[...new Set(entries.map(p=>src[p.source].kind))]):select("scope","阅读范围",["全文","摘要"])+select("level","研读价值",unique("level"))+select("oversight","审稿线索",unique("oversight"))}
  <button class="textlink" id="reset">清除筛选</button></div></div>
  <div class="between stats"><span id="count" aria-live="polite"></span><select data-filter="sort" aria-label="排序">${kinds.map(x=>`<option value="${x}">${sortNames[x]}</option>`).join("")}</select></div>
  <div id="results" class="inset"></div><button class="more" id="more">加载更多 ${icon("arrow",16)}</button></section>`;
  function apply(){
    const result=entries.filter(p=>{
      for(const [k,v] of Object.entries(filters)){
        if(!v||v==="all"||k==="sort")continue;
        if(k==="q"){
          const words=Object.values(p).join(" ").toLowerCase()+" "+(src[p.source]?.name||"").toLowerCase();
          if(!v.trim().toLowerCase().split(/\s+/).every(w=>words.includes(w)))return false;
        }else if((k==="kind"?src[p.source]?.kind:p[k])!==v)return false;
      }
      return true;
    }).sort((a,b)=>(filters.sort==="score"?(b.score||0)-(a.score||0):filters.sort==="priority"?b.priority-a.priority:filters.sort==="seen"?b.seen.localeCompare(a.seen):0)||b.date.localeCompare(a.date));
    $("#count").textContent=`共 ${result.length} 篇 · 显示 ${Math.min(displayed,result.length)} 篇`;
    $("#results").innerHTML=result.slice(0,displayed).map(p=>p.zh?card(p):queueRow(p)).join("")||`<div class="empty">${collection&&!entries.length?"还没有收藏。点击论文旁的书签即可保存。":"未找到匹配的研究，请调整筛选条件。"}</div>`;
    $("#more").style.display=result.length>displayed?"flex":"none";
  }
  $("#query").oninput=e=>{filters.q=e.target.value;displayed=20;apply()};
  document.querySelectorAll("[data-filter]").forEach(el=>el.onchange=()=>{filters[el.dataset.filter]=el.value;displayed=20;apply()});
  document.querySelectorAll('[data-key="track"]').forEach(el=>el.onclick=()=>{
    filters.track=el.dataset.val;displayed=20;
    el.parentNode.querySelectorAll("button").forEach(b=>{b.classList.toggle("active",b===el);b.setAttribute("aria-pressed",b===el)});apply();
  });
  $("#reset").onclick=()=>library(view);
  $("#more").onclick=()=>{displayed+=30;apply()};apply();
}
function learn(){
  const route=k=>Number(k)<5?"core":Number(k)<10?"physical":Number(k)<14?"pricing":"bridge";
  $("#main").innerHTML=`${pageHead("学习路径","先闭卷定位缺口，再按 P、Q 两条路径完成独立实验。",doc("learning","打开完整学习手册"))}
  <div class="grid"><div>
  <section class="panel pad"><h2 class="heading">${icon("pencil",21)}闭卷诊断</h2>
  <p class="small" style="margin:9px 0 18px">每题 10 分钟。先在纸上写答案和假设，再展开核对。未通过时转到指定单元。</p>
  ${quiz.map(([name,q,target,a])=>`<details><summary>${esc(name)}</summary><div class="content">
  <p>${esc(q)}</p><details style="margin-top:13px"><summary>核对答案</summary><p>${esc(a)}</p>
  <div class="tags">建议补习 ${target.split("、").map(i=>`<button data-unit="${i}" class="smallbtn">单元 ${i}</button>`).join("")}</div></details></div></details>`).join("")}
  </section>
  <section class="panel pad"><div class="between" style="margin-bottom:16px"><h2>研究训练</h2><span class="small" id="progress">已验收 ${local.done.length} / ${units.length}</span></div>
  ${units.map(u=>`<details id="unit-${u.id}"><summary>${u.id} ${badge(u.track)} ${esc(u.title)}</summary>
  <div class="content"><div class="tags">${chips(u.concepts)}</div>
  ${[["目标",u.goal],["独立实验",u.exercise],["易错点",u.trap],["验收",u.pass]].map(([t,s])=>`<p><strong>${t}　</strong>${esc(s)}</p>`).join("")}
  <div class="between" style="margin-top:15px;flex-wrap:wrap"><label class="flex"><input type="checkbox" data-done="${u.id}" ${local.done.includes(u.id)?"checked":""}>已独立通过验收</label>
  ${ext(repo+"/blob/main/docs/learning.md#"+route(u.id),"展开完整课程")}</div></div>
  </details>`).join("")}</section></div>
  <aside>
  <div class="panel pad prose"><h3>第一周，先做两次练习</h3><p>第一次用 45 分钟做 A–D 题，圈出无法解释的步骤。第二次用 45 分钟做 E、F 两题，从空白脚本复算一道错题，再解释一个能使结论反转的条件。</p><p>一周后换一组参数重做，不看 AI 的推导。</p></div>
  <div class="panel pad prose"><h3>按问题选择路线</h3><p><b>共通 01–04</b><br>逻辑、投影、信息时点与统计推断。</p><p><b>P 实证 05–09</b><br>预测、验证、因果、组合、执行。</p>
  <p><b>Q 定价 10–13</b><br>复制、随机分析、数值方法与曲面。</p>
  <p><b>交叉 14–16</b><br>对冲、跨市场迁移与独立复现。</p></div>
  <div class="panel pad prose"><h3>配套实验</h3>${[["point-in-time-equity-research","点时选股与费用"],["portfolio-rebalancing-lab","调仓与执行缺口"],["option-pricing-lab","定价与数值收敛"]].map(([slug,t])=>`<p>${ext("https://github.com/Sebastian-Bian/"+slug,t)}</p>`).join("")}</div>
  </aside></div>`;
}
function review(){
  $("#main").innerHTML=`${pageHead("评审体系","先查证据和否决条件，再为下一次阅读或实验分配时间。",doc("review","打开完整评审手册"))}
  <div class="grid"><div>
  <section class="panel pad prose"><h3>01　出处与证据分开记录</h3>
  <p>正式期刊研究优先核对出版版本、文章类型与勘误。工作论文、央行研究、预印本分别保留身份。来源权威度只影响检索顺序，外审记录需要另查。</p>
  <p>题录只用于发现问题。摘要只能支持作者明示的主张。“正文核对”表示对照了关键段落或图表，未逐行复算。研究卡由 AI 辅助整理和初评，未邀请外部专家背书。</p>
  <h3>02　四个角色交叉复核</h3>
  ${[["文献审查","版本、撤稿与更正、最强前作和原文位置。"],["方法审查","P 检查信息集、试验次数与样本外切分。Q 核对鞅条件、边界和可解特例。"],["实施审查","按相同信息、费用、资金和延迟比较。分开报告模型精度与决策结果。"],["反方复核","先写足以推翻结论的观察，再用低成本替代解释挑战结果。"]].map(([r,t])=>`<p><strong>${r}　</strong>${t}</p>`).join("")}
  <h3>03　校准评分</h3><p>0 分表示未知或无支持，1 分只有方向性信息，2 分有可辨认的对照，3 分有较充分证据，4 分需强证据。分数按权重折算为百分制，不能解释为预期收益或成功概率。</p>
  <p>75 分起、核到正文且后四项均达到 2 才能立项复核。55 分起为优先精读，其他为背景跟踪。未来信息、测试污染、违反无套利或证据被撤回等会暂停使用相应结论。</p></section>
  <section class="panel pad prose"><h3>自动收录如何排序</h3><p>规则命中研究主题加 2，期刊题录加 1，检出方法词加 1，检出验证线索每类加 1、最多 2。5–6 为优先核查，3–4 为相关候选，其余保留宽口径。摘要缺失会影响排序。词语出现并不证明作者做过对应检验。</p></section></div>
  <aside class="panel pad"><h2>试评一篇论文</h2><p class="small" style="margin:10px 0">调整五项分数，查看建议的下一步。</p>
  <form id="scoreform">${criteria.map((name,i)=>`<label class="field">${name} ${weights[i]}%<input aria-label="${name}" type="range" min="0" max="4" value="${[4,3,2,2,1][i]}"><b></b></label>`).join("")}
  <p style="margin:14px 0"><label class="flex"><input type="checkbox" id="full" checked>已核对正文证据</label></p>
  <label class="flex"><input type="checkbox" id="hold">存在硬性否决条件</label>
  <div class="tint" id="verdict" aria-live="polite"></div></form><p class="small">试评仅在本页生效，不修改公开评分。</p></aside></div>`;
  function update(){
    const scores=Array.from(document.querySelectorAll(".field input"),el=>{el.nextElementSibling.textContent=el.value;return +el.value});
    const n=Math.round(scores.reduce((sum,v,i)=>sum+v*weights[i],0)/4);
    const level=$("#hold").checked?"暂停使用":n>=75&&$("#full").checked&&Math.min(...scores.slice(1))>=2?"立项复核":n>=55?"优先精读":"背景跟踪";
    $("#verdict").innerHTML=`<h2>${n} 分　${level}</h2>`;
  }
  $("#scoreform").oninput=update;update();
}
function sourcePage(){
  const ok=sources.filter(s=>s.ok).length;
  $("#main").innerHTML=`${pageHead("信息源","按计划每 4 小时检查公开元数据。来源延迟、抓取失败和日期精度都会影响覆盖。",doc("sources","查看补充检索指南"))}
  <section class="panel pad"><div class="between" style="flex-wrap:wrap"><h2>自动监测 · ${ok} / ${sources.length} 正常</h2>${ext(repo+"/actions/workflows/radar.yml","查看运行日志")}</div>
  <p class="small" style="margin:10px 0 20px">各行显示最近成功时间（UTC+8）和仍在文库的候选数量。失败时保留缓存。期刊按 Crossref 登记窗口抓取，未全量回溯。${Date.now()-Date.parse(synced)>43200000?"已超过 12 小时未同步。":""}</p>
  ${sources.map(s=>`<div class="source"><div><strong>${esc(s.key)}　${esc(s.focus)}</strong><br>${ext(s.url,s.name)}</div><div class="small">${s.kind}</div><div class="small"><i class="dot ${s.ok?"":"warn"}"></i>${s.ok?"正常":s.checked?"本轮失败":"尚未检测"}<br>${human(s.last)}</div>
  ${jump("library/new/"+s.key,"候选 "+items.filter(p=>p.source===s.key).length+" 篇","smallbtn")}</div>`).join("")}
  </section>
  <section class="panel pad"><h2>补充查阅 · ${manual.length} 个入口</h2><p class="small" style="margin:12px 0 17px">这些网站需单独查阅或订阅，未计入自动监测。</p>
  ${manual.map(s=>`<div class="source">${ext(s.url,s.name)}<span>${esc(s.focus)}</span><span>${esc(s.region)}</span><span class="small">${esc(s.frequency)}</span></div>`).join("")}</section>`;
}

const advice={
  "执行与微观结构":["09","同一批母单和决策中价下，补上未成交量与机会成本，比较执行缺口和尾部。"],
  "期权与对冲":["13","冻结利率曲线、报价清洗和调仓频率。分开比较拟合误差与离散对冲损益。"],
  "利率与信用":["11","统一计价货币、久期和现金流时点，检查利率曲线外推和违约回收假设。"],
  "组合与配置":["08","将同一预测送入等权与受约束组合，统一换手、风险和费用预算。"],
  "截面与因子":["05","固定可见股票池和形成时点，控制行业与规模，比较分组收益和可交易的净超额。"],
  "风险与波动":["14","核对损失单位、持有期和尾部定义。将压力期单独留出并报告区间。"],
  "跨市场与宏观":["15","按 UTC 对齐发布日期、修订版本和交易日历，控制汇率与融资差异。"],
  "统计与机器学习":["06","设朴素预测基线，冻结预处理和搜索空间。对留出集只做一次成对比较。"],
  "计算与优化":["12","与可解特例对照，按相同精度报告耗时，并做网格或路径数收敛检查。"]
};
function readingUnit(p){
  if(p.source==="HKEX")return ["15","核对规则版本、生效时间、适用证券和豁免条款。个案处分不能直接外推到整个市场。"];
  if(p.source==="BOJ")return ["15","先辨认统计发布、交易安排或研究报告，再核对发布时间和数据修订。"];
  if(p.zh){
    const rec={"aggregated-equity-premium":"06","robust-growth-ergodicity":"08","implementable-frontier":"08","zero-day-pricing":"13","skew-stickiness":"13","option-filter-lookahead":"03","retail-limit-orders":"09","empirical-asset-pricing-ml":"06","china-anomaly-replication":"04","global-factor-replication":"15","heston-1993":"11","importance-sampling-nn":"12","local-vol-rates":"12","fomc-currency-exposures":"15"};
    return [rec[p.id]||({P:"05",Q:"11","交叉":"14"})[p.track]];
  }
  return advice[p.topic]||["16","先确定主张、对照和可推翻结论的观察，再评估是否值得复现。"];
}
function block(t,v,tint=false){
  return `<section class="${tint?"tint":"block"}"><h3>${t}</h3><p>${esc(v)}</p></section>`;
}
function reviewBody(p){
  return `<div class="tags">${chips([p.status,p.oversight,p.scope==="全文"?"正文核对":"仅摘要",p.market,p.asset,p.topic])}</div>
  ${block("研究问题",p.question)}${block("比较基准",p.baseline)}${block("方法与识别",p.method)}
  ${block("相对基准的增量",p.delta,true)}${block("证据边界",p.limit)}${block("可以用在哪里",p.use)}
  ${block("建议的复核实验",p.test,true)}${block("原文证据位置",p.locator)}
  ${block("出版与审稿线索",p.oversightNote||"已识别期刊出处，未核实本篇的独立审稿记录。")}
  <p class="small">提及审稿人或接收编辑不代表公开了审稿报告。“正文核对”仅指查阅了相关段落、公式或表格。AI 辅助初评，未独立复算或认证外审记录。</p>
  <div class="between sectionline" style="padding-top:19px;margin-top:19px">${gradeLine(p)}${jump("review","查看量表")}</div>
  <div class="scoregrid">${criteria.map((t,i)=>`<div>${t}<b>${p.scores[i]} / 4</b></div>`).join("")}</div>
  <p class="muted">${esc(p.why)}</p>${p.hold?block("暂停原因",p.hold):""}`;
}
function autoBody(p){
  const visible=[p.market,p.asset].filter(x=>x!=="未识别"), name=src[p.source].kind;
  const lead=`${p.abstract?"从标题和摘要":"仅从标题"}识别到${p.topic==="其他研究"?"的研究主题尚不明确":"「"+p.topic+"」方向"}${visible.length?"，可能涉及"+visible.join("、"):""}。`;
  return `<div class="tags">${chips([name,"机器初筛",p.priority>=5?"优先核查":p.priority>=3?"相关候选":"宽口径"])}</div>
  ${block("线索摘要",lead+(p.methods.length?"可在原文查找"+p.methods.join("、")+"的具体处理。":"未识别到具体方法，需返回原文。"),true)}
  ${block("证据线索",p.hints.length?"出现“"+p.hints.join("”“")+"”等词。需核实作者如何定义、实施和报告这些检验。":"元数据未提供足够验证线索。不能据此认定论文缺少检验。")}
  ${block("复核建议",readingUnit(p)[1])}
  <p class="small">尚无逐篇研读。相对增量、实施价值和同行评审状态待核实。初筛 ${p.priority} / 6，仅供排队。首次收录 ${human(p.seen)} (UTC+8)。</p>`;
}
const dialog=$("#paper");
function showPaper(id){
  const p=byId.get(id)||local.saved[id];if(!p){location.hash="library";return}
  const [unit]=readingUnit(p);
  const intro=p.zh?p.venue:src[p.source].name;
  dialog.innerHTML=`<div class="dialogbar"><div class="byline">${badge(p.track)} ${p.zh?"精选研读":"待核查"} · ${yearDate(p.date)}</div>${mark(p)}<button class="save" aria-label="关闭" id="close">${icon("close",20)}</button></div>
  <div class="dialogbody"><h2 id="paper-title">${esc(p.zh||p.title)}</h2>
  ${p.zh?`<p>${esc(p.title)}</p>`:""}<p class="muted">${esc(intro)}${p.authors?" · "+esc(p.authors):""}</p>
  <div class="actions">${ext(p.url,"查看原文","btn")}${p.evidenceUrl?ext(p.evidenceUrl,"补充证据","outline"):""}${jump("learn/"+unit,"配套学习 · "+unit,"outline")}</div>
  ${p.zh?reviewBody(p):autoBody(p)}
  <details ${local.notes[id]?"open":""}><summary>我的复核笔记</summary>
  <p class="small">输入时自动保存在当前浏览器。可从“我的收藏”导出全部记录。</p>
  <textarea aria-label="复核笔记" placeholder="证据位置、最强对照、反例、实验结果…">${esc(local.notes[id]?.text||"")}</textarea>
  <button class="smallbtn" id="exportPaper">导出论文与笔记 ↓</button></details></div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $("#close").onclick=returnFromPaper;
  dialog.querySelector("textarea").oninput=e=>{
    if(e.target.value)local.notes[p.id]={title:p.title,url:p.url,text:e.target.value};else delete local.notes[p.id];persist();
  };
  $("#exportPaper").onclick=()=>download(p.id+".json",{paper:p,notes:local.notes[p.id]||""});
}
function returnFromPaper(){
  if(prevHash)history.back();else location.hash="home";
}
dialog.oncancel=e=>{e.preventDefault();returnFromPaper()};
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left||e.target===dialog&&e.clientX>dialog.getBoundingClientRect().right)returnFromPaper()};
document.onclick=e=>{
  const el=e.target.closest("button,a,[data-open]");if(!el)return;
  const {open,save,key,val,unit}=el.dataset;
  if(save){
    const p=byId.get(save)||local.saved[save];if(saved(save))delete local.saved[save];else local.saved[save]=p;
    persist();document.querySelectorAll(`[data-save="${save}"]`).forEach(b=>b.outerHTML=mark(p));
    if(page==="saved")library();return;
  }
  if(open)location.hash="paper/"+open;
  if(key==="homeTrack"){homeTrack=val;home()}
  if(key==="view")location.hash=val==="new"?"library/new":"library";
  if(unit)jumpUnit(unit);
  if(el.hasAttribute("data-export"))download("quant-atlas-notes.json",local);
};
document.onchange=e=>{
  const id=e.target.dataset.done;
  if(id){local.done=local.done.filter(k=>k!==id);if(e.target.checked)local.done.push(id);persist();$("#progress").textContent=`已验收 ${local.done.length} / ${units.length}`}
};
function jumpUnit(unit){
  if(!/^\d\d$/.test(unit))return;
  const el=$("#unit-"+unit);if(el){el.open=true;el.scrollIntoView()}
}
function route(){
  let [section,mode,slug]=location.hash.slice(1).split("/");
  if(section==="paper"){
    if(!page){page="home";renderNav();home()}
    focused=document.activeElement;scrollBefore=scrollY;showPaper(mode);return;
  }
  if(dialog.open){
    dialog.close();
    if(prevHash===location.hash||prevHash==="#home"&&!location.hash){
      if(focused?.isConnected)focused.focus({preventScroll:true});window.scrollTo(0,scrollBefore);return;
    }
  }
  page=Object.hasOwn(nav,section)?section:"home";
  prevHash=location.hash||"#home";renderNav();window.scrollTo(0,0);
  document.title=nav[page]+" · Quant Atlas";
  if(page==="home")home();
  else if(page==="library"||page==="saved")library(mode,slug);
  else if(page==="learn"){learn();jumpUnit(mode||"")}
  else if(page==="review")review();
  else if(page==="sources")sourcePage();
}
window.addEventListener("hashchange",route);route();
