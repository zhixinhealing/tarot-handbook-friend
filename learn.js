/* 闖關學習：題目取自這本手冊的牌義 */
document.getElementById("learn").innerHTML="<div id=\"tl\">\n<div class=\"top\"><div class=\"logo\">✦</div><h2>塔羅闖關</h2>\n<span class=\"stat\" title=\"連續學習天數\">🔥 <span id=\"tlStreak\">0</span></span><span class=\"stat\" title=\"經驗值\">💎 <span id=\"tlXp\">0</span></span><span class=\"stat\" title=\"愛心\">❤️ <span id=\"tlHeart\">5</span></span></div>\n<p class=\"sync\" id=\"tlSync\"></p>\n<div class=\"tl-view on\" id=\"tl-v-learn\"></div><div class=\"tl-view\" id=\"tl-v-practice\"></div><div class=\"tl-view\" id=\"tl-v-dex\"></div><div class=\"tl-view\" id=\"tl-v-me\"></div>\n<div class=\"tl-nav\"><div class=\"in\"><button type=\"button\" class=\"on\" data-tab=\"learn\"><span>📖</span>學習</button><button type=\"button\" data-tab=\"practice\"><span>✨</span>練習</button><button type=\"button\" data-tab=\"dex\"><span>🃏</span>牌義圖鑑</button><button type=\"button\" data-tab=\"me\"><span>👤</span>我的</button></div></div>\n<div class=\"ls\" id=\"tlLs\"><div class=\"hd\"><button type=\"button\" class=\"x\" id=\"tlX\" aria-label=\"離開\">✕</button><div class=\"pb\"><i id=\"tlPb\"></i></div><span class=\"stat\">❤️ <span id=\"tlLsHeart\">5</span></span></div><div class=\"bd\" id=\"tlBd\"></div><div class=\"ft\" id=\"tlFt\"></div></div>\n<div class=\"sheet\" id=\"tlSheet\"><div class=\"panel\" id=\"tlPanel\"></div></div>\n</div>\n";
(function(){
/* 手冊「看牌技巧」裡的元素筆記 */
const ELN={wand:"表行動 → 行動力強、積極冒險 → 熱情行動。個性外放、熱情、主動、較不受控",pent:"表物質（資源、錢）→ 著重現實 → 物質財富（較貪婪）。個性實際、重現實面、較小氣",sword:"表心智（傷害）→ 溝通思考（腦）。個性直接、口才好、有專業度，但表達較傷人、說話易失控",cup:"表情感 → 情感豐富感性 → 人際關係。情感上的經驗值是所有元素最足的"};
const SN={wand:"權杖",cup:"聖杯",sword:"寶劍",pent:"錢幣"};
const ALL=CARDS.map((c,i)=>i);
const h=s=>String(s==null?"":s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const IDX={};CARDS.forEach((c,i)=>IDX[c.name]=i);
const C=i=>CARDS[i];
const UP=i=>{const c=C(i);return c.court?[...(c.tu||[]),...(c.eu||[])]:(c.up||[])};
const RV=i=>{const c=C(i);return c.court?[...(c.tr||[]),...(c.er||[])]:(c.rev||[])};
const short=a=>{const s=a.filter(x=>x.length<=40);return s.length?s:a};
const img=i=>`cards/${rKey(C(i),i)}.jpg`;
const pipIdx=c=>c.num==="A"?0:(+c.num-1);
const EL={wand:"火",cup:"水",sword:"風",pent:"土"};
const suitIdx=s=>ALL.filter(i=>C(i).suit===s);
const pipsOf=s=>suitIdx(s).filter(i=>!C(i).court);
const courtsOf=s=>suitIdx(s).filter(i=>C(i).court);
const MAJS=suitIdx("maj");

/* ===== 學習路徑 ===== */
const UNITS=[
 {t:"大阿爾克那（上）",d:"0 愚人～10 命運之輪",ls:[{k:"learn",c:[0,1,2]},{k:"learn",c:[3,4,5]},{k:"learn",c:[6,7,8]},{k:"learn",c:[9,10]},{k:"review",c:MAJS.slice(0,11),n:"單元複習"}]},
 {t:"大阿爾克那（下）",d:"11 正義～21 世界",ls:[{k:"learn",c:[11,12,13]},{k:"learn",c:[14,15,16]},{k:"learn",c:[17,18,19]},{k:"learn",c:[20,21]},{k:"review",c:MAJS.slice(11),n:"單元複習"},{k:"flow",n:"流變之輪"},{k:"review",c:MAJS,n:"22 張大牌總複習"}]}
];
["wand","cup","sword","pent"].forEach(s=>{const p=pipsOf(s),ct=courtsOf(s);
 UNITS.push({t:SN[s]+"（"+EL[s]+"）",d:SN[s]+" ACE～十＋宮廷牌",s,ls:[{k:"suit",s,n:SN[s]+"・"+EL[s]+"元素"},{k:"learn",c:p.slice(0,3)},{k:"learn",c:p.slice(3,6)},{k:"learn",c:p.slice(6,10)},{k:"review",c:p,n:"數字牌複習"},{k:"learn",c:ct,n:SN[s]+"宮廷牌"},{k:"review",c:suitIdx(s),n:"單元複習"}]})});
UNITS.push({t:"正逆位與總複習",d:"78 張混合練習",ls:[{k:"updown",c:ALL,n:"正位還是逆位？"},{k:"rev",c:ALL,n:"看逆位找牌義"},{k:"sym",c:ALL.filter(i=>(C(i).sym||[]).length),n:"牌面象徵"},{k:"review",c:ALL,n:"78 張總複習"}]});
const CN="一二三四五六七八九十";
const LESSONS=[];UNITS.forEach((u,ui)=>u.ls.forEach((l,li)=>{l.id=`u${ui}l${li}`;l.u=ui;l.name=l.n||("認識 "+l.c.map(i=>C(i).name).join("・"));LESSONS.push(l)}));

/* ===== 狀態與儲存 ===== */
const DAY=()=>{const t=new Date();return Math.floor((t.getTime()-t.getTimezoneOffset()*6e4)/864e5)};
const BLANK=()=>({xp:0,streak:0,lastDay:-1,hearts:5,heartDay:DAY(),done:{},srs:{},right:0,total:0,daily:{}});
let ST=BLANK(),DB=null,saveT=null;
const LKEY="fz-tarot-learn";
function load(){try{const v=JSON.parse(localStorage.getItem(LKEY)||"null");if(v)ST=Object.assign(BLANK(),v)}catch(e){}}
function save(){try{localStorage.setItem(LKEY,JSON.stringify(ST))}catch(e){}
}
function dayCheck(){const d=DAY();if(ST.heartDay!==d){ST.hearts=5;ST.heartDay=d}if(ST.lastDay>=0&&d-ST.lastDay>1)ST.streak=0}
function addXp(n){const d=DAY();ST.xp+=n;ST.daily[d]=(ST.daily[d]||0)+n;if(ST.lastDay!==d){ST.streak=(ST.lastDay===d-1)?ST.streak+1:1;ST.lastDay=d}}
const GAP=[0,1,2,4,7,14];
function srsMark(n,ok){const s=ST.srs[n]||{b:0,d:DAY()};if(ok)s.b=Math.min(5,s.b+1);else s.b=0;s.d=DAY()+GAP[s.b];ST.srs[n]=s}
const learned=()=>Object.keys(ST.srs).map(Number);
const due=()=>learned().filter(n=>ST.srs[n].d<=DAY());
const unlockedIdx=()=>{let i=0;while(i<LESSONS.length&&ST.done[LESSONS[i].id])i++;return i};

/* ===== 小工具 ===== */
const $=s=>document.querySelector(s);
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>sh(a).slice(0,n);
const one=a=>a[Math.floor(Math.random()*a.length)];
function others(n,k,pool){let p=[...new Set(pool||ALL)].filter(x=>x!==n);if(p.length<k)p=ALL.filter(x=>x!==n);return pick(p,k)}
function face(i,cls,rev){return `<span class="tf ${cls||""}${rev?" rv":""}"><img src="${img(i)}" alt="${h(C(i).name)}" decoding="async"></span>`}
/* 從其他牌的牌義拿干擾選項（不會跟這張牌自己的正逆位重複） */
function wrongMeanings(n,k,get,pool){const mine=new Set([...UP(n),...RV(n)]);const out=[];
 for(const x of sh(others(n,77,pool)).concat(sh(ALL))){if(x===n)continue;for(const w of short(get(x))){if(!mine.has(w)&&!out.includes(w)){out.push(w);break}}if(out.length>=k)break}return out}

/* ===== 題型 ===== */
const QT={
 img2name(n,pool){return{t:"看圖認牌",q:"這張是哪一張牌？",card:n,opts:sh([n,...others(n,3,pool)]).map(x=>({v:x,l:C(x).name})),a:n,ex:`${C(n).name}（${C(n).en}）：${C(n).key}`}},
 name2key(n,pool){const os=sh([n,...others(n,3,pool)]);return{t:"關鍵",q:`「${C(n).name}」的關鍵是？`,card:n,opts:os.map(x=>({v:x,l:C(x).key})),a:n,ex:`${C(n).name}：${C(n).key}`}},
 key2card(n,pool){return{t:"關鍵",q:`哪張牌的關鍵是「${C(n).key}」？`,g2:true,opts:sh([n,...others(n,3,pool)]).map(x=>({v:x,card:x,l:C(x).name})),a:n,ex:`${C(n).name}：${C(n).key}`}},
 up(n,pool){const a=one(short(UP(n)));if(!a)return null;return{t:"正位牌義",q:`哪一個是「${C(n).name}」的正位牌義？`,card:n,opts:sh([a,...wrongMeanings(n,3,UP,pool)]).map(x=>({v:x,l:x})),a,ex:`${C(n).name}正位：${short(UP(n)).slice(0,5).join("、")}`}},
 rev(n,pool){const a=one(short(RV(n)));if(!a)return null;return{t:"逆位牌義",q:`這是逆位的「${C(n).name}」，哪一個是它的逆位牌義？`,card:n,rv:true,opts:sh([a,...wrongMeanings(n,3,RV,pool)]).map(x=>({v:x,l:x})),a,ex:`${C(n).name}逆位：${short(RV(n)).slice(0,5).join("、")}`}},
 updown(n){const u=UP(n),r=RV(n);const cand=[...short(u).filter(x=>!r.includes(x)).map(x=>[x,"正位"]),...short(r).filter(x=>!u.includes(x)).map(x=>[x,"逆位"])];if(!cand.length)return null;const [m,a]=one(cand);
  return{t:"正位還是逆位",q:`「${m}」是「${C(n).name}」的正位還是逆位？`,card:n,opts:[{v:"正位",l:"正位"},{v:"逆位",l:"逆位"}],a,ex:`${C(n).name}${a}：${m}`}},
 mean2card(n,pool){const isUp=Math.random()<.5,get=isUp?UP:RV;const ms=short(get(n));if(!ms.length)return null;
  const os=others(n,12,pool),m=sh(ms).find(w=>os.every(x=>!UP(x).includes(w)&&!RV(x).includes(w)));if(!m)return null;
  const ds=os.slice(0,3);return{t:isUp?"正位找牌":"逆位找牌",q:`哪張牌的${isUp?"正位":"逆位"}有「${m}」？`,g2:true,opts:sh([n,...ds]).map(x=>({v:x,card:x,l:C(x).name,rv:!isUp})),a:n,ex:`${C(n).name}${isUp?"正位":"逆位"}：${m}`}},
 sym(n,pool){const ss=short(C(n).sym||[]);if(!ss.length)return null;const os=others(n,12,pool).filter(x=>!(C(x).sym||[]).some(s=>ss.includes(s)));const m=one(ss);
  return{t:"牌面象徵",q:`牌面象徵「${m}」出自哪張牌？`,g2:true,opts:sh([n,...os.slice(0,3)]).map(x=>({v:x,card:x,l:C(x).name})),a:n,ex:`${C(n).name}：${m}`}},
 pair(n){const f=C(n).flow;if(!f)return null;const p=IDX[f[0]];if(p==null)return null;
  return{t:"流變之輪",q:`流變之輪裡，「${C(n).name}」的對牌是？`,card:n,g2:true,opts:sh([p,...others(p,3,MAJS.filter(x=>x!==n))]).map(x=>({v:x,card:x,l:C(x).name})),a:p,ex:`${C(n).name} ↔ ${f[0]}：${f[1]}`}},
 cure(n){const f=C(n).flow;if(!f)return null;const ds=pick(MAJS.filter(x=>x!==n&&C(x).flow),3).map(x=>C(x).flow[3]);
  return{t:"逆位解藥",q:`「${C(n).name}」逆位時的解藥是？`,card:n,rv:true,opts:sh([f[3],...ds]).map(x=>({v:x,l:x})),a:f[3],ex:`${C(n).name}逆位 → 用 ${f[0]} 當解藥：${f[3]}`}}
};
const ok=q=>q;
function firstQ(list){for(const f of sh(list)){const q=f();if(q)return q}return null}
function cardQs(n,pool){const out=[];
 out.push(firstQ([()=>QT.img2name(n,pool),()=>QT.key2card(n,pool),()=>QT.name2key(n,pool)]));
 out.push(firstQ([()=>QT.up(n,pool),()=>QT.updown(n)]));
 out.push(firstQ([()=>QT.rev(n,pool),()=>QT.updown(n)]));
 return out.filter(Boolean)}
function mixedQ(n,pool){return firstQ([()=>QT.img2name(n,pool),()=>QT.key2card(n,pool),()=>QT.name2key(n,pool),()=>QT.up(n,pool),()=>QT.rev(n,pool),()=>QT.updown(n),()=>QT.mean2card(n,pool),()=>QT.sym(n,pool)])||QT.img2name(n,pool)}
function setOf(gen,pool,k){const out=[];for(const n of sh(pool)){const q=gen(n,pool);if(q)out.push({q,n});if(out.length>=k)break}return out}

/* ===== 課程進行 ===== */
let LS=null;
function buildLesson(les){
 let steps=[];
 if(les.k==="learn"){les.c.forEach(n=>steps.push({learn:n}));const pool=[...new Set(les.c.concat(suitIdx(C(les.c[0]).suit)))];const qs=[];les.c.forEach(n=>cardQs(n,pool).forEach(q=>qs.push({q,n})));steps=steps.concat(sh(qs))}
 else if(les.k==="review")pick(les.c,10).forEach(n=>steps.push({q:mixedQ(n,les.c),n}));
 else if(les.k==="suit"){const s=les.s,x=[EL[s]];steps.push({intro:"suit",s});
  steps.push({q:{t:"元素",q:`${SN[s]}對應哪個元素？`,opts:["火","水","風","土"].map(v=>({v,l:v})),a:x[0],ex:`${SN[s]}・${x[0]}元素：${ELN[s]}`}});
  const os=Object.keys(SN).filter(k=>k!==s);
  steps.push({q:{t:"元素筆記",q:`哪一個是${SN[s]}的元素筆記？`,opts:sh([s,...os]).map(k=>({v:k,l:ELN[k]})),a:s,ex:`${SN[s]}・${x[0]}元素：${ELN[s]}`}})}
 else if(les.k==="flow"){steps.push({intro:"flow"});
  pick(MAJS.filter(n=>C(n).flow),6).forEach(n=>steps.push({q:QT.pair(n),n}));
  pick(MAJS.filter(n=>C(n).flow),3).forEach(n=>steps.push({q:QT.cure(n),n}))}
 else if(les.k==="updown")steps=setOf(n=>QT.updown(n),les.c,10);
 else if(les.k==="rev")steps=setOf((n,p)=>QT.rev(n,p),les.c,10);
 else if(les.k==="sym")steps=setOf((n,p)=>QT.sym(n,p),les.c,10);
 return steps}
function startLesson(les,mode){
 dayCheck();
 if(mode!=="practice"&&ST.hearts<=0){openSheet(`<h3>愛心用完了</h3><p>到「練習」做每日複習，答對一題就能拿回一顆愛心；明天也會補滿 5 顆。</p><button class="btn w100" onclick="TL.closeSheet();TL.tab('practice')">去練習</button>`);return}
 const steps=les.steps||buildLesson(les);
 if(!steps.length)return;
 LS={les,mode:mode||"lesson",steps,i:0,right:0,wrong:0,answered:false,sel:null};
 $("#tlLs").classList.add("on");document.documentElement.classList.add("tl-lock");renderStep()}
function list(a,n){return `<ul>${a.slice(0,n||a.length).map(x=>`<li>${h(x)}</li>`).join("")}</ul>`}
function learnCard(n){const c=C(n),f=c.flow;
 let x="";
 if(f)x+=`<div class="row"><b>流變之輪</b>對牌：${h(f[0])}<br><small>逆位解藥：${h(f[3])}</small></div>`;
 return `${face(n,"lg")}<div class="nm">${h(c.name)}<small>${h(c.en)}</small></div><div class="key">${h(c.key)}</div>
 <div class="rows">${c.court&&(c.p||[]).length?`<div class="row"><b>與問題相關的本人或他人</b>${h(c.p.join("、"))}</div>`:""}
 <div class="row r-up"><b>正位</b>${list(UP(n),8)}</div><div class="row r-rv"><b>逆位</b>${list(RV(n),8)}</div>${x}</div>`}
function renderStep(){
 const st=LS.steps[LS.i];$("#tlLsHeart").textContent=LS.mode==="practice"?"∞":ST.hearts;
 $("#tlPb").style.width=(LS.i/LS.steps.length*100)+"%";
 const bd=$("#tlBd"),ft=$("#tlFt");ft.className="ft";LS.answered=false;LS.sel=null;bd.scrollTop=0;
 if(st.learn!=null){bd.innerHTML=`<div class="learn"><p class="qt">新牌</p>${learnCard(st.learn)}</div>`;
  ft.innerHTML=`<button class="btn w100" onclick="TL.next()">記住了，下一張</button>`;return}
 if(st.intro==="suit"){const s=st.s;
  bd.innerHTML=`<div class="learn"><p class="qt">牌組</p><div class="fan2">${pipsOf(s).slice(0,3).map(i=>face(i,"md")).join("")}</div>
  <div class="nm">${SN[s]}・${EL[s]}元素</div>
  <div class="rows"><div class="row"><b>手冊筆記</b>${h(ELN[s])}</div></div></div>`;
  ft.innerHTML=`<button class="btn w100" onclick="TL.next()">開始練習</button>`;return}
 if(st.intro==="flow"){const seen=new Set();const pairs=MAJS.filter(n=>{const f=C(n).flow;if(!f||seen.has(C(n).name))return false;seen.add(f[0]);return true});
  bd.innerHTML=`<div class="learn"><p class="qt">看牌技巧</p><div class="nm">流變之輪</div>
  <div class="rows"><div class="row">兩兩牌（編號相加為 20）互為「解藥」，命運之輪跟世界除外</div><div class="row">用法：一張牌出現逆位時，拿它的對牌（正位）來當解藥</div>
  <div class="row pairs">${pairs.map(n=>`<span>${h(C(n).name)} ↔ ${h(C(n).flow[0])}</span>`).join("")}</div></div></div>`;
  ft.innerHTML=`<button class="btn w100" onclick="TL.next()">開始練習</button>`;return}
 const q=st.q;
 bd.innerHTML=`<p class="qt">${h(q.t)}</p><h2 class="qq">${h(q.q)}</h2>${q.card!=null?`<div class="qcard">${face(q.card,"md",q.rv)}</div>`:""}
 <div class="opts ${q.g2?"g2":""}">${q.opts.map((o,i)=>`<button type="button" class="opt${o.card!=null?" wc":""}" data-i="${i}">${o.card!=null?face(o.card,"",o.rv):""}${o.l?`<span>${h(o.l)}</span>`:""}</button>`).join("")}</div>`;
 ft.innerHTML=`<button class="btn w100" id="tlChk" disabled>確認</button>`;
 bd.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{if(LS.answered)return;bd.querySelectorAll(".opt").forEach(x=>x.classList.remove("sel"));b.classList.add("sel");LS.sel=+b.dataset.i;$("#tlChk").disabled=false});
 $("#tlChk").onclick=check}
function check(){
 const st=LS.steps[LS.i],q=st.q,o=q.opts[LS.sel];if(!o)return;LS.answered=true;
 const good=String(o.v)===String(q.a),bd=$("#tlBd"),ft=$("#tlFt");
 bd.querySelectorAll(".opt").forEach((b,i)=>{b.disabled=true;if(String(q.opts[i].v)===String(q.a))b.classList.add("right");else if(i===LS.sel)b.classList.add("wrong")});
 ST.total++;if(good){ST.right++;LS.right++}else{LS.wrong++;if(!st.again)LS.steps.push(Object.assign({},st,{again:true}))}
 if(st.n!=null)srsMark(st.n,good);
 if(LS.mode==="practice"&&good&&ST.hearts<5)ST.hearts++;
 if(LS.mode!=="practice"&&!good){ST.hearts=Math.max(0,ST.hearts-1);$("#tlLsHeart").textContent=ST.hearts}
 save();paintTop();
 ft.className="ft "+(good?"ok":"bad");
 const out=LS.mode!=="practice"&&ST.hearts<=0&&!good;
 ft.innerHTML=`<div class="fbk">${good?one(["答對了！","太棒了！","記得很清楚！","沒錯！"]):"再想想看"}</div><div class="fbd">${h(q.ex)}</div>
 <button class="btn ${good?"green":""} w100" onclick="${out?"TL.heartOut()":"TL.next()"}">${out?"結束":"繼續"}</button>`;
 if(!good)bd.querySelector(".opts").classList.add("shake")}
function next(){LS.i++;if(LS.i>=LS.steps.length)finish();else renderStep()}
function heartOut(){$("#tlBd").innerHTML=`<div class="end"><div class="big">💔</div><h2>愛心用完了</h2><p class="muted">剛剛答錯的牌已經加進每日複習。<br>到「練習」答對題目可以拿回愛心，明天也會補滿。</p></div>`;
 $("#tlFt").className="ft";$("#tlFt").innerHTML=`<button class="btn w100" onclick="TL.closeLesson();TL.tab('practice')">去練習</button>`}
function finish(){
 const tot=LS.right+LS.wrong,acc=tot?Math.round(LS.right/tot*100):100;
 let gain=LS.right+(LS.mode==="lesson"?10:0);
 if(LS.mode==="lesson"){const first=!ST.done[LS.les.id];ST.done[LS.les.id]=Math.max(ST.done[LS.les.id]||0,acc>=90?3:acc>=70?2:1);if(!first)gain=Math.round(gain/2)}
 addXp(gain);save();paintTop();$("#tlPb").style.width="100%";
 $("#tlBd").innerHTML=`<div class="end"><div class="big">${acc>=90?"🌟":acc>=70?"✨":"🌱"}</div><h2>${LS.mode==="lesson"?"完成這一關！":"複習完成！"}</h2><p class="muted">${h(LS.les.name||"")}</p>
 <div class="kpi"><div><b>經驗值</b><span>+${gain}</span></div><div><b>正確率</b><span>${acc}%</span></div><div><b>連續天數</b><span>🔥 ${ST.streak}</span></div><div><b>今天</b><span>${ST.daily[DAY()]||0}<small>／30</small></span></div></div></div>`;
 $("#tlFt").className="ft";$("#tlFt").innerHTML=`<button class="btn green w100" onclick="TL.closeLesson()">繼續</button>`}
function closeLesson(){$("#tlLs").classList.remove("on");document.documentElement.classList.remove("tl-lock");LS=null;renderAll()}
$("#tlX").onclick=()=>{if(LS&&LS.i>0&&!confirm("確定要離開嗎？這一關的進度不會保留。"))return;closeLesson()};

/* ===== 畫面 ===== */
function paintTop(){$("#tlStreak").textContent=ST.streak;$("#tlXp").textContent=ST.xp;$("#tlHeart").textContent=ST.hearts}
function lessonCards(l){return l.c?l.c:l.s?pipsOf(l.s):l.k==="flow"?[0,20,1]:[0,1,2]}
function renderLearn(){
 const ui=unlockedIdx(),cur=LESSONS[Math.min(ui,LESSONS.length-1)],u=UNITS[cur.u];
 const uDone=u.ls.filter(l=>ST.done[l.id]).length,hr=new Date().getHours(),greet=hr<11?"早安":hr<18?"午安":"晚安";
 const fan=lessonCards(cur).slice(0,3);
 let html=`<div class="hello">今日學習・5 分鐘</div><div class="hello-t">${greet}，一起來認識塔羅</div>
 <div class="hero"><small>第${CN[cur.u]}單元・${h(u.t)}</small><h2>${ui>=LESSONS.length?"78 張都學完了，繼續每日複習吧":h(cur.name)}</h2>
 <div class="pbar"><i style="width:${uDone/u.ls.length*100}%"></i></div>
 <div class="fan">${fan.map((n,i)=>`<span style="transform:rotate(${(i-(fan.length-1)/2)*12}deg);margin-left:-22px">${face(n,"sm")}</span>`).join("")}</div>
 ${ui<LESSONS.length?`<button type="button" class="go" onclick="TL.startById('${cur.id}')">開始學習</button>`:""}</div>
 <div class="two"><button type="button" class="tl-sc" onclick="TL.tab('dex')"><span class="ic">🃏</span><span><b>牌義圖鑑</b><span>${learned().length}／78 張</span></span></button>
 <button type="button" class="tl-sc" onclick="TL.startReview()"><span class="ic">🔁</span><span><b>每日複習</b><span>${due().length} 張到期</span></span></button></div>`;
 let k=0;
 UNITS.forEach((un,i)=>{
  html+=`<div class="unit" style="--uc:var(--s-${un.s||(i<2?"maj":"maj")})"><small>第${CN[i]}單元</small><h3>${h(un.t)}</h3><p>${h(un.d)}</p></div><div class="path">`;
  un.ls.forEach(l=>{const idx=LESSONS.indexOf(l),st=ST.done[l.id]?"done":idx===ui?"cur":"lock";const off=[0,60,100,60,0,-50,-80,-50][k%8];k++;
   html+=`<div class="node ${st}" style="margin-left:calc(50% - 36px + ${off}px)">${st==="cur"?'<span class="start">開始</span>':""}
   <button type="button" class="dot ${st}" ${st==="lock"?"disabled":`onclick="TL.startById('${l.id}')"`}>${st==="done"?"✓":st==="cur"?(l.k==="review"?"★":"✦"):"🔒"}</button>
   <div class="lb">${h(l.name)}${ST.done[l.id]?"<br>"+"⭐".repeat(ST.done[l.id]):""}</div></div>`});
  html+=`</div>`});
 $("#tl-v-learn").innerHTML=html}
function startById(id){startLesson(LESSONS.find(x=>x.id===id),"lesson")}
function startReview(){const d=due(),pool=learned();
 if(!pool.length){openSheet(`<h3>還沒有學過的牌</h3><p>先到「學習」完成第一關，學過的牌就會出現在每日複習。</p><button class="btn w100" onclick="TL.closeSheet()">好</button>`);return}
 const cs=(d.length?sh(d):pick(pool,10)).slice(0,10);
 startLesson({name:d.length?"每日複習":"隨機複習",steps:cs.map(n=>({q:mixedQ(n,pool),n}))},"practice")}
function practiceSet(kind){
 const pool=learned().length>=4?learned():ALL;let steps;
 if(kind==="img")steps=setOf((n,p)=>QT.img2name(n,p),pool,10);
 else if(kind==="updown")steps=setOf(n=>QT.updown(n),pool,10);
 else if(kind==="rev")steps=setOf((n,p)=>QT.rev(n,p),pool,10);
 else if(kind==="sym")steps=setOf((n,p)=>QT.sym(n,p),pool.filter(n=>(C(n).sym||[]).length).length>=4?pool.filter(n=>(C(n).sym||[]).length):ALL,10);
 else if(kind==="flow")steps=setOf(n=>firstQ([()=>QT.pair(n),()=>QT.cure(n)]),MAJS,8);
 else steps=pick(pool,10).map(n=>({q:mixedQ(n,pool),n}));
 startLesson({name:"練習",steps},"practice")}
function renderPractice(){const d=due().length,p=learned().length;
 const b=(k,ic,t,s)=>`<button type="button" class="tl-sc" onclick="TL.practiceSet('${k}')"><span class="ic">${ic}</span><span><b>${t}</b><span>${s}</span></span></button>`;
 $("#tl-v-practice").innerHTML=`<div class="hello">練習</div><div class="hello-t">答對可以拿回愛心</div>
 <div class="box"><h3>🔁 每日複習</h3><p class="muted">${p?`今天有 <b>${d}</b> 張牌到期。答錯的牌會很快再出現，答對的會間隔越來越久。`:"先完成第一關，學過的牌就會出現在這裡。"}</p>
 <button type="button" class="btn w100" onclick="TL.startReview()">${d?"開始複習":"隨機複習 10 題"}</button></div>
 <div class="box"><h3>✨ 主題練習</h3><p class="muted">${p>=4?`從你學過的 ${p} 張牌出題`:"還沒學滿 4 張，先從 78 張出題"}，不扣愛心。</p>
 <div class="two">${b("mix","🎲","綜合","各種題型")}${b("img","🖼","看圖認牌","看牌面猜牌名")}${b("updown","🔃","正位還是逆位","分辨牌義")}${b("rev","🙃","逆位牌義","看逆位找意思")}${b("sym","🔍","牌面象徵","象徵出自哪張")}${b("flow","☯️","流變之輪","對牌與解藥")}</div></div>`}
let dexF="all";
function renderDex(){const lv=n=>ST.srs[n]?ST.srs[n].b:-1;
 const fl=ALL.filter(n=>dexF==="all"||(dexF==="learned"&&lv(n)>=0)||(dexF==="weak"&&lv(n)>=0&&lv(n)<2)||C(n).suit===dexF);
 $("#tl-v-dex").innerHTML=`<div class="hello">牌義圖鑑</div><div class="hello-t">78 張牌</div>
 <div class="tl-chips">${[["all","全部"],["maj","大牌"],["wand","權杖"],["cup","聖杯"],["sword","寶劍"],["pent","錢幣"],["learned","學過的"],["weak","還不熟"]].map(([k,l])=>`<button type="button" class="${dexF===k?"on":""}" onclick="TL.dex('${k}')">${l}</button>`).join("")}</div>
 <div class="grid">${fl.map(n=>`<button type="button" class="gt ${lv(n)<0?"new":""}" onclick="TL.openCard(${n})">${lv(n)>=0?`<span class="lv">${"●".repeat(lv(n))||"○"}</span>`:""}${face(n)}<span class="mk">${h(C(n).name)}</span></button>`).join("")||'<p class="muted">沒有符合的牌</p>'}</div>
 <p class="muted">圓點代表熟練度，越多越熟。牌義來自這本手冊。</p>`}
function openCard(n){const s=ST.srs[n],pv=(n+77)%78,nx=(n+1)%78;
 openSheet(`<button type="button" class="close" onclick="TL.closeSheet()">×</button><div class="learn">${learnCard(n)}
 <p class="muted">${s?`熟練度 ${s.b}／5・${s.d<=DAY()?"今天要複習":`${s.d-DAY()} 天後複習`}`:"還沒學過"}</p>
 <button type="button" class="btn ghost w100" data-go="${n}" onclick="TL.closeSheet()">在「牌義」分頁看完整內容</button>
 <div class="nav2"><button type="button" class="btn ghost w100" onclick="TL.openCard(${pv})">‹ 上一張</button><button type="button" class="btn ghost w100" onclick="TL.openCard(${nx})">下一張 ›</button></div></div>`)}
function renderMe(){
 const acc=ST.total?Math.round(ST.right/ST.total*100):0,lr=learned(),ms=lr.filter(n=>ST.srs[n].b>=4).length,done=Object.keys(ST.done).length;
 const d=DAY(),week=[0,1,2,3,4,5,6].map(i=>d-6+i),mx=Math.max(30,...week.map(x=>ST.daily[x]||0)),wk="日一二三四五六";
 const weak=lr.filter(n=>ST.srs[n].b<2);
 $("#tl-v-me").innerHTML=`<div class="hello">我的</div><div class="hello-t">學習紀錄</div>
 <div class="box"><div class="kpi"><div><b>連續天數</b><span>🔥 ${ST.streak}</span></div><div><b>經驗值</b><span>💎 ${ST.xp}</span></div>
 <div><b>學過的牌</b><span>${lr.length}<small>／78</small></span></div><div><b>熟練的牌</b><span>${ms}<small>／78</small></span></div>
 <div><b>完成關卡</b><span>${done}<small>／${LESSONS.length}</small></span></div><div><b>總正確率</b><span>${acc}%</span></div></div></div>
 <div class="box"><h3>這 7 天</h3><div class="wk">${week.map(x=>{const v=ST.daily[x]||0;return `<div><small>${v||""}</small><i style="height:${Math.max(4,v/mx*80)}px" class="${v>=30?"full":v?"some":""}"></i><small>${wk[new Date(x*864e5).getUTCDay()]}</small></div>`}).join("")}</div>
 <p class="muted">每天目標 30 經驗值，大約一關。</p></div>
 <div class="box"><h3>還不熟的牌</h3>${weak.length?`<div class="weak">${weak.map(n=>`<button type="button" onclick="TL.openCard(${n})">${face(n,"sm")}</button>`).join("")}</div>`:'<p class="muted">目前沒有，太棒了！</p>'}</div>
 <div class="box"><h3>重新開始</h3><p class="muted">清除所有闖關進度，從第一關重來（不影響手冊其他資料）。</p><button type="button" class="btn ghost" id="tlRst">清除進度</button></div>`;
 $("#tlRst").onclick=function(){if(this.dataset.a!=="1"){this.dataset.a="1";this.textContent="確定清除？再按一次";return}ST=BLANK();save();renderAll()}}
function renderAll(){dayCheck();paintTop();renderLearn();renderPractice();renderDex();renderMe()}
function tab(t){document.querySelectorAll("#tl .tl-nav button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));document.querySelectorAll("#tl .tl-view").forEach(v=>v.classList.toggle("on",v.id==="tl-v-"+t));const s=document.getElementById("learn");if(s)s.scrollIntoView({block:"start"})}
document.querySelectorAll("#tl .tl-nav button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
function openSheet(x){$("#tlPanel").innerHTML=x;$("#tlSheet").classList.add("on");$("#tlPanel").scrollTop=0}
function closeSheet(){$("#tlSheet").classList.remove("on")}
$("#tlSheet").onclick=e=>{if(e.target.id==="tlSheet")closeSheet()};

load();renderAll();
$("#tlSync").textContent="進度存在這台裝置的瀏覽器裡；換裝置或清除瀏覽資料前，請先用頁首的「💾 備份」匯出。";

window.TL={startById,tab,closeSheet,openCard,next,heartOut,closeLesson,practiceSet,startReview,dex:k=>{dexF=k;renderDex()}};

/* 接上手冊的分頁切換 */
const SEC=document.getElementById("learn");
function sync(){const on=TAB==="learn";SEC.hidden=!on;if(on){const b=barEl,c=countEl;b.hidden=true;c.hidden=true;listEl.hidden=true;elList.hidden=true}}
const baseRender=render;render=function(){baseRender.apply(this,arguments);sync()};
sync();
})();
