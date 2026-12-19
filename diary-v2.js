/* 塔羅牌義手冊（好友版）：每日抽牌日記 V3。由私人版移植，資料只存在這個瀏覽器（fz-tarot-diary）。 */
// ===== 每日抽牌日記 =====
const DQ=[['act','直覺裡，牌中的人在做什麼？'],['me','如果你也在畫面裡，你會是誰？'],['feel','你的感受是什麼？'],['echo','今天發生的事，和這張牌有沒有呼應？']];
const DFP=['今日運勢','建議','心態'];
// 四個固定牌位：key、名稱
const DK=[['diary','日記'],['fort','運勢'],['adv','建議'],['mind','心態']];
const DMATCH=['吻合','部分吻合','不吻合','還不確定'];
var DSENSE={}; // 個人牌義：牌名 → [{date,pos,text}]
let DTAB=null,DRESTOPEN=false;
let DSTORE=null,DMAP={},DSEL=rToday(),DMONTH=rToday().slice(0,7),DDRAFT=null,DDIRTY=false,DMORN=null,DSAVING=false,DPEND=false,DTIMER=null;
const dId=d=>'d'+String(d).replace(/-/g,'');
// in_lenw：今日整體雷諾曼的早上解讀；lw_sum：今日整體心得（2026-12 新增）
const DTXT=['morning','act','me','feel','echo','hit','fread','freflect','fhit','ev_diary','ev_fort','ev_mind','ev_adv','story','ev1','ev2','ev3','sum1','sum2','sum3','sum4','rel1','rel2','rel3','rel4','best','forced','ask','gpt','deep','in_lenw','lw_sum'];
// 每個牌位新增（2026-12）：塔羅晚上重新理解 re_；這個牌位自己的雷諾曼：早上解讀 in_ln_、對上哪件事 e_ln_、吻合程度 m_ln_、補充 ev_ln_、晚上重新理解 re_ln_
const DPOSF=k=>['re_'+k,'in_ln_'+k,'e_ln_'+k,'m_ln_'+k,'ev_ln_'+k,'re_ln_'+k];
function dBlank(date){const d={date,diary:{c:'',r:false},fortune:DFP.map(p=>({p,c:'',r:false})),plain:false};
  DTXT.forEach(k=>d[k]='');DK.forEach(([k])=>{d['in_'+k]='';d['m_'+k]='';d['e_'+k]='';d['b_'+k]='';d['u_'+k]='';d['pm_'+k]='';DPOSF(k).forEach(f=>d[f]='')});return d}
function dNorm(e){
  const d=Object.assign(dBlank(e.date),JSON.parse(JSON.stringify(e)));
  if(!e.diary){
    if(Array.isArray(e.cards)){d.diary=e.cards[0]?{c:e.cards[0].c||'',r:!!e.cards[0].r}:{c:'',r:false};d.fortune=DFP.map((p,i)=>{const c=e.cards[i+1]||{};return {p,c:c.c||'',r:!!c.r}})}
    else if(e.c)d.diary={c:e.c,r:!!e.r};
  }
  if(!Array.isArray(d.fortune)||!d.fortune.length)d.fortune=dBlank(e.date).fortune;
  if(d.lena&&Array.isArray(d.lena.cards)){const W=d.lena.cards.filter(x=>!x.to);const P=d.lena.cards.filter(x=>x.to);
    if(W.length&&!d.lenw)d.lenw={cards:W.map(x=>({c:x.c||''}))};
    if(P.length){const by=new Map();P.forEach(x=>{if(!by.has(x.to))by.set(x.to,[]);by.get(x.to).push(x.c)});const out=[];let g=0;by.forEach((a,to)=>{if(a.length<2)a.push('');a.forEach(c=>out.push({c,to,g}));g++});d.lena.cards=out}else delete d.lena}
  delete d.c;delete d.r;delete d.cards;return d;
}
const dHas=e=>e&&((e.diary&&e.diary.c)||(e.fortune||[]).some(c=>c.c)||(e.lena&&(e.lena.cards||[]).some(c=>c.c))||(e.lenw&&(e.lenw.cards||[]).some(c=>c.c)));
const DLTO=[['diary','日記牌'],['fort','今日運勢'],['adv','建議'],['mind','心態']];
// 2026-12-20 雷諾曼張數：2／3／5 張，初次預設 2 張。今日整體（tarot-lna-dn，沿用原鍵）與各牌位補充（tarot-lnp-dn）的偏好分開記
const DLN_NS=[2,3,5],DLN_ZH=['零','一','兩','三','四','五','六','七','八','九'],dLnZh=n=>DLN_ZH[n]||String(n);
const dLnPrefN=k=>{let n=2;try{n=+localStorage.getItem(k)}catch(e){}return DLN_NS.includes(n)?n:2};
const dLnPrefSet=(k,n)=>{try{localStorage.setItem(k,String(n))}catch(e){}};
const dLnN=()=>dLnPrefN('fz-tarot-lna-dn'),dLnPN=()=>dLnPrefN('fz-tarot-lnp-dn');
const dLnNew=(to,g)=>Array.from({length:dLnPN()},()=>({c:'',to,g}));
const dLwAsk=n=>`請給我${dLnZh(n)}張雷諾曼牌，呈現今天值得留意的事情。`;
const dLnAsk=n=>`請給我${dLnZh(n)}張雷諾曼牌，補充這個牌位的具體訊息。`;
const dLwBlank=()=>({cards:Array.from({length:dLnN()},()=>({c:''}))});
const dLaBlank=()=>({cards:dLnNew('diary',0)});
function dFresh(date){const d=dBlank(date);if(lnPref('fz-tarot-lnw-d'))d.lenw=dLwBlank();return d}
const dLnAll=d=>[].concat(d.lena?d.lena.cards:[],d.lenw?d.lenw.cards:[]).filter(x=>x.c);
const dLnTag=d=>{const a=dLnAll(d);return a.length?a.map(x=>rEsc(x.c)).join('＋'):'未選'};
const dLnPos=to=>(DLTO.find(o=>o[0]===to)||['',''])[1];
function dLnCardOf(d,to){return to==='diary'?d.diary:dCardOf(d,to)}
const DLN_GUIDE=()=>`<details class="lnguide"${window.DLNG_OPEN?' open':''} ontoggle="window.DLNG_OPEN=this.open"><summary>📘 塔羅 × 雷諾曼｜雙牌系統補充解讀練習</summary><div class="lngb"><h4>一、練習目的</h4><p>透過塔羅與雷諾曼兩套系統搭配，練習不同牌卡之間的交叉解讀。</p><ul><li><b>塔羅：</b>提供核心狀況、心理狀態、發展脈絡與方向。</li><li><b>雷諾曼：</b>補充具體事件、人物、環境、互動與可能發生的情況。</li></ul><p>練習重點不是讓兩套牌說出相同答案，而是觀察雷諾曼如何補充、延伸或提供不同角度的訊息。</p><h4>二、抽牌流程</h4><p><b>第一階段：塔羅</b></p><ol><li>先確定占卜問題及牌陣。</li><li>洗牌一次。</li><li>依照牌陣順序抽出塔羅牌。</li><li>先完成塔羅各位置的初步解讀。</li></ol><p><b>第二階段：雷諾曼</b></p><ol><li>洗牌一次，設定本次補充解讀的整體目的。</li><li>依照塔羅牌陣的位置，逐一補充。</li><li>每個位置抽取兩張、三張或五張雷諾曼牌（初次預設兩張，可自行切換）。</li><li>不需要每個位置重新洗牌。</li><li>每次抽牌前，將注意力集中在目前要補充的位置。</li><li>抽出的牌不放回牌堆，依序完成所有位置。</li></ol><p><b>整體洗牌時的心念</b></p><blockquote>「請針對目前的塔羅牌陣，透過雷諾曼補充各個位置尚未呈現的具體訊息，幫助我更深入理解這次占卜的內容。」</blockquote><p><b>每個位置抽牌時的通用句型</b></p><blockquote>「請針對目前塔羅牌的 OO 位置補充，呈現更具體的訊息。」</blockquote><p>不需要每次重新說明整個問題，只要切換目前的位置焦點即可。</p><h4>三、不同牌位的補充提問</h4><table><thead><tr><th>塔羅位置</th><th>雷諾曼補充方向</th></tr></thead><tbody><tr><td>過去</td><td>補充過去影響目前狀況的具體因素。</td></tr><tr><td>現在</td><td>補充目前實際面臨的情況。</td></tr><tr><td>未來</td><td>補充未來可能出現的具體發展。</td></tr><tr><td>建議</td><td>補充可以採取的具體行動。</td></tr><tr><td>整體運勢</td><td>補充當下整體環境與可能發生的事情。</td></tr><tr><td>工作／學習</td><td>補充實際工作情況、互動及發展。</td></tr><tr><td>人際／感情</td><td>補充人物互動、關係及相關事件。</td></tr></tbody></table><h4>四、雷諾曼組合解讀原則</h4><p>每個位置依所選張數抽牌，以牌卡的組合進行解讀。練習順序：</p><ol><li>分別列出每張牌的核心關鍵字。</li><li>思考牌卡組合後形成什麼訊息。</li><li>嘗試將抽象牌義轉換成具體情境。</li><li>回頭對照塔羅，確認雷諾曼補充了什麼。</li></ol><p>例如（以兩張為例）：塔羅：寶劍八；雷諾曼：鳥＋魚。可能的思考方向：</p><ul><li>工作或財務方面的討論。</li><li>對收入或金錢產生不確定感。</li><li>溝通與財務議題交織，形成心理壓力。</li></ul><p>以上是練習思考方向，不代表唯一答案，仍須依照原始問題及實際牌面判斷。</p><h4>五、三層整合解讀法</h4><p>完成兩套牌的解讀後，進行三個層次的整理：</p><p><b>第一層｜塔羅核心</b></p><ul><li>目前的核心狀況是什麼？</li><li>當事人的心理狀態與發展脈絡是什麼？</li></ul><p><b>第二層｜雷諾曼補充</b></p><ul><li>可能涉及哪些具體事件？</li><li>有哪些人物、環境或外在因素？</li><li>牌卡組合起來呈現什麼情境？</li></ul><p><b>第三層｜整合判讀</b></p><ul><li>兩套牌有哪些共同訊息？</li><li>雷諾曼補充了哪些塔羅沒有明確呈現的細節？</li><li>是否出現不同觀點？</li><li>最後可以給出什麼具體建議？</li></ul><h4>六、幫客人占卜時的應用</h4><p>這套方法同樣適用於正式諮詢。基本原則：</p><ol><li>先依照客人的原始問題使用塔羅建立牌陣。</li><li>完成塔羅初步解讀。</li><li>再使用雷諾曼補充各個需要深入理解的位置。</li><li>每個位置依需要抽兩張、三張或五張雷諾曼。</li><li>不預設雷諾曼一定要支持塔羅的原始解讀。</li><li>若兩套牌呈現不同角度，應保留差異並進一步分析。</li></ol><h4>七、日常練習紀錄重點</h4><p>每次練習建議保留：</p><ul><li>日期</li><li>原始占卜問題</li><li>塔羅牌陣及各位置牌面</li><li>塔羅初步解讀</li><li>各位置的雷諾曼牌（依實際抽的張數）</li><li>雷諾曼組合解讀</li><li>雷諾曼補充了什麼</li><li>兩套牌的整合結果</li><li>自己的原始聯想</li><li>事後實際情況與復盤</li></ul><h4>八、最重要的學習原則</h4><p><b>塔羅負責建立脈絡，雷諾曼負責具體化訊息，最後由占卜者整合判讀。</b></p><p>不要讓塔羅的牌義限制雷諾曼的解讀，也不要為了讓兩套牌一致而刻意修改牌義。</p><p>透過持續練習，培養獨立解讀雷諾曼牌卡組合的能力，逐步建立自己的交叉解牌邏輯。</p></div></details>`;
// 舊版：所有雷諾曼共用一份防重複名單（2026-12-18 起不再使用，保留）
function dLnUsed(d){return new Set([].concat(d.lena?d.lena.cards:[],d.lenw?d.lenw.cards:[]).map(x=>x.c).filter(Boolean))}
// 2026-12-18 雷諾曼防重複分三組：①日記 ②今日運勢＋建議＋心態 ③今日整體（lenw）。各組獨立洗牌，不同組可以抽到相同的牌，同一組內不重複
const DLN_SET={diary:'diary',fort:'fam',adv:'fam',mind:'fam'};
const dLnSet=to=>DLN_SET[to]||('x:'+to);
const dLnSetName=to=>dLnSet(to)==='fam'?'今日運勢、建議、心態':(dLnPos(to)||'這個位置');
// 這個牌位所屬群組已用的牌：Map(牌→用在哪個位置)。skip＝不算的那一格（lena 索引）
function dLnUsedAt(d,k,skip){const s=dLnSet(k),m=new Map();(d.lena?d.lena.cards:[]).forEach((x,i)=>{if(x.c&&i!==skip&&dLnSet(x.to)===s&&!m.has(x.c))m.set(x.c,dLnPos(x.to)||'這組')});return m}
// 今日整體雷諾曼自己一組
function dLwUsed(d,skip){const m=new Map();(d.lenw?d.lenw.cards:[]).forEach((x,i)=>{if(x.c&&i!==skip&&!m.has(x.c))m.set(x.c,'今日整體')});return m}
// 同組其他格已用的牌直接不列出（自己這格的牌照常顯示）；別組用過的牌照常可選
function dLnOpts(v,used){return '<option value="">— 選雷諾曼 —</option>'+LEN_CARDS.map(x=>x===v?`<option selected>${rEsc(x)}</option>`:used.has(x)?'':`<option>${rEsc(x)}</option>`).join('')}
let DLN_WARN=null;
// 張數按鈕、提問文字（今日整體 scope='w'；各牌位 scope='g'+組別）
const dLnChips=(attr,n,aria)=>`<span class="lnwn" role="group" aria-label="${aria}">${DLN_NS.map(k=>`<button type="button" class="mchip" ${attr}="${k}" aria-pressed="${n===k}">${dLnZh(k)}張</button>`).join('')}</span>`;
const dLnAskBox=(t,id)=>`<div class="lnask"><p class="lnaskt"${id?` id="${id}"`:''}>${t}</p><button type="button" class="lnk lncp"${id?` id="${id}cp"`:''}>📋 複製</button></div>`;
// 減少張數：先收掉空白格；已選的牌放不下時不動資料，先列出會拿掉的牌請使用者確認
let DLN_CUT=null;
const dLnFit=(a,n)=>{const keep=a.slice();for(let i=keep.length-1;i>=0&&keep.length>n;i--)if(!keep[i].c)keep.splice(i,1);return {keep:keep.slice(0,n),drop:keep.slice(n)}};
const dLnCutBox=(scope,a)=>{if(!DLN_CUT||DLN_CUT.scope!==scope)return '';const {drop}=dLnFit(a,DLN_CUT.n);if(!drop.length)return '';
  return `<div class="lncut" role="alert"><p>改成${dLnZh(DLN_CUT.n)}張會拿掉已選的${drop.map(x=>`「${rEsc(x.c)}」`).join('')}，其他牌和已寫的文字都會保留。</p><div class="btns"><button type="button" class="btn ghost lncutok" data-n="${DLN_CUT.n}">確定改成${dLnZh(DLN_CUT.n)}張</button><button type="button" class="btn ghost lncutno">維持${dLnZh(a.length)}張</button></div></div>`};
// 把一組牌調成 n 張：回傳新的陣列；需要確認而還沒確認時回傳 null
function dLnResize(a,n,scope,force,mk){
  if(a.length<=n)return a.concat(Array.from({length:n-a.length},mk));
  const {keep,drop}=dLnFit(a,n);if(drop.length&&!force){DLN_CUT={scope,n};return null}return keep}
const dLnWarn=k=>DLN_WARN&&DLN_WARN.k===k?`<p class="hint lnwarn" role="alert">${rEsc(DLN_WARN.msg)}</p>`:'';
function dLnInline(d,k){
  const L=d.lena?d.lena.cards:[],G=d.lena?lnGroups(L):new Map(),e=[...G.entries()].find(([g,ix])=>L[ix[0]].to===k);
  if(!e)return `<div class="lnin"><button type="button" class="hdraw" id="dladdk" data-k="${k}">🔮 雷諾曼補充這張</button></div>`;
  const [g,ix]=e,used=dLnUsedAt(d,k);
  return `<div class="lngrp lnin" data-dlg="${g}"><div class="lnhd"><b class="lnb">雷</b><span>雷諾曼補充「${dLnPos(k)}」</span><button type="button" class="xb" id="dlrmg" aria-label="拿掉這組雷諾曼">✕</button></div>${dLnChips('data-dlp',ix.length,dLnPos(k)+'：雷諾曼張數')}${dLnCutBox('g'+g,ix.map(j=>L[j]))}${dLnAskBox(dLnAsk(ix.length))}<div class="lnpair${ix.length>2?' l3':''}">${ix.map(j=>`<div class="lnone" data-li="${j}"><select class="dls" aria-label="雷諾曼：選牌">${dLnOpts(L[j].c,used)}</select><small>${L[j].c?rEsc(lnKw(L[j].c)):'&nbsp;'}</small></div>`).join('')}</div>${dLnWarn('g'+g)}<div class="btns" style="margin:0"><button type="button" class="hdraw" id="dlrandg">🎲 抽</button></div></div>`}
// 這個牌位自己的雷諾曼（不含今日整體雷諾曼）
function dLnGroupOf(d,k){const L=d.lena?d.lena.cards:[];if(!L.length)return null;const G=lnGroups(L);const e=[...G.entries()].find(([g,ix])=>L[ix[0]].to===k);return e?e[1].map(j=>L[j]):null}
// 舊紀錄相容：以前雷諾曼只有一格共用解讀 in_lena。那天只有整體雷諾曼（沒有各位置補充）時，in_lena 就是整體解讀，直接沿用原欄位，不搬移資料
const dLegacyLnW=d=>!!(d.in_lena&&!(d.lena&&d.lena.cards.some(x=>x.c))&&!d.in_lenw);
const dLwKey=d=>dLegacyLnW(d)?'in_lena':'in_lenw';
const dCardOf=(d,k)=>k==='diary'?d.diary:(d.fortune.find(c=>c.p===({fort:'今日運勢',mind:'心態',adv:'建議'})[k])||null);
function dLoad(date){if(DTIMER||DDIRTY)dFlush();DMORN=null;DTAB=null;DSEL=date;DMONTH=date.slice(0,7);const e=DMAP[date];DDRAFT=e?dNorm(e):dFresh(date);DDIRTY=false;dDrawEd();dDrawRest()}
function dFUsed(){return new Set(((DDRAFT&&DDRAFT.fortune)||[]).map(x=>x.c).filter(Boolean))}
function dFRefresh(){const u=dFUsed();document.querySelectorAll('[data-fi]').forEach(r=>{const c=DDRAFT.fortune[+r.dataset.fi],sel=r.querySelector('select.fcs');if(!c||!sel)return;sel.innerHTML=rCardOpts(c.c,u);sel.value=c.c||''})}
function dRowF(i,c){
  return `<div class="rrow" data-fi="${i}"><div class="pl"><b>${i+1}</b>${i<DFP.length?`<span>${rEsc(c.p)}</span>`:`<input class="flb" value="${rEsc(c.p)}" aria-label="第 ${i+1} 張的牌位名稱">`}</div><select class="fcs" aria-label="${rEsc(c.p)}：選牌">${rCardOpts(c.c,dFUsed())}</select><label class="rv"><input type="checkbox" class="frc"${c.r?' checked':''}>逆位</label></div>`;
}
const dIn=(key,label,ph)=>`<label class="fl">${label}<input data-d="${key}" value="${rEsc(DDRAFT[key])}"${ph?` placeholder="${ph}"`:''}></label>`;
const dTa=(key,label,rows,ph)=>`<label class="fl">${label}<textarea rows="${rows||2}" data-d="${key}"${ph?` placeholder="${ph}"`:''}>${rEsc(DDRAFT[key])}</textarea></label>`;
// 沒有標籤文字的輸入框（標題另外顯示）
const dTx=(key,aria,ph,rows)=>`<textarea class="dta" rows="${rows||2}" data-d="${key}" aria-label="${aria}"${ph?` placeholder="${ph}"`:''}>${rEsc(DDRAFT[key])}</textarea>`;
// 晚上只讀早上的解讀，不提供輸入框，避免覆蓋早上的原始紀錄
const dRO=t=>`<div class="dro">${t?rEsc(t):'<span class="hint">（早上沒有寫）</span>'}</div>`;
const dCardTag=c=>c&&c.c?`${rEsc(c.c)}${c.r?'（逆）':''}`:'未選';
const DINK={'今日運勢':'in_fort','建議':'in_adv','心態':'in_mind'};
const DNAME={diary:'日記',fort:'今日運勢',adv:'建議',mind:'心態'};
const DICON={diary:'📖',fort:'💗',adv:'🌱',mind:'🌸'};
let DOPEN=new Set(['diary']); // 手機版展開中的牌位
function dEvList(d){return typeof d.evs==='string'?d.evs.split('\n'):[d.ev1||'',d.ev2||'',d.ev3||'']}
function dEvText(d){if(typeof d.evs==='string')return d.evs;return [d.ev1||'',d.ev2||'',d.ev3||''].join('\n').replace(/\n+$/,'')}
const DLEGACYEV=DK.flatMap(([k,n])=>[[k,n+'・塔羅'],['ln_'+k,n+'・雷諾曼']]).concat([['lena','雷諾曼・舊版共用']]);
function dHistoricalEvents(d){
  const events=dEvList(d);
  return DLEGACYEV.flatMap(([k,name])=>{
    const link=d['e_'+k],note=d['ev_'+k];
    if(!link&&!note)return [];
    const text=d.legacyEventText?.[k]??String(events[Number(link)-1]||'').trim();
    const event=link==='none'?'都沒有對上':link?(text||'原第 '+link+' 行（目前沒有事件文字）'):'';
    return [{name,event,note}];
  });
}
// 舊的 e_* 指向事件行號。首次編輯全天事件時，先保存舊連結對應的文字。
function dSetEventText(d,value){
  if(value===dEvText(d))return;
  const events=dEvList(d);
  for(const [k] of DLEGACYEV){
    const link=d['e_'+k];
    if(!link||link==='none')continue;
    d.legacyEventText??={};
    d.legacyEventText[k]??=String(events[Number(link)-1]||'').trim();
  }
  d.evs=value;
}
function dHistoricalEventsBox(d){
  const rows=dHistoricalEvents(d);
  if(!rows.length)return '';
  return `<details class="dold dhistory"><summary>歷史事件關聯與補充</summary><ul>${rows.map(({name,event,note})=>`<li><b>${name}</b>${event?`<div>對上的事：${rEsc(event)}</div>`:''}${note?`<div>補充：${rEsc(note)}</div>`:''}</li>`).join('')}</ul></details>`;
}
function dDefTab(d){const saved=!!DMAP[d.date],full=d.diary.c&&d.fortune.slice(0,DFP.length).every(c=>c.c);
  const eve=dEvList(d).some(x=>String(x).trim())||d.gpt||DK.some(([k])=>d['m_'+k]||d['e_'+k]||d['re_'+k]||d['re_ln_'+k]);
  if(!saved||!full)return 'am';if(eve||d.date<rToday()||new Date().getHours()>=15)return 'pm';return 'am'}
function dSaveBar(am){return `<div class="panel dsavebar"><div class="btns"><button type="button" class="btn" id="dsave">💾 儲存</button>${am?'<button type="button" class="btn ghost" data-dtab="pm">晚上復盤 →</button>':''}${DMAP[DDRAFT.date]?'<button type="button" class="btn ghost" id="ddel">刪除這天</button>':''}</div><p class="msg dsv" role="status"></p></div>`}
function dMatchBlock(d,k,name){
  return `<div class="dsub"><p class="dsl">吻合程度</p>
    <div class="mchips" role="group" aria-label="${name}吻合程度">${DMATCH.map(m=>`<button type="button" class="mchip" data-m="${k}" data-v="${m}" aria-pressed="${d['m_'+k]===m}">${m}</button>`).join('')}</div></div>`;
}
function dTPick(d,k){
  if(k==='diary')return `<div class="dcpick"><select id="dcard" aria-label="日記牌：選牌">${rCardOpts(d.diary.c)}</select><div class="dcrow"><label class="rv"><input type="checkbox" id="drev"${d.diary.r?' checked':''}>逆位</label><button type="button" class="hdraw" id="drand">🔮 幫我抽一張</button></div></div>`;
  const i=d.fortune.findIndex(c=>c.p===DNAME[k]);if(i<0)return '';const c=d.fortune[i];
  return `<div class="dcpick" data-fi="${i}"><select class="fcs" aria-label="${rEsc(c.p)}：選牌">${rCardOpts(c.c,dFUsed())}</select><div class="dcrow"><label class="rv"><input type="checkbox" class="frc"${c.r?' checked':''}>逆位</label></div></div>`}
const dLnFig=a=>`<div class="dlimgs">${a.map(x=>`<figure><div class="pc">${x.c?lnFace(x):'雷'}</div><figcaption>${x.c?rEsc(x.c):'未選'}</figcaption></figure>`).join('')}</div>`;
// 一個牌位：上方塔羅，下方這個牌位自己的雷諾曼
function dPosCard(d,k,pm){
  const name=DNAME[k],c=dCardOf(d,k),open=DOPEN.has(k),G=dLnGroupOf(d,k),Gc=G?G.filter(x=>x.c):[];
  let h=`<section class="dpc${open?' open':''}" data-pk="${k}"><button type="button" class="dph" data-pt="${k}" aria-expanded="${open}"><span class="dpi" aria-hidden="true">${DICON[k]}</span><span class="dpt">${name}・${dCardTag(c)}</span>${Gc.length?`<span class="dpln">雷 ${Gc.length}</span>`:''}<span class="dpchev" aria-hidden="true"></span></button><div class="dpb">`;
  h+=`<div class="dtz"><div class="pc dpcimg">${c&&c.c?rFace(c):'?'}</div>${pm?'':dTPick(d,k)}</div>`;
  h+=`<div class="dsub"><p class="dsl t">塔羅解讀（早上）</p>${pm?dRO(d['in_'+k]):dTx('in_'+k,name+'：塔羅早上解讀','我認為這張牌的意思（幾個關鍵字也可以）')}</div>`;
  if(pm)h+=dMatchBlock(d,k,name+'塔羅')+`<div class="dsub"><p class="dsl">🌙 晚上重新理解</p>${dTx('re_'+k,name+'：塔羅晚上重新理解','回頭看，這張牌想說的是…')}</div>`;
  h+=`<div class="dlz"><p class="dsl ln">🔮 雷諾曼補充・${name}</p>`;
  if(pm){
    if(Gc.length)h+=dLnFig(Gc)+`<div class="dsub"><p class="dsl t">雷諾曼解讀（早上）</p>${dRO(d['in_ln_'+k])}</div>`+dMatchBlock(d,'ln_'+k,name+'雷諾曼')+`<div class="dsub"><p class="dsl">🌙 晚上重新理解</p>${dTx('re_ln_'+k,name+'：雷諾曼晚上重新理解','回頭看，這組雷諾曼補充了什麼…')}</div>`;
    else h+='<p class="hint">這個位置沒有雷諾曼補充。</p>';
  }else{
    if(Gc.length)h+=dLnFig(Gc);
    h+=dLnInline(d,k);
    if(G)h+=`<div class="dsub"><p class="dsl t">雷諾曼解讀（早上）</p>${dTx('in_ln_'+k,name+'：雷諾曼早上解讀',dLnZh(G.length)+'張牌組合起來的意思')}</div>`;
  }
  return h+'</div></div></section>';
}
// 今日整體雷諾曼：獨立抽的牌，不屬於任何塔羅牌位
function dLwBox(d,pm){
  const W=d.lenw?d.lenw.cards:null,key=dLwKey(d);
  let h=`<div class="panel dlw"><h3>🎲 今日整體雷諾曼</h3><p class="hint" style="margin:0">獨立洗牌，和各位置補充的雷諾曼分開記錄，可以抽到相同的牌；雷諾曼沒有逆位。</p>`;
  if(!pm){h+=`<label class="lnaon lnwon"><input type="checkbox" id="dlwon"${W?' checked':''}> 抽今日整體雷諾曼</label>`;
    if(W){const used=dLwUsed(d);
      h+=`<div class="lngrp"><div class="lnhd"><b class="lnb">整</b><span>抽</span>${dLnChips('data-dln',W.length,'今日整體雷諾曼：張數')}</div><p class="hint" style="margin:0">會記住你選的張數，之後每天照這個張數。</p>${dLnCutBox('w',W)}${dLnAskBox(dLwAsk(W.length),'dlwask')}<div class="lnpair lw">${W.map((x,j)=>`<div class="lnone" data-lw="${j}"><select class="dlws" aria-label="今日整體雷諾曼：選牌">${dLnOpts(x.c,used)}</select><small>${x.c?rEsc(lnKw(x.c)):'&nbsp;'}</small></div>`).join('')}</div>${dLnWarn('w')}<div class="btns" style="margin:0"><button type="button" class="btn ghost" id="dlrand">🔮 幫我抽</button></div></div>`}}
  const shown=W?W.filter(x=>x.c):[];
  h+=`<div class="dlwg">${shown.length?dLnFig(shown):''}<div class="dlwt">`;
  if(W||d[key])h+=`<div class="dsub"><p class="dsl t">整體雷諾曼組合解讀（早上）${key==='in_lena'?' <small>舊紀錄的雷諾曼解讀</small>':''}</p>${pm?dRO(d[key]):dTx(key,'今日整體雷諾曼：早上解讀','牌卡組合起來，今天有哪些值得留意的事情？')}</div>`;
  if(pm&&(W||d[key]||d.lw_sum))h+=`<div class="dsub"><p class="dsl">🌙 今日整體心得</p>${dTx('lw_sum','今日整體雷諾曼：今日整體心得','回頭看今天，這組牌和今天整體的關係…',3)}</div>`;
  if(pm&&!W&&!d[key]&&!d.lw_sum)h+='<p class="hint">今天沒有抽整體雷諾曼。要抽的話，到「早上」勾選。</p>';
  h+='</div></div>';
  return h+(pm?'':DLN_GUIDE())+'</div>'}
// 牌與牌之間的關聯：只看塔羅與塔羅（沿用 rel1～rel4）
function dRelBox(){return `<div class="panel drel"><h3>📖 牌與牌之間的關聯（塔羅牌）</h3><p class="hint" style="margin:0">觀察各位置塔羅牌之間的關係：重複的元素、數字或人物，故事有沒有連貫，整個牌陣的共同主題，以及自己的延伸聯想。這裡只看塔羅，不放雷諾曼。</p>
  ${dIn('rel1','日記牌 × 今天的運勢','同一件事？互補？對照？')}${dIn('rel2','建議 × 心態','建議怎麼回應我當下的心態？')}${dIn('rel3','其他值得注意的組合','例如重複的花色、數字、圖像')}${dIn('rel4','哪些牌其實對應不同的事？')}</div>`}
function dEditor(){
  const d=DDRAFT,saved=!!DMAP[d.date];
  if(!DTAB)DTAB=dDefTab(d);
  const pm=DTAB==='pm';
  const old=DQ.filter(([k])=>d[k]).map(([k,q])=>dTa(k,q)).join('')+(d.morning?dTa('morning','第一眼的直覺（舊欄位）'):'')+(d.fread?dTa('fread','今天的運勢、建議、心態在說什麼？（舊欄位）'):'')+(d.freflect?dTa('freflect','今天實際過得怎樣？（舊欄位）'):'')+(d.story?dTa('story','整合成今天的故事（舊欄位）'):'')
    +(d.sum1||d.sum2||d.sum3||d.sum4?dIn('sum1','今天發生了（舊欄位）')+dIn('sum2','事情的發展是（舊欄位）')+dIn('sum3','當時我的感受是（舊欄位）')+dIn('sum4','我可以採取的方向是（舊欄位）'):'')
    +(d.hit||d.fhit?`<p class="hint">舊的分數：日記牌呼應 ${rEsc(d.hit||'－')}／5、運勢準確度 ${rEsc(d.fhit||'－')}／5</p>`:'');
  const oldDeep=DK.map(([k,name])=>(d['b_'+k]||d['u_'+k]||d['pm_'+k])?`<p class="dgrp">${name}・${dCardTag(dCardOf(d,k))}</p>${d['b_'+k]?dIn('b_'+k,'圖像或牌義依據（舊欄位）'):''}${d['u_'+k]?dIn('u_'+k,'不吻合／尚未確認（舊欄位）'):''}${d['pm_'+k]?dIn('pm_'+k,'個人牌義（舊欄位）'):''}`:'').join('')+(d.best?dIn('best','哪個聯想最有圖像依據？（舊欄位）'):'')+(d.forced?dIn('forced','哪個聯想可能是硬套？（舊欄位）'):'')+(d.ask?dIn('ask','還想釐清的問題（舊欄位）'):'');
  // 舊版雷諾曼共用解讀仍可編輯，事件關聯及補充集中在全天事件下方。
  const oldSharedReading=!dLegacyLnW(d)&&d.in_lena;
  const oldLn=oldSharedReading||d.m_lena?`<p class="dgrp">雷諾曼・舊版共用的解讀</p>${oldSharedReading?dIn('in_lena','我認為這組雷諾曼的意思（舊欄位）'):''}${d.m_lena?`<p class="hint">吻合程度：${rEsc(d.m_lena)}</p>`:''}`:'';
  const extra=d.fortune.slice(DFP.length);
  const head=`<div class="panel"><h3>${d.date===rToday()?'今天':rEsc(d.date.replace(/-/g,'/'))}</h3>
  <label class="fl">日期<input type="date" id="ddate" value="${rEsc(d.date)}"></label>
  <p class="hint">選好牌就會自動儲存，之後寫的每一格也會自動存；右下角會顯示儲存狀態，也可以隨時按「💾 儲存」。</p>
  ${dBakOffer(d)}
  ${saved&&d.gpt&&!pm?`<details class="dgsum"><summary>💬 這天的統整</summary><div class="gptv">${rEsc(d.gpt)}</div></details>`:''}
  <div class="dtabs" role="tablist"><button type="button" role="tab" data-dtab="am" aria-selected="${!pm}">🌙 早上</button><button type="button" role="tab" data-dtab="pm" aria-selected="${pm}">🌜 晚上</button></div>
  </div>`;
  const grid=`<div class="dgrid">${DLTO.map(([k])=>dPosCard(d,k,pm)).join('')}</div>`;
  if(!pm)return head+`<div class="panel dtool"><h3>🌙 早上・抽牌與解讀</h3><p class="hint" style="margin:0">一早睡醒、還沒做任何事，直接翻的那一張是日記牌：今天的主題。今日運勢、建議、心態針對今天一整天：運勢看事情的發展，建議看可以怎麼做，心態看問這個問題的當下，自己是用什麼心態面對今天。每張塔羅下面可以按「🔮 雷諾曼補充這張」，抽兩張、三張或五張，會記住你選的張數。</p>
  <div class="btns dnum"><label class="rv">今日運勢起抽<input type="number" id="fn" min="1" max="20" value="${d.fortune.length}" inputmode="numeric">張</label><button type="button" class="btn ghost" id="frand">🔮 幫我抽</button><button type="button" class="btn ghost" id="fadd">＋ 加一張</button>${extra.length?'<button type="button" class="btn ghost" id="frm">－ 少一張</button>':''}</div>
  ${extra.length?`<p class="dgrp">加抽的牌</p>${extra.map((c,j)=>dRowF(j+DFP.length,c)).join('')}<div class="pv"><div class="pvrow" id="fpv">${dFpv()}</div></div>`:''}
  </div>`+grid+`<div class="dbots">${dLwBox(d,false)}</div>`+dSaveBar(true);
  return head+`<div class="panel"><h3>🌜 晚上・復盤解讀</h3>
  <label class="fl dgrp2">今天實際發生的事<textarea rows="4" data-d="evs" placeholder="想到什麼就寫，一行記一件事。">${rEsc(dEvText(d))}</textarea></label>
  ${dHistoricalEventsBox(d)}
  <p class="hint" style="margin:0">早上的解讀在這裡只能看；要修改早上的內容，請切回「🌙 早上」。</p>
  ${extra.some(c=>c.c)?`<div class="pv"><div class="pvrow">${extra.filter(c=>c.c).map(c=>`<div><div class="pc">${rFace(c)}</div><span class="pvl">${rEsc(c.p)}</span></div>`).join('')}</div></div>`:''}
  </div>`+grid+`<div class="dbots two">${dRelBox()}${dLwBox(d,true)}</div>
  <div class="panel"><div class="btns"><button type="button" class="btn" id="dmd">📋 複製去問 GPT</button></div><p class="msg" id="dmsg" role="status"></p><div id="dmdbox"></div>
  <label class="fl" style="margin-top:8px">💬 GPT 的統整（討論完把【今日統整】貼回來）<textarea rows="7" data-d="gpt" placeholder="【今日統整】…">${rEsc(d.gpt)}</textarea></label>
  <label class="fl dgrp2" style="margin-top:10px">📖 牌感筆記（有空再寫）<textarea rows="9" data-d="deep" placeholder="正義逆位 × 聖杯八逆位&#10;核心主題：&#10;牌面｜個人牌感：&#10;實際生活案例：&#10;兩張牌的關聯：&#10;解牌提醒：">${rEsc(d.deep)}</textarea></label>
  <p class="hint">筆記裡提到哪張牌（例如正義、聖杯八），整段就會收進「牌義」分頁那張牌底下的「我的日記牌感」。</p>
  ${old||oldDeep||oldLn?`<details class="dold"><summary>之前版本寫的內容</summary>${old}${oldDeep}${oldLn}</details>`:''}
  </div>`+dSaveBar(false);
}
function dFpv(){return DDRAFT.fortune.slice(DFP.length).map((c,j)=>`<div><div class="pc">${c.c?rFace(c):j+DFP.length+1}</div><span class="pvl">${rEsc(c.p)}</span></div>`).join('')}
function dMd(){
  const d=DDRAFT,ct=c=>c&&c.c?c.c+(c.r?'（逆位）':''):'（未選）',L=[];
  const order=[['diary','日記'],['fort','運勢'],['adv','建議'],['mind','心態']];
  const kw=c=>{const k=lnKw(c);return k?c+'＝'+k:c};
  L.push(`# ${d.date.replace(/-/g,'/')}｜每日塔羅日記`,'','## 今日抽牌');
  order.forEach(([k,n])=>L.push(`- ${n}：${ct(dCardOf(d,k))}`));
  d.fortune.slice(DFP.length).filter(c=>c.c).forEach(c=>L.push(`- ${c.p}：${ct(c)}`));
  if(d.lena&&d.lena.cards.some(x=>x.c)){const by=new Map();d.lena.cards.filter(x=>x.c).forEach(x=>{if(!by.has(x.to))by.set(x.to,[]);by.get(x.to).push(x.c)});by.forEach((a,to)=>L.push(`- 雷諾曼補充「${dLnPos(to)}」：${a.join('＋')}`))}
  if(d.lenw&&d.lenw.cards.some(x=>x.c))L.push(`- 今日整體雷諾曼：${d.lenw.cards.filter(x=>x.c).map(x=>x.c).join('＋')}`);
  L.push('','（日記牌是一早睡醒直接翻的；運勢、建議、心態是針對今天一整天，心態指我問這個問題的當下，用什麼心態面對今天。每個位置的雷諾曼只補充那一張塔羅；今日整體雷諾曼是另外獨立抽的。）');
  const evs=dEvList(d).map(x=>String(x).trim()).filter(Boolean);
  if(evs.length){L.push('','## 今天實際發生的事');evs.forEach((x,i)=>L.push(`${i+1}. ${x}`))}
  L.push('','## 單張牌');
  order.forEach(([k,n])=>{const c=dCardOf(d,k);if(!c||!c.c)return;
    L.push('',`### ${n}：${ct(c)}`,`- 我認為的意思（早上）：${d['in_'+k]||''}`,`- 是否符合：${d['m_'+k]||''}`);
    if(d['re_'+k])L.push(`- 晚上重新理解：${d['re_'+k]}`);
    if(d['b_'+k])L.push(`- 圖像或牌義依據：${d['b_'+k]}`);
    if(d['u_'+k])L.push(`- 不吻合／尚未確認：${d['u_'+k]}`);
    if(d['pm_'+k])L.push(`- 我的新牌感：${d['pm_'+k]}`);
    const G=(dLnGroupOf(d,k)||[]).filter(x=>x.c);
    if(G.length){L.push(`- 雷諾曼補充：${G.map(x=>x.c).join('＋')}`,`  - 關鍵字：${G.map(x=>kw(x.c)).join('；')}`,`  - 我認為的意思（早上）：${d['in_ln_'+k]||''}`,`  - 是否符合：${d['m_ln_'+k]||''}`);
      if(d['re_ln_'+k])L.push(`  - 晚上重新理解：${d['re_ln_'+k]}`)}});
  if(d.lenw&&d.lenw.cards.some(x=>x.c)){const W=d.lenw.cards.filter(x=>x.c);
    L.push('',`### 今日整體雷諾曼：${W.map(x=>x.c).join('＋')}`,`- 關鍵字：${W.map(x=>kw(x.c)).join('；')}`,`- 整體解讀（早上）：${d[dLwKey(d)]||''}`);
    if(d.lw_sum)L.push(`- 今日整體心得：${d.lw_sum}`)}
  const oldSharedReading=!dLegacyLnW(d)&&d.in_lena;
  if(oldSharedReading||d.m_lena){
    L.push('','### 雷諾曼（舊版共用的解讀）');
    if(oldSharedReading)L.push(`- 我認為的意思：${oldSharedReading}`);
    if(d.m_lena)L.push(`- 是否符合：${d.m_lena}`);
  }
  const historical=dHistoricalEvents(d);
  if(historical.length){
    L.push('','## 歷史事件關聯與補充');
    historical.forEach(({name,event,note})=>{
      L.push(`- ${name}`);
      if(event)L.push(`  - 對上的事：${event}`);
      if(note)L.push(`  - 補充：${note}`);
    });
  }
  if(d.deep)L.push('','## 我的牌感筆記',d.deep);
  const rel=[['日記牌 × 今天的運勢',d.rel1],['建議 × 心態',d.rel2],['其他組合',d.rel3],['對應不同事件的牌',d.rel4]].filter(x=>x[1]);
  if(rel.length){L.push('','## 我看到的牌與牌互動（塔羅）');rel.forEach(([k,v])=>L.push(`- ${k}：${v}`))}
  if(d.sum1||d.sum2||d.sum3||d.sum4)L.push('','## 我的整體解讀',`今天發生了${d.sum1||'＿＿'}，事情的發展是${d.sum2||'＿＿'}，當時我的感受是${d.sum3||'＿＿'}，我可以採取的方向是${d.sum4||'＿＿'}。`);
  const more=[['最有圖像依據的聯想',d.best],['可能是硬套的聯想',d.forced],['還想釐清的問題',d.ask]].filter(x=>x[1]);
  if(more.length){L.push('','## 牌感收穫');more.forEach(([k,v])=>L.push(`- ${k}：${v}`))}
  L.push('','---','請幫我：',
   '1. 逐張看我的牌義和今天的事：哪些連結有圖像或牌義依據、哪些可能是硬套、有沒有我沒想到的解讀、哪裡其實不吻合。請直接指出，不用只說符合。',
   '2. 再看牌與牌之間的互動：日記牌和今天的運勢有沒有呼應、建議怎麼回應我當下的心態，以及其他值得注意的組合（重複的花色、數字、圖像）。我寫的互動也請幫我看有沒有道理。',
   '3. 最後用下面的格式幫我統整，我會貼回我的日記：','',
   '【今日統整】','- 今天的主題：','- 今天的主題（日記牌）：','- 今天的運勢（運勢、建議、心態）：','- 牌與牌的互動：','- 可能硬套的地方：','- 我的新牌感：','- 明天可以留意：');
  return L.join('\n');
}
function dCal(){
  const [y,m]=DMONTH.split('-').map(Number),first=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate(),td=rToday();
  let cells='';for(let i=0;i<first;i++)cells+='<div></div>';
  for(let d=1;d<=days;d++){const ds=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,e=DMAP[ds];
    const c0=e?(e.diary&&e.diary.c?e.diary:(e.fortune||[]).find(c=>c.c)):null;
    cells+=`<button type="button" class="dday${ds===DSEL?' sel':''}${ds===td?' today':''}" data-day="${ds}" aria-label="${ds}${c0?'：'+rEsc(c0.c):''}"><span>${d}</span>${c0?`<div class="pc mini">${rFace(c0)}</div>`:''}</button>`}
  return `<div class="panel"><div class="dmh"><button type="button" class="btn ghost" data-mon="-1" aria-label="上個月">‹</button><h3>${y} 年 ${m} 月</h3><button type="button" class="btn ghost" data-mon="1" aria-label="下個月">›</button></div><div class="dcal"><b>日</b><b>一</b><b>二</b><b>三</b><b>四</b><b>五</b><b>六</b>${cells}</div><p class="rnote">格子裡是那天的日記牌。點日期可以看或補寫那天的日記。</p></div>`;
}
function dStats(){
  const es=Object.values(DMAP).filter(e=>dHas(e)&&String(e.date).startsWith(DMONTH));
  if(!es.length)return '<div class="panel"><h3>📊 這個月的牌</h3><p class="rnote">這個月的統計會出現在這裡，寫完第一天日記就會開始累積。</p></div>';
  const S={maj:0,wand:0,cup:0,sword:0,pent:0},cnt=new Map();let n=0,rev=0;
  es.forEach(e=>[e.diary].concat(e.fortune||[]).forEach(c=>{if(!c||!c.c)return;n++;if(c.r)rev++;const k=NAMEIDX[c.c];if(k!=null)S[CARDS[k].suit]++;cnt.set(c.c,(cnt.get(c.c)||0)+1)}));
  const L=[['maj','大牌','var(--s-maj,#b0833f)'],['wand','權杖（火）','var(--s-wand,#d4692a)'],['cup','聖杯（水）','var(--s-cup,#2f7fc1)'],['sword','寶劍（風）','var(--s-sword,#5a5f86)'],['pent','錢幣（土）','var(--s-pent,#2f8a55)']];
  const rep=[...cnt.entries()].filter(([,v])=>v>1).sort((a,b)=>b[1]-a[1]).slice(0,8);
  return `<div class="panel"><h3>📊 這個月的牌</h3><div class="kpi dkpi"><div><b>抽牌天數</b><span>${es.length}</span></div><div><b>總張數</b><span>${n}</span></div><div><b>逆位</b><span>${rev}</span></div></div>
  <div class="dbar" role="img" aria-label="這個月各元素比例">${L.map(([k,,c])=>S[k]?`<i style="width:${S[k]/n*100}%;background:${c}"></i>`:'').join('')}</div>
  <div class="dleg">${L.map(([k,l,c])=>`<span><i style="background:${c}"></i>${l} <b>${S[k]}</b></span>`).join('')}</div>
  ${rep.length?`<p class="rnote" style="margin-top:10px"><b>這個月重複出現的牌</b></p><div class="drep">${rep.map(([c,v])=>`<span><span class="pc mini">${rFace({c})}</span>${rEsc(c)} ×${v}</span>`).join('')}</div>`:''}</div>`;
}
function dDrawRest(){const el=document.getElementById('dRest');if(!el)return;const wide=document.documentElement.classList.contains('wide');
  const n=Object.values(DMAP).filter(e=>dHas(e)&&String(e.date).startsWith(DMONTH)).length;
  el.innerHTML=`<details class="drestd"${wide||DRESTOPEN?' open':''}><summary>📅 ${+DMONTH.slice(5)} 月月曆・本月統計（${n} 天）</summary><div class="drestb">${dCal()}${dStats()}</div></details>`;
  const det=el.querySelector('details');det.addEventListener('toggle',()=>{if(!document.documentElement.classList.contains('wide'))DRESTOPEN=det.open})}

function dDrawEd(){const el=document.getElementById('dEd');if(el)el.innerHTML=dEditor()}
function dRandIdx(n,exclude){const pool=CARDS.map((_,i)=>i).filter(i=>!exclude.has(CARDS[i].name));n=Math.min(n,pool.length);const a=new Uint32Array(n*2);crypto.getRandomValues(a);
  const out=[];for(let i=0;i<n;i++){const j=i+a[i]%(pool.length-i);[pool[i],pool[j]]=[pool[j],pool[i]];out.push({c:CARDS[pool[i]].name,r:a[n+i]%2===1})}return out}
// 個人牌義收進「牌義」分頁
const DNAMES=CARDS.map(c=>[c.name,c.name.replace(/\s/g,'').toUpperCase()]).sort((a,b)=>b[1].length-a[1].length);
function dDeepCards(t,e){let s=String(t||'').replace(/\s/g,'').toUpperCase();const out=[];
  const today=new Set([e&&e.diary&&e.diary.c].concat(((e&&e.fortune)||[]).map(c=>c.c)).filter(Boolean));
  DNAMES.forEach(([name,nm])=>{let i,hit=false,rv=false;while((i=s.indexOf(nm))>=0){const after=s.slice(i+nm.length),ori=/^[（(]?[正逆]位?/.test(after);
    if(today.has(name)||ori){hit=true;if(/^[（(]?逆/.test(after))rv=true}
    s=s.slice(0,i)+'\u0000'.repeat(nm.length)+s.slice(i+nm.length)}if(hit)out.push([name,rv])});
  return out}
function dBuildSense(){
  const S={};Object.values(DMAP).forEach(e=>{DK.forEach(([k,name])=>{const t=e['pm_'+k],c=dCardOf(e,k);if(t&&c&&c.c){(S[c.c]=S[c.c]||[]).push({date:e.date,pos:name,r:c.r,text:t})}});
    if(e.deep)dDeepCards(e.deep,e).forEach(([n,r])=>{(S[n]=S[n]||[]).push({date:e.date,pos:'牌感筆記',r,text:e.deep})})});
  Object.values(S).forEach(a=>a.sort((x,y)=>String(y.date).localeCompare(String(x.date))));DSENSE=S;
}
function dSenseHTML(c){
  const a=(typeof DSENSE==='object'&&DSENSE)?DSENSE[c.name]:null;if(!a||!a.length)return '';
  return `<div class="sec dsense"><h4>我的日記牌感</h4><ul>${a.map(x=>`<li><b>${rEsc(x.date)}</b>（${rEsc(x.pos)}${x.r?'・逆位':''}）${rEsc(x.text)}</li>`).join('')}</ul></div>`;
}
function dStatus(t){document.querySelectorAll('#dEd .dsv').forEach(m=>m.textContent=t);const c=document.getElementById('dChip');if(c){c.textContent=t==='…'?'儲存中…':t;c.hidden=!t;c.classList.toggle('bad',/失敗/.test(t));c.classList.toggle('ok',/已/.test(t)&&!/失敗/.test(t))}}
const DBAK='fz-tarot-diary-bak';
function dBakGet(date){try{const b=JSON.parse(localStorage.getItem(DBAK)||'null');return b&&b.date===date?b:null}catch(e){return null}}
function dBakSet(){try{localStorage.setItem(DBAK,JSON.stringify(DDRAFT))}catch(e){}}
function dBakDel(date){try{const b=JSON.parse(localStorage.getItem(DBAK)||'null');if(!b||b.date===date)localStorage.removeItem(DBAK)}catch(e){}}
function dBakOffer(d){
  if(DDIRTY)return '';const b=dBakGet(d.date);if(!b||!dHas(b))return '';
  const sig=o=>{const c=Object.assign({},o);delete c.updated;return JSON.stringify(c)};
  if(sig(dNorm(b))===sig(d))return '';
  return `<div class="dbak"><p class="hint">這台手機上有這天還沒存好的內容，要接著寫嗎？</p><div class="btns"><button type="button" class="btn ghost" id="dbakyes">接著寫</button><button type="button" class="btn ghost" id="dbakno">不用</button></div></div>`;
}
function dQueue(){DDIRTY=true;dBakSet();clearTimeout(DTIMER);dStatus('…');DTIMER=setTimeout(dFlush,1200)}
async function dFlush(){
  clearTimeout(DTIMER);DTIMER=null;
  if(!dHas(DDRAFT)){dStatus('選好牌之後就會自動儲存');return}
  if(!DSTORE){dStatus('準備中…');DTIMER=setTimeout(dFlush,1500);return}
  if(DSAVING){DPEND=true;return}
  DSAVING=true;const doc=Object.assign({},JSON.parse(JSON.stringify(DDRAFT)),{updated:Date.now()});delete doc._lenaOff;delete doc._lenwOff;delete doc._lnAsk;delete doc._keepNote;DDRAFT.updated=doc.updated;
  const was=!!DMAP[doc.date];
  let ok=false;
  try{await DSTORE.save(doc);ok=true;DMAP[doc.date]=dNorm(doc);dBuildSense();if(!DTIMER&&!DPEND){DDIRTY=false;dBakDel(doc.date)}dDrawRest();
    if(!was&&DSEL===doc.date){const b=document.querySelector('#dEd #dmd');if(b&&!document.getElementById('ddel'))b.insertAdjacentHTML('afterend','<button type="button" class="btn ghost" id="ddel">刪除這天</button>')}
    dStatus('✓ 已自動儲存 '+new Date().toTimeString().slice(0,5))}
  catch(err){dStatus('自動儲存失敗（'+((err&&(err.code||err.message))||'請稍後再試')+'），稍後會再試一次');DDIRTY=true;DTIMER=setTimeout(dFlush,5000)}
  DSAVING=false;if(DPEND){DPEND=false;dFlush()}
  return ok
}
(function(){
  const box=document.getElementById('diaryBody');
  const syncF=()=>{if(DMORN===null)DMORN=true;const y=window.scrollY;dDrawEd();window.scrollTo(0,y);dQueue()};
  const reDraw=()=>{const y=window.scrollY;dDrawEd();window.scrollTo(0,y)}; // 只重畫、不存檔
  box.addEventListener('change',e=>{const t=e.target,fi=t.closest('[data-fi]');DLN_WARN=null;DLN_CUT=null;
    if(t.id==='dlnon'||t.id==='dlwon')delete DDRAFT._lnAsk;
    if(t.id==='dlnon'){if(t.checked)DDRAFT.lena=DDRAFT._lenaOff||dLaBlank();else{DDRAFT._lenaOff=DDRAFT.lena;delete DDRAFT.lena}lnPref('fz-tarot-lna-d',t.checked);syncF()}
    else if(t.id==='dlwon'){if(t.checked)DDRAFT.lenw=DDRAFT._lenwOff||dLwBlank();else{DDRAFT._lenwOff=DDRAFT.lenw;delete DDRAFT.lenw}lnPref('fz-tarot-lnw-d',t.checked);syncF()}
    else if(t.classList.contains('dls')&&DDRAFT.lena){const j=+t.closest('[data-li]').dataset.li,x=DDRAFT.lena.cards[j];if(x){const u=dLnUsedAt(DDRAFT,x.to,j);if(t.value&&u.has(t.value)){DLN_WARN={k:'g'+x.g,msg:`「${t.value}」${dLnSetName(x.to)}這組已經抽過，同一組不能重複，請換一張。`};t.value=x.c||''}else x.c=t.value;syncF()}}
    else if(t.classList.contains('dlws')&&DDRAFT.lenw){const j=+t.closest('[data-lw]').dataset.lw,x=DDRAFT.lenw.cards[j];if(x){const u=dLwUsed(DDRAFT,j);if(t.value&&u.has(t.value)){DLN_WARN={k:'w',msg:`「${t.value}」今日整體雷諾曼這組已經抽過，同一組不能重複，請換一張。`};t.value=x.c||''}else x.c=t.value;syncF()}}
    else if(t.classList.contains('dlto')&&DDRAFT.lena){const g=+t.closest('[data-dlg]').dataset.dlg;DDRAFT.lena.cards.forEach(x=>{if(x.g===g)x.to=t.value});syncF()}
    else if(t.id==='dcard'){DDRAFT.diary.c=t.value;syncF()}
    else if(t.id==='drev'){DDRAFT.diary.r=t.checked;syncF()}
    else if(t.id==='ddate'){if(t.value)dLoad(t.value)}
    else if(fi&&t.classList.contains('fcs')){DDRAFT.fortune[+fi.dataset.fi].c=t.value;syncF();dFRefresh()}
    else if(fi&&t.classList.contains('frc')){DDRAFT.fortune[+fi.dataset.fi].r=t.checked;syncF()}
    else if(t.dataset.d){
      if(t.dataset.d==='evs')dSetEventText(DDRAFT,t.value);else DDRAFT[t.dataset.d]=t.value;
      dQueue();
    }});
  box.addEventListener('input',e=>{const t=e.target,fi=t.closest('[data-fi]');
    if(t.dataset.d){
      if(t.dataset.d==='evs')dSetEventText(DDRAFT,t.value);else DDRAFT[t.dataset.d]=t.value;
      dQueue();
    }
    else if(fi&&t.classList.contains('flb')){DDRAFT.fortune[+fi.dataset.fi].p=t.value;dQueue();const fp=document.getElementById('fpv');if(fp)fp.innerHTML=dFpv()}});
  box.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;DLN_WARN=null;DLN_CUT=null;
    if(t.dataset.pt){const k=t.dataset.pt,c=t.closest('.dpc');if(DOPEN.has(k))DOPEN.delete(k);else DOPEN.add(k);const o=DOPEN.has(k);if(c)c.classList.toggle('open',o);t.setAttribute('aria-expanded',String(o))}
    else if(t.dataset.m){const k=t.dataset.m;DDRAFT['m_'+k]=DDRAFT['m_'+k]===t.dataset.v?'':t.dataset.v;dQueue();t.parentNode.querySelectorAll('.mchip').forEach(b=>b.setAttribute('aria-pressed',DDRAFT['m_'+k]===b.dataset.v))}
    else if(t.dataset.dtab){DTAB=t.dataset.dtab;dDrawEd();const ed=document.getElementById('dEd');if(ed)ed.scrollIntoView({block:'start'})}
    else if(t.id==='dsave'){
      if(!dHas(DDRAFT)){dStatus('先選今天抽到的牌再儲存喔。');return}
      if(!DSTORE){dStatus('日記功能還在準備中，請等幾秒再按一次。');return}
      t.disabled=true;dStatus('儲存中…');const ok=await dFlush();t.disabled=false;if(ok)dStatus('✓ 已儲存 '+new Date().toTimeString().slice(0,5))}
    else if(t.id==='dquick'){const m=document.getElementById('dqmsg');
      if(!dHas(DDRAFT)){if(m)m.textContent='先選今天抽到的牌再儲存喔。';return}
      if(!DSTORE){if(m)m.textContent='日記功能還在準備中，請等幾秒再按一次。';return}
      t.disabled=true;if(m)m.textContent='儲存中…';const ok=await dFlush();t.disabled=false;
      const m2=document.getElementById('dqmsg');if(m2)m2.textContent=ok?'牌記好了 ✨ 晚上有空再回來寫也可以。':(ok===false?'儲存失敗，稍後會自動再試一次。':'正在儲存，稍等一下就好。')}
    else if(t.id==='dbakyes'){const b=dBakGet(DSEL);if(b){DDRAFT=dNorm(b);DDRAFT.date=DSEL;DMORN=true;dDrawEd();dQueue()}}
    else if(t.id==='dbakno'){dBakDel(DSEL);dDrawEd()}
    else if(t.id==='dmopen'){DMORN=true;dDrawEd()}
    else if(t.id==='dmclose'){DMORN=false;dDrawEd()}
    else if(t.id==='drand'){const [x]=dRandIdx(1,new Set(DDRAFT.fortune.map(c=>c.c).filter(Boolean)));DDRAFT.diary=x;syncF()}
    else if(t.id==='frand'){let n=parseInt(document.getElementById('fn').value,10);if(!(n>=1))n=DDRAFT.fortune.length;n=Math.min(n,20);
      while(DDRAFT.fortune.length<n)DDRAFT.fortune.push({p:'第 '+(DDRAFT.fortune.length+1)+' 張',c:'',r:false});
      const ex=new Set(DDRAFT.diary.c?[DDRAFT.diary.c]:[]);dRandIdx(n,ex).forEach((x,i)=>{DDRAFT.fortune[i].c=x.c;DDRAFT.fortune[i].r=x.r});syncF()}
    else if(t.id==='dlrand'&&DDRAFT.lenw){const A=DDRAFT.lenw.cards,emp=A.filter(x=>!x.c),tgt=emp.length?emp:A,ex=new Set(emp.length?A.map(x=>x.c).filter(Boolean):[]);lnRand(tgt.length,ex).forEach((c,i)=>tgt[i].c=c);syncF()} // 有空白格只補空白格，全滿才整組重抽（和各牌位相同）
    else if(t.classList.contains('lncutno'))reDraw();
    else if((t.dataset.dln||(t.classList.contains('lncutok')&&t.closest('.dlw')))&&DDRAFT.lenw){const n=+(t.dataset.dln||t.dataset.n),a=dLnResize(DDRAFT.lenw.cards,n,'w',!t.dataset.dln,()=>({c:''}));
      if(a){DDRAFT.lenw.cards=a;dLnPrefSet('fz-tarot-lna-dn',n);syncF()}else reDraw()}
    else if((t.dataset.dlp||t.classList.contains('lncutok'))&&DDRAFT.lena){const n=+(t.dataset.dlp||t.dataset.n),g=+t.closest('[data-dlg]').dataset.dlg,L=DDRAFT.lena.cards,ix=lnGroups(L).get(g)||[];
      if(ix.length){const to=L[ix[0]].to,a=dLnResize(ix.map(j=>L[j]),n,'g'+g,!t.dataset.dlp,()=>({c:'',to,g}));
        if(a){const rest=L.filter(x=>x.g!==g);rest.splice(ix[0],0,...a);DDRAFT.lena.cards=rest;dLnPrefSet('fz-tarot-lnp-dn',n);syncF()}else reDraw()}}
    else if((t.id==='dlrandg'||t.id==='dlrmg')&&DDRAFT.lena){const L=DDRAFT.lena.cards,g=+t.closest('[data-dlg]').dataset.dlg,ix=lnGroups(L).get(g)||[];
      if(t.id==='dlrandg'){const emp=ix.filter(j=>!L[j].c);const tgt=emp.length?emp:ix,tg=new Set(tgt),s=dLnSet(L[ix[0]].to),u=new Set();L.forEach((x,i)=>{if(x.c&&!tg.has(i)&&dLnSet(x.to)===s)u.add(x.c)});lnRand(tgt.length,u).forEach((c,k)=>L[tgt[k]].c=c)}
      else{DDRAFT.lena.cards=L.filter(x=>x.g!==g);if(!DDRAFT.lena.cards.length)delete DDRAFT.lena}syncF()}
    else if(t.id==='dladdk'){const k=t.dataset.k;if(!DDRAFT.lena)DDRAFT.lena={cards:[]};const L=DDRAFT.lena.cards;lnGroups(L);if(!L.some(x=>x.to===k)){const g=Math.max(-1,...L.map(x=>x.g))+1;L.push(...dLnNew(k,g))}syncF()}
    else if(t.id==='dladdg'&&DDRAFT.lena){const L=DDRAFT.lena.cards;lnGroups(L);const f=DLTO.find(([v])=>!L.some(x=>x.to===v));if(f){const g=Math.max(-1,...L.map(x=>x.g))+1;L.push(...dLnNew(f[0],g))}syncF()}
    else if(t.id==='fadd'){DDRAFT.fortune.push({p:'第 '+(DDRAFT.fortune.length+1)+' 張',c:'',r:false});syncF()}
    else if(t.id==='frm'){if(DDRAFT.fortune.length>DFP.length)DDRAFT.fortune.pop();syncF()}
    else if(t.classList.contains('lncp')){const p=t.parentNode.querySelector('.lnaskt'),txt=p?p.textContent:'';let ok=false;
      try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt);ok=true}}catch(err){}
      if(ok)t.textContent='✓ 已複製';else if(p){const r=document.createRange();r.selectNodeContents(p);const sl=getSelection();sl.removeAllRanges();sl.addRange(r);t.textContent='已選取，請按複製'}}
    else if(t.id==='dmd'){const txt=dMd(),mb=document.getElementById('dmdbox');let ok=false;
      try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt);ok=true}}catch(err){}
      document.getElementById('dmsg').textContent=ok?'已複製！貼給 GPT 討論，最後把【今日統整】貼回上面的「GPT 的統整」。':'沒辦法自動複製，請把下面的文字全選後複製，貼給 GPT。';
      if(!ok){mb.innerHTML=`<textarea class="dmdta" rows="12" readonly>${rEsc(txt)}</textarea>`;const ta=mb.querySelector('textarea');ta.focus();ta.select()}}
    else if(t.id==='ddel'){if(t.dataset.armed!=='1'){t.dataset.armed='1';t.textContent='確定刪除？再按一次';return}
      clearTimeout(DTIMER);DTIMER=null;DDIRTY=false;t.disabled=true;try{await DSTORE.del(DDRAFT.date);delete DMAP[DDRAFT.date];dBuildSense();DDRAFT=dFresh(DSEL);DMORN=null;dDrawEd();dDrawRest()}catch(err){t.disabled=false;t.textContent='刪除失敗，再試一次'}}
    else if(t.dataset.day){dLoad(t.dataset.day);if(!document.documentElement.classList.contains('wide')){const ed=document.getElementById('dEd');if(ed)ed.scrollIntoView({block:'start',behavior:'smooth'})}}
    else if(t.dataset.mon){const [y,m]=DMONTH.split('-').map(Number),d=new Date(y,m-1+(+t.dataset.mon),1);DMONTH=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');dDrawRest()}
  });
  dLoad(rToday());
})();
function dApply(list){
  DMAP={};list.forEach(e=>{if(e&&e.date)DMAP[e.date]=dNorm(e)});
  dBuildSense();
  if(!DDIRTY){const e=DMAP[DSEL],act=document.activeElement,ed=document.getElementById('dEd');
    const typing=act&&ed&&ed.contains(act)&&/^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName);
    const same=e&&DDRAFT&&e.updated&&e.updated===DDRAFT.updated;
    if(!typing&&!same){DDRAFT=e?dNorm(e):dFresh(DSEL);dDrawEd()}}
  dDrawRest();
  try{if(TAB==='cards')render()}catch(e){}
}
function dNote(t){const n=document.getElementById('dNote');if(n)n.textContent=t}
(function(){
  let L0={};try{L0=JSON.parse(localStorage.getItem('fz-tarot-diary')||'{}')}catch(e){}
  const persist=()=>{try{localStorage.setItem('fz-tarot-diary',JSON.stringify(DMAP))}catch(e){throw {message:'這個瀏覽器無法儲存'}}};
  DSTORE={save:async r=>{DMAP[r.date]=r;persist()},del:async date=>{delete DMAP[date];persist()}};
  dNote('日記目前只存在這台裝置的瀏覽器裡：換手機或電腦就看不到，清除瀏覽資料也會不見。');
  dApply(Object.values(L0));
})();

