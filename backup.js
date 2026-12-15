/* 塔羅牌義手冊（好友版）：手動備份與還原
   資料只存在這個瀏覽器的 localStorage。匯入只「新增」沒有的資料，不覆蓋現有紀錄；
   匯入前會先自動留一份快照，可以一鍵還原到匯入前。 */
(function(){
  const APP='zhixin-tarot-handbook-friend', VER=1;
  const K={recs:'fz-tarot-recs',diary:'fz-tarot-diary',notes:'fz-tarot-notes',learn:'fz-tarot-learn'};
  const UNDO='fz-tarot-undo';
  const MAXB=20*1024*1024;
  const $=id=>document.getElementById(id);
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  const get=(k,def)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?def:v}catch(e){return def}};
  const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const pad=n=>String(n).padStart(2,'0');
  const stamp=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
  let PENDING=null;

  function current(){
    const recs=get(K.recs,[]),diary=get(K.diary,{}),notes=get(K.notes,[]),learn=get(K.learn,null);
    return {recs:Array.isArray(recs)?recs:[],diary:isObj(diary)?diary:{},notes:Array.isArray(notes)?notes:[],learn:isObj(learn)?learn:null};
  }
  function msg(t,warn){const m=$('bkMsg');m.textContent=t||'';m.className=warn?'warn':'muted'}
  function counts(){const c=current();$('bkCount').textContent=`目前這個瀏覽器裡：占卜紀錄 ${c.recs.length} 筆、日記 ${Object.keys(c.diary).length} 天、我的收集 ${c.notes.length} 則、闖關 ${c.learn?(c.learn.xp||0):0} XP。`}
  function drawUndo(){
    const u=get(UNDO,null),el=$('bkUndo');
    el.innerHTML=u&&u.time?`<hr><p>上次匯入前的資料已自動保留（${esc(stamp(u.time))}）。</p><div class="bkrow"><button type="button" id="bkUndoBtn">↩️ 還原到那次匯入前</button></div>`:'';
  }
  function open(){PENDING=null;$('bkPreview').innerHTML='';msg('');counts();drawUndo();$('bkPanel').hidden=false;$('bkExport').focus()}
  function close(){$('bkPanel').hidden=true;PENDING=null}

  function doExport(){
    const c=current();
    const data={app:APP,version:VER,exportedAt:new Date().toISOString(),data:{readings:c.recs,diary:c.diary,notes:c.notes,learn:c.learn}};
    const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
    const d=new Date(),name=`塔羅手冊好友版備份-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
    msg('已匯出：'+name+'（還沒按「儲存」的日記草稿不會包含在內）');
  }

  function validate(o){
    if(!isObj(o)||o.app!==APP||!isObj(o.data))throw new Error('這不是「塔羅牌義手冊（好友版）」的備份檔。');
    if(typeof o.version!=='number'||o.version>VER)throw new Error('這個備份檔的版本比較新，請先更新手冊再匯入。');
    const d=o.data;
    const recs=Array.isArray(d.readings)?d.readings.filter(r=>isObj(r)&&typeof r.id==='string'&&r.id):[];
    const diary={};if(isObj(d.diary))Object.keys(d.diary).forEach(k=>{const e=d.diary[k];if(isObj(e)&&/^\d{4}-\d{2}-\d{2}$/.test(k))diary[k]=e});
    const notes=Array.isArray(d.notes)?d.notes.filter(n=>isObj(n)&&typeof n.id==='string'&&n.id&&typeof n.text==='string'):[];
    const learn=isObj(d.learn)?d.learn:null;
    return {recs,diary,notes,learn,exportedAt:o.exportedAt};
  }
  function plan(inc){
    const c=current();
    const rIds=new Set(c.recs.map(r=>r.id));
    const nIds=new Set(c.notes.map(n=>n.id)),nSig=new Set(c.notes.map(n=>[n.kind,n.card,n.text].join('\u0001')));
    const recsNew=inc.recs.filter(r=>!rIds.has(r.id));
    const diaryNew=Object.keys(inc.diary).filter(k=>!(k in c.diary));
    const notesNew=inc.notes.filter(n=>!nIds.has(n.id)&&!nSig.has([n.kind,n.card,n.text].join('\u0001')));
    const curXp=c.learn?(c.learn.xp||0):0,incXp=inc.learn?(inc.learn.xp||0):0;
    return {c,inc,recsNew,diaryNew,notesNew,curXp,incXp,
      dup:{recs:inc.recs.length-recsNew.length,diary:Object.keys(inc.diary).length-diaryNew.length,notes:inc.notes.length-notesNew.length}};
  }
  function drawPreview(P){
    const learnRow=P.inc.learn?`<tr><td>闖關進度</td><td colspan="2">${P.curXp?`目前 ${P.curXp} XP；備份 ${P.incXp} XP`:`備份 ${P.incXp} XP（目前沒有進度，會直接帶入）`}</td></tr>`:'';
    const nothing=!P.recsNew.length&&!P.diaryNew.length&&!P.notesNew.length&&!(P.inc.learn&&(!P.curXp||P.incXp));
    $('bkPreview').innerHTML=`<hr><p><b>匯入預覽</b>${P.inc.exportedAt?`（備份時間 ${esc(stamp(P.inc.exportedAt))}）`:''}</p>
    <table><tr><th></th><th>會新增</th><th>已存在、略過</th></tr>
    <tr><td>占卜紀錄</td><td>${P.recsNew.length} 筆</td><td>${P.dup.recs} 筆</td></tr>
    <tr><td>日記</td><td>${P.diaryNew.length} 天</td><td>${P.dup.diary} 天</td></tr>
    <tr><td>我的收集</td><td>${P.notesNew.length} 則</td><td>${P.dup.notes} 則</td></tr>${learnRow}</table>
    ${P.inc.learn&&P.curXp?`<p><label><input type="checkbox" id="bkLearn"> 用備份的闖關進度取代目前的進度</label></p>`:''}
    <p class="muted">匯入只會加入這個瀏覽器裡還沒有的資料，不會改寫或刪除現有紀錄；同一天已經有日記的，保留現有的那篇。匯入前會自動保留一份目前的資料，之後可以還原。</p>
    <div class="bkrow"><button type="button" class="pri" id="bkDo" ${nothing&&!(P.inc.learn&&P.curXp)?'disabled':''}>確認匯入</button><button type="button" id="bkCancel">取消</button></div>`;
  }
  function pick(file){
    if(!file)return;
    if(file.size>MAXB){msg('檔案太大，不像是這本手冊的備份檔。',true);return}
    const fr=new FileReader();
    fr.onload=()=>{try{const inc=validate(JSON.parse(String(fr.result)));PENDING=plan(inc);drawPreview(PENDING);msg('請確認預覽內容，再按「確認匯入」。')}
      catch(e){PENDING=null;$('bkPreview').innerHTML='';msg(e&&e.message&&!/JSON/.test(e.message)?e.message:'讀不懂這個檔案，請確認是 .json 備份檔。',true)}};
    fr.onerror=()=>msg('讀取檔案失敗，請再試一次。',true);
    fr.readAsText(file);
  }
  function doImport(){
    if(!PENDING)return;const P=PENDING;
    const takeLearn=P.inc.learn&&(!P.curXp||($('bkLearn')&&$('bkLearn').checked));
    const snap={time:Date.now(),keys:{}};Object.values(K).forEach(k=>{snap.keys[k]=localStorage.getItem(k)});
    const recs=P.c.recs.concat(P.recsNew);
    const diary=Object.assign({},P.c.diary);P.diaryNew.forEach(k=>{diary[k]=P.inc.diary[k]});
    const notes=P.c.notes.concat(P.notesNew).sort((a,b)=>(a.ts||0)-(b.ts||0));
    try{
      localStorage.setItem(UNDO,JSON.stringify(snap));
      localStorage.setItem(K.recs,JSON.stringify(recs));
      localStorage.setItem(K.diary,JSON.stringify(diary));
      localStorage.setItem(K.notes,JSON.stringify(notes));
      if(takeLearn)localStorage.setItem(K.learn,JSON.stringify(P.inc.learn));
    }catch(e){
      restoreKeys(snap.keys);
      msg('儲存空間不夠，這次沒有匯入任何資料。',true);return;
    }
    msg('匯入完成，重新載入頁面…');setTimeout(()=>location.reload(),400);
  }
  function restoreKeys(keys){Object.keys(keys).forEach(k=>{try{keys[k]==null?localStorage.removeItem(k):localStorage.setItem(k,keys[k])}catch(e){}})}
  function doUndo(){
    const u=get(UNDO,null);if(!u||!u.keys)return;
    if(!confirm('要把占卜紀錄、日記、我的收集和闖關進度，還原到 '+stamp(u.time)+' 匯入前的樣子嗎？那次匯入之後新增或修改的內容也會一起回到當時。'))return;
    restoreKeys(u.keys);localStorage.removeItem(UNDO);
    msg('已還原，重新載入頁面…');setTimeout(()=>location.reload(),400);
  }

  $('bkBtn').onclick=open;
  $('bkClose').onclick=close;
  $('bkPanel').addEventListener('click',e=>{
    if(e.target.id==='bkPanel')return close();
    const id=e.target.id;
    if(id==='bkExport')doExport();
    else if(id==='bkPick'){$('bkFile').value='';$('bkFile').click()}
    else if(id==='bkDo')doImport();
    else if(id==='bkCancel'){PENDING=null;$('bkPreview').innerHTML='';msg('')}
    else if(id==='bkUndoBtn')doUndo();
  });
  $('bkFile').addEventListener('change',e=>pick(e.target.files&&e.target.files[0]));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('bkPanel').hidden)close()});
  ['input','change','keydown','keyup'].forEach(t=>$('bkPanel').addEventListener(t,e=>{if(e.key!=='Escape')e.stopPropagation()}));
})();
