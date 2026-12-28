
/* ================= 主观题渲染 ================= */
function selectedOptQ(){
  var qs=STATE.paper?STATE.paper.questions:[];
  var want = (STATE.optChoice==='admin'||STATE.optChoice==='business') ? STATE.optChoice : null;
  if(!want) return null;
  for(var i=0;i<qs.length;i++){ if(optSide(qs[i])===want) return qs[i]; }
  return null;
}
function visibleSubjQs(){
  var qs=STATE.paper?STATE.paper.questions:[];
  var opt=selectedOptQ();
  var base=qs.filter(function(q){ return !isOptQ(q); }).slice(0,4);
  return base.concat(opt?[opt]:[]);
}
function syncOptTabs(){
  var box=$id('subj-opt-tabs'), qs=STATE.paper?STATE.paper.questions:[];
  if(!box) return;
  var isOpt=(paperHasOpt(qs) && STATE.currentIdx===4);
  box.style.display=isOpt?'flex':'none';
  if(!isOpt) return;
  $id('subj-opt-admin').className='btn'+(STATE.optChoice==='admin'?' primary':'');
  $id('subj-opt-business').className='btn'+(STATE.optChoice==='business'?' primary':'');
  $id('subj-opt-hint').textContent=STATE.optChoice ? ('已选：'+(STATE.optChoice==='admin'?'行政法':'商法')+'（另一题不计分）') : '请点击选择其中一题作答，另一题不计分';
}
$id('subj-opt-admin').addEventListener('click',function(){ saveCurrentSubj(); STATE.optChoice='admin'; STATE.currentIdx=4; renderSubjectiveCurrent(); if(typeof saveDraft==='function') saveDraft(); });
$id('subj-opt-business').addEventListener('click',function(){ saveCurrentSubj(); STATE.optChoice='business'; STATE.currentIdx=4; renderSubjectiveCurrent(); if(typeof saveDraft==='function') saveDraft(); });
function renderSubjectiveList(){
  var qlist=$id('subj-qlist'); qlist.innerHTML='';
  var vis=visibleSubjQs();
  vis.forEach(function(q,i){
    var btn=document.createElement('button');
    btn.type='button'; btn.className='qnum';
    var ans=!!(STATE.subjAnswers[q.id]||'').length;
    btn.innerHTML=String(i+1)+(ans?'':'<sup style="font-size:11px;margin-left:1px">*</sup>');
    btn.title='第'+(i+1)+'题'+(ans?'（已作答）':'（未作答）');
    btn.onclick=function(){ saveCurrentSubj(); STATE.currentIdx=i; renderSubjectiveCurrent(); };
    qlist.appendChild(btn);
  });
}
function renderSubjectiveCurrent(){
  syncOptTabs();
  var vis=visibleSubjQs(), q=vis[STATE.currentIdx]; if(!q) return;
  $id('subj-qtype').textContent=q.typeName||'案例分析题';
  var kd=$id('subj-kind'); if(kd){ kd.textContent=qKindLabel(q); kd.className='q-nonreal'+(q.kind==='真题回忆版'?' q-real':''); }
  $id('subj-stem').textContent=q.stem;
  $id('subj-textarea').value=STATE.subjAnswers[q.id]||'';
  $id('subj-charcount').textContent='已输入 '+(STATE.subjAnswers[q.id]||'').replace(/\s/g,'').length+' 字';
  $id('subj-progress').textContent='已答 '+Object.keys(STATE.subjAnswers).filter(function(k){return (STATE.subjAnswers[k]||'').length>0;}).length+' / '+vis.length;
  qsa('#subj-qlist .qnum').forEach(function(c,i){ c.classList.toggle('active', i===STATE.currentIdx); var qq=vis[i]; c.innerHTML=String(i+1)+((STATE.subjAnswers[qq.id]||'').length?'':'<sup style="font-size:11px;margin-left:1px">*</sup>'); });
  initLawSearch();
}
function saveCurrentSubj(){
  var vis=visibleSubjQs(), q=vis[STATE.currentIdx]; if(!q) return;
  var v=$id('subj-textarea').value;
  if(v.length>0) STATE.subjAnswers[q.id]=v; else delete STATE.subjAnswers[q.id];
  $id('subj-charcount').textContent='已输入 '+v.replace(/\s/g,'').length+' 字';
  renderSubjectiveList();
}
$id('subj-textarea').addEventListener('input', function(){
  var vis=visibleSubjQs(), q=vis[STATE.currentIdx]; if(!q) return;
  var v=this.value;
  if(v.length>0) STATE.subjAnswers[q.id]=v; else delete STATE.subjAnswers[q.id];
  $id('subj-charcount').textContent='已输入 '+v.length+' 字';
  if(typeof saveDraft==='function') saveDraft();
  $id('subj-progress').textContent='已答 '+Object.keys(STATE.subjAnswers).filter(function(k){return (STATE.subjAnswers[k]||'').length>0;}).length+' / '+STATE.paper.questions.length;
  qsa('#subj-qlist .qnum').forEach(function(c,i){ var qq=STATE.paper.questions[i]; c.classList.toggle('answered', !!STATE.subjAnswers[qq.id]); c.classList.toggle('unans', !STATE.subjAnswers[qq.id]); });
});
$id('subj-prev').addEventListener('click',function(){ saveCurrentSubj(); if(STATE.currentIdx>0){ STATE.currentIdx--; renderSubjectiveCurrent(); if(typeof saveDraft==='function') saveDraft(); } });
$id('subj-next').addEventListener('click',function(){ saveCurrentSubj(); if(STATE.currentIdx<visibleSubjQs().length-1){ STATE.currentIdx++; renderSubjectiveCurrent(); if(typeof saveDraft==='function') saveDraft(); } });
$id('subj-collapse').addEventListener('click',function(){
  var h=$id('subj-header'); h.classList.toggle('collapsed');
  $id('subj-collapse').textContent = h.classList.contains('collapsed')?'展开标题栏':'收起标题栏';
});
$id('subj-submit').addEventListener('click',function(){ handleSubmit(); });

/* ================= 法条左栏：常开可收起，不遮挡作答区 ================= */
$id('law-toggle').addEventListener('click',function(){
  var col=$id('subj-leftcol'); col.classList.toggle('narrow');
  var narrow=col.classList.contains('narrow');
  this.textContent=narrow?'展开':'收起';
  safeStoreSet('fakao_law_narrow', narrow?'0':'1');
});
$id('subj-qnav-toggle').addEventListener('click',function(){
  var nav=$id('subj-qnav'); nav.classList.toggle('collapsed');
  this.textContent = nav.classList.contains('collapsed')?'题号':'收起题号';
  safeStoreSet('fakao_subj_qnav', nav.classList.contains('collapsed')?'0':'1');
});
function applySubjPanels(){
  var col=$id('subj-leftcol'), nav=$id('subj-qnav');
  var lawOpen='1', navOpen='1';
  lawOpen=safeStoreGet('fakao_law_narrow','1'); navOpen=safeStoreGet('fakao_subj_qnav','1');
  col.classList.toggle('narrow', lawOpen==='0');
  $id('law-toggle').textContent = lawOpen==='0'?'展开':'收起';
  nav.classList.toggle('collapsed', navOpen==='0');
  $id('subj-qnav-toggle').textContent = navOpen==='0'?'展开题号':'收起题号';
}
/* ================= 电子法条查询 ================= */
var LAWS_FULL=null;
function lawTotalArticles(){ var n=0; (LAWS_FULL||[]).forEach(function(l){ n+=(l.articles||[]).length; }); return n; }
function initLawFull(){
  if(window.EXAM_LAW_FULL && window.EXAM_LAW_FULL.length){ LAWS_FULL=window.EXAM_LAW_FULL; lawsReady(); return; }
  if(window.fakaoDesktop && window.fakaoDesktop.loadLaws){
    try{ window.fakaoDesktop.loadLaws().then(function(d){ if(Array.isArray(d) && d.length){ LAWS_FULL=d; lawsReady(); } else { lawsFailed(); } }).catch(function(){ lawsFailed(); }); return; }catch(e){}
  }
  lawsFailed();
}
function lawsFailed(){ LAWS_FULL=[]; var el=$id('law-hint'); if(el) el.textContent='电子法条全文未加载：请确认程序目录下 laws 文件夹完整（网页版请使用内嵌法条的 app\\index.html）。'; var r=$id('law-results'); if(r) r.innerHTML='<div class="small">法条全文未加载</div>'; }
function lawsReady(){ buildLawFilter(); if(typeof renderLawSummary==='function') renderLawSummary(); initLawSearch(); }
function buildLawFilter(){
  var sel=$id('law-filter'); sel.innerHTML='<option value="">全部法律（'+((LAWS_FULL||[]).length)+' 部）</option>';
  (LAWS_FULL||[]).forEach(function(l){ var o=document.createElement('option'); o.value=l.name; o.textContent=l.name+'（'+(l.articles||[]).length+' 条）'; sel.appendChild(o); });
}
function highlightKw(text, kw){
  var s=escHtml(text);
  if(!kw) return s;
  var k=escHtml(kw).replace(/[.*+?^$()|[\]{}]/g, "$&");
  try{ return s.replace(new RegExp("("+k+")","gi"),"<mark>$1</mark>"); }catch(e){ return s; }
}
var LAW_PAGE=0, LAW_PAGE_SIZE=60;
function lawItemHtml(it, id, kwRaw){
  var src='<div class="small" style="color:#777;font-size:10px;margin-top:2px">来源：'+escHtml(it.law.src||'')+'　·　'+escHtml(lawGroupOf(it.law.code))+'</div>';
  var hits=kwRaw ? (String(it.art.text||'').toLowerCase().split(kwRaw.toLowerCase()).length-1) : 0;
  var badge=kwRaw ? '<span class="small" style="margin-left:6px;color:#a01010">正文命中 '+hits+' 处</span>' : '';
  return '<div class="law-item" data-id="'+id+'"><div class="law-cite">'+escHtml(it.law.name)+' '+highlightKw(it.art.label,kwRaw)+badge+'</div><div class="law-content hide" id="'+id+'">'+highlightKw(it.art.text,kwRaw)+'</div>'+src+'</div>';
}
function bindLawItems(){
  qsa('#law-results .law-item').forEach(function(el){
    el.onclick=function(){ var c=$id(el.getAttribute('data-id')); if(!c) return; if(c.classList.contains('hide')){ c.classList.remove('hide'); el.style.background='#eef3fa'; } else { c.classList.add('hide'); el.style.background=''; } };
  });
}
function initLawSearch(){
  LAW_PAGE=0; renderLawResults();
}
function renderLawResults(){
  var results=$id('law-results'); if(!results) return; results.innerHTML='';
  if(!LAWS_FULL || !LAWS_FULL.length){ results.innerHTML='<div class="small">法条全文加载中或未加载…</div>'; return; }
  var filter=$id('law-filter').value, kwRaw=$id('law-keyword').value.trim(), kw=kwRaw.toLowerCase();
  var laws=LAWS_FULL.filter(function(l){ return !filter || l.name===filter; });
  if(!filter && !kw){ results.innerHTML='<div class="small">共 '+LAWS_FULL.length+' 部法律、'+lawTotalArticles()+' 条。请选择法律或输入关键词检索。</div>'; return; }
  var groups=[], totalHit=0;
  /* 匹配口径：大小写不敏感的子串全词匹配（不做分词、不做正则）；仅在「法名+条号+条文正文」内查找，命中词用 <mark> 高亮 */
  laws.forEach(function(l){
    var matched=[];
    (l.articles||[]).forEach(function(a){ if(!kw || ((l.name+' '+a.label+' '+a.text)||'').toLowerCase().indexOf(kw)>=0) matched.push({law:l,art:a}); });
    if(matched.length || filter){ groups.push({law:l,items:matched}); totalHit+=matched.length; }
  });
  var head='';
  if(filter) head='<div class="small" style="margin-bottom:4px">在《'+escHtml(filter)+'》内'+(kw?'检索「'+escHtml(kwRaw)+'」':'列出全部条文')+'，共 '+totalHit+' 条</div>';
  else head='<div class="small" style="margin-bottom:4px">跨库检索「'+escHtml(kwRaw)+'」（子串全词匹配，命中高亮）：共 '+totalHit+' 条，涉及 '+groups.filter(function(g){return g.items.length;}).length+' 部法律</div>';
  if(!totalHit){ results.innerHTML=head+'<div class="small">未找到匹配法条</div>'; return; }
  var flat=[];
  groups.forEach(function(g){ if(!g.items.length) return; if(!filter) flat.push({header:'<div class="law-group" style="font-weight:bold;font-size:12px;background:#eef3fa;padding:3px 6px;margin:6px 0 3px;border:1px solid #cdd9ea">'+escHtml(g.law.name)+'（命中 '+g.items.length+' 条）</div>'}); g.items.forEach(function(it){ flat.push({item:it}); }); });
  var maxPage=Math.max(1, Math.ceil(flat.length/LAW_PAGE_SIZE));
  if(LAW_PAGE>=maxPage) LAW_PAGE=maxPage-1;
  var slice=flat.slice(LAW_PAGE*LAW_PAGE_SIZE, (LAW_PAGE+1)*LAW_PAGE_SIZE);
  var html=head, idx=0;
  slice.forEach(function(e){ if(e.header) html+=e.header; else html+=lawItemHtml(e.item, 'lawc-'+(LAW_PAGE*LAW_PAGE_SIZE+idx++), kwRaw); });
  if(maxPage>1){ html+='<div style="display:flex;gap:6px;align-items:center;justify-content:center;margin:8px 0;font-size:12px"><button class="btn" id="law-prev-page" '+(LAW_PAGE===0?'disabled':'')+'>上一页</button><span>第 '+(LAW_PAGE+1)+' / '+maxPage+' 页</span><button class="btn" id="law-next-page" '+(LAW_PAGE>=maxPage-1?'disabled':'')+'>下一页</button></div>'; }
  results.innerHTML=html;
  var p=$id('law-prev-page'); if(p) p.onclick=function(){ LAW_PAGE=Math.max(0,LAW_PAGE-1); renderLawResults(); };
  var n=$id('law-next-page'); if(n) n.onclick=function(){ LAW_PAGE=Math.min(maxPage-1,LAW_PAGE+1); renderLawResults(); };
  bindLawItems();
}
$id('law-search-btn').addEventListener('click',initLawSearch);
$id('law-keyword').addEventListener('input',initLawSearch);
$id('law-filter').addEventListener('change',initLawSearch);

/* ================= 计时器 ================= */
function startObjTimer(){ startTimer('obj'); }
function startSubjTimer(){ startTimer('subj'); }
function startTimer(which){
  stopTimer();
  var timerId=$id(which==='obj'?'obj-timer':'subj-timer');
  var tick=function(){
    var left=Math.floor(((Number(STATE.endAt)||0)-Date.now())/1000); if(left<0) left=0;
    timerId.textContent=fmtSec(left);
    if(typeof saveDraft==='function') saveDraft();
    try{ var t=document.getElementById(which==='obj'?'obj-timer':'subj-timer'); if(t) t.classList.toggle('timer-warn', left<=900); }catch(e){}
    if(left<=3600 && !STATE.leaveTipShown){
      STATE.leaveTipShown=true;
      toast('监考员提示：考试结束前 60 分钟内，经监考人员确认后可提交答题数据及草稿纸离场；离场后不得在考场附近逗留、喧哗。');
    }
    if(left<=900 && !STATE.warn15Shown){
      STATE.warn15Shown=true;
      toast('时间提醒：本场考试剩余时间不足 15 分钟，请抓紧作答并核对是否漏答、标记题。');
    }
    if(left<=300 && !STATE.warn5Shown){
      STATE.warn5Shown=true;
      toast('时间提醒：本场考试剩余时间不足 5 分钟，请立即检查作答情况，时间到系统将自动提交。', 'warn');
      try{ document.querySelector('#timer-popup .box').classList.add('warn5'); }catch(e){}
      showTenMinPopup(function(){ startTimer(which); }, '本场考试剩余时间不足 5 分钟，时间到系统将自动提交。');
      return;
    }
    if(left<=600 && !STATE.tenMinShown){
      STATE.tenMinShown=true; stopTimer(); showTenMinPopup(function(){ startTimer(which); }); return;
    }
    if(left===0){ stopTimer(); autoSubmit(); return; }
  };
  tick();
  STATE.timerId=setInterval(tick,1000);
}
var popupAutoHide=null;
function showTenMinPopup(onClose, customText){
  var pop=$id('timer-popup');
  $id('timer-popup-text').textContent=customText||'本场考试剩余时间不足 10 分钟。';
  try{ document.querySelector('#timer-popup .box').classList.remove('warn5'); }catch(e){}
  var left=10;
  $id('timer-popup-sub').textContent='点击「返回作答」按钮，窗口立即消失；如不点击，将在 10 秒后自动消失。(10 秒后自动消失)';
  clearInterval(popupAutoHide);
  var finished=false;
  var finish=function(){ if(finished) return; finished=true; clearInterval(popupAutoHide); popupAutoHide=null; closeTenMinPopup(); if(typeof onClose==='function') onClose(); };
  popupAutoHide=setInterval(function(){
    left--;
    if(left<=0){ finish(); return; }
    $id('timer-popup-sub').textContent='点击「返回作答」按钮，窗口立即消失；如不点击，将在 '+left+' 秒后自动消失。';
  },1000);
  $id('timer-popup-close').onclick=function(){ finish(); };
  pop.classList.add('open');
}
function closeTenMinPopup(){ clearInterval(popupAutoHide); popupAutoHide=null; $id('timer-popup').classList.remove('open'); }
function autoSubmit(){
  if(STATE.autoSubmitted) return;
  STATE.autoSubmitted=true;
  toast('考试时间已到，系统正在自动提交本考试科目答题结果。', 'warn', 4000);
  finalizeSubmit();
}

/* ================= 交卷流程（连续两次确认） ================= */
/* 官方规则提示：《操作指南》未限制开考后多久可交卷；《应试规则》规定考试结束前 60 分钟内方可交卷离场。
   本模拟器不设时间锁（练习可提前交卷），仅在距结束超过 60 分钟时给出提示。 */
function submitRuleNote(){
  try{
    var left=Math.floor(((Number(STATE.endAt)||0)-Date.now())/1000);
    if(left>3600){
      return '<br><span class="small">提示：按《国家统一法律职业资格考试应试规则》，考试结束前 60 分钟内方可交卷离开考场；正式考试中请服从监考员安排。本模拟器练习时可提前交卷，不设开考 30 分钟内禁止交卷的限制。</span>';
    }
  }catch(e){}
  return '';
}
function skipOptionalQuestion(){ STATE.skipOpt=true; STATE.optChoice=null; try{ saveCurrentSubj(); }catch(e){} if(typeof saveDraft==='function') saveDraft(); toast('已放弃第 5 题选做题，该题不计分（复盘不评此题）。', null, 3000); }
function handleSubmit(){
  if(STATE.autoSubmitted) return;
  if(STATE.modeType==='exam' && STATE.paper && STATE.paper.officialCount && (STATE.endAt-Date.now())>60*60*1000 && STATE.submitStep<2){
    modal('交卷规则提示','按《国家统一法律职业资格考试应试规则》，考试结束前 60 分钟内方可交卷离开考场。当前距本场结束超过 60 分钟，正式考试不能提前交卷。如需练习提前结束，请到候考页切换「练习复盘」模式。',
      '<button class="btn primary" onclick="closeModal()">继续作答</button>');
    return;
  }
  if(STATE.modeType==='exam' && !STATE.drill && STATE.mode==='subjective' && STATE.paper && paperHasOpt(STATE.paper.questions) && !STATE.optChoice && !STATE.skipOpt){
    modal('交卷提示','第 5 题为选做题，请选择一题作答（行政法 / 商法二选一，另一题不计分）。未完成选择前不能交卷；若确不作答，可点「放弃选做题」。','<button class="btn primary" onclick="closeModal()">返回选择</button> <button class="btn" onclick="closeModal();skipOptionalQuestion();">放弃选做题</button>');
    return;
  }
  var vis=(STATE.mode==='subjective' && typeof visibleSubjQs==='function') ? visibleSubjQs() : STATE.paper.questions;
  var total=vis.length, answered, unans;
  if(STATE.mode==='objective'){ answered=answeredCount(); }
  else { answered=Object.keys(STATE.subjAnswers).filter(function(k){return (STATE.subjAnswers[k]||'').length>0;}).length; }
  unans=total-answered;
  if(STATE.submitStep>=2){ finalizeSubmit(); return; }
  if(answered===0){
    modal('交卷提示','本考试科目尚未作答，要求考生返回继续作答。','<button class="btn primary" onclick="closeModal()">返回作答</button>');
    return;
  }
  if(unans>0){
    modal('交卷提示','本考试科目尚有 <b>'+unans+'</b> 道试题未作答，是否交卷？<br>考生可返回作答或确认交卷。'+submitRuleNote(),
      '<button class="btn" onclick="closeModal()">返回作答</button> <button class="btn primary" onclick="closeModal(); confirmSubmit();">确认交卷</button>');
    return;
  }
  modal('交卷提示','本考试科目所有试题均已作答，是否确认交卷？'+submitRuleNote(),
    '<button class="btn" onclick="closeModal()">返回作答</button> <button class="btn primary" onclick="closeModal(); confirmSubmit();">确认交卷</button>');
}
function forceEarlySubmit(){ STATE.allowEarlySubmit=true; confirmSubmit(); }
function confirmSubmit(){
  STATE.submitStep++;
  if(STATE.submitStep>=2){ finalizeSubmit(); return; }
  modal('交卷确认（第 '+(STATE.submitStep+1)+' 次）','这是您第 <b>'+(STATE.submitStep+1)+'</b> 次确认交卷。考生如连续两次确认交卷，将不能再返回本考试科目继续作答。<br>请在交卷前仔细检查答题完成情况，确认无误后点击「确定交卷」。',
    '<button class="btn" onclick="closeModal()">返回作答</button> <button class="btn primary" onclick="closeModal(); confirmSubmit();">确定交卷</button>');
}
function finalizeSubmit(){
  stopTimer(); closeTenMinPopup(); closeModal();
  STATE.autoSubmitted=true;
  if(typeof clearDraft==='function') clearDraft();
  if(typeof reportExamState==='function') reportExamState(false);
  if(STATE.mode==='subjective') saveCurrentSubj();
  showPage('page-review');
  if(STATE.mode==='objective') renderObjectiveReview(); else renderSubjectiveReview();
  toast('交卷成功，已提交本考试科目答题结果。考生在交卷后，应立即离开考场，不得在考场附近逗留、谈论和喧哗。', null, 4000);
  if(!STATE.drill && typeof showNextPaperDialog==='function') showNextPaperDialog();
}

function makeRecord(score,total,answered,count,extra){
  var elapsed=Math.max(0, Math.round((Date.now()-STATE.startAt)/1000));
  var rate=total?Math.round(score/total*100):0;
  var rec={time:new Date().toLocaleString('zh-CN'), paper:STATE.paper.name, paperKey:STATE.paper.key,
    mode:STATE.mode, score:score, total:total, rate:rate, answered:answered, count:count,
    unanswered:Math.max(0,count-answered), elapsed:elapsed, minutes:STATE.paper.minutes,
    officialTotal:STATE.paper.officialTotal||null,
    source:(STATE.modeType==='practice'?'practice':'exam'),
    drill:(!!STATE.drill && STATE.mode!=='subjective'),
    drillType:(STATE.drill?(STATE.drillType||'paper'):null), subject:(STATE.drill?(STATE.drillSubject||null):null)};
  if(extra && typeof extra==='object'){ Object.keys(extra).forEach(function(k){ rec[k]=extra[k]; }); }
  return rec;
}
function setReviewNotice(){
  var n=$id('review-notice');
  if(n) n.innerHTML='';
}

/* ================= F-6 场间等待页：默认倒计时等待，可跳过（练习用） ================= */
var intervalTimerId=null, intervalEndAt=0;
function stopIntervalTimer(){ if(intervalTimerId){ clearInterval(intervalTimerId); intervalTimerId=null; } }
function openIntervalPage(nextKey){
  stopIntervalTimer();
  // 午休等待：官方客观题上午场 9:00–12:00、下午场 14:30–17:30，午休约 2.5 小时；模拟器用 2.5 小时倒计时（可跳过）
  $id('interval-start').textContent='14:30';
  intervalEndAt=Date.now()+150*60*1000;
  var tick=function(){
    var left=Math.max(0,Math.floor((intervalEndAt-Date.now())/1000));
    $id('interval-timer').textContent=fmtSec(left);
    $id('interval-go').disabled = left>0;
    if(left===0){ stopIntervalTimer(); $id('interval-go').disabled=false; $id('interval-timer').textContent='00:00:00'; }
  };
  tick(); intervalTimerId=setInterval(tick,1000);
  showPage('page-interval');
  $id('interval-go').onclick=function(){ stopIntervalTimer(); clearDraft(); startPaper(nextKey); };
  $id('interval-skip').onclick=function(){ stopIntervalTimer(); clearDraft(); startPaper(nextKey); };
}

/* ================= 卷间动线：交卷后直接给下一卷 / 结束本场 ================= */
function showNextPaperDialog(){
  var key=STATE.paperKey;
  var title='', body='', actions='';
  if(key==='obj1'){
    title='试卷一已交卷';
    body='上午场「试卷一」答题结果已提交。请进入午休等待，下午场 14:30 开始「试卷二」。';
    actions='<button class="btn primary" id="next-paper-go">进入午休等待</button> <button class="btn" id="next-paper-end">结束本场</button>';
  } else if(key==='obj2'){
    title='试卷二已交卷';
    body='客观题两卷考试结束。请有序离场（主观题为另一天单独一场，需另行参加）。';
    if(STATE.modeType==='practice'){
      actions='<button class="btn primary" id="next-paper-records">查看成绩记录</button> <button class="btn" id="next-paper-end">结束本场</button>';
    } else {
      actions='<button class="btn primary" id="next-paper-end">结束本场</button>';
    }
  } else if(key==='subj'){
    title='主观题已交卷';
    if(STATE.modeType==='practice'){
      body='本场主观题答题结果已提交。可查看成绩记录或结束本场考试。';
      actions='<button class="btn primary" id="next-paper-records">查看成绩记录</button> <button class="btn" id="next-paper-end">结束本场</button>';
    } else {
      body='本场主观题答题结果已提交。考试结束，请有序离场。';
      actions='<button class="btn primary" id="next-paper-end">结束本场</button>';
    }
  } else return;
  $id('next-paper-title').textContent=title;
  $id('next-paper-body').innerHTML=body;
  $id('next-paper-actions').innerHTML=actions;
  $id('next-paper-modal').classList.add('open');
  var go=$id('next-paper-go');
  if(go) go.onclick=function(){
    $id('next-paper-modal').classList.remove('open');
    if(key==='obj1' && typeof openIntervalPage==='function'){ openIntervalPage('obj2'); return; }
    if(typeof clearDraft==='function') clearDraft();
    startPaper(key);
  };
  var rec=$id('next-paper-records');
  if(rec) rec.onclick=function(){ $id('next-paper-modal').classList.remove('open'); openRecords(); };
  $id('next-paper-end').onclick=function(){ $id('next-paper-modal').classList.remove('open'); showPage('page-arrival'); };
}

/* ================= 客观题回顾 ================= */
function renderObjectiveReview(){
  var content=$id('review-content'), qs=STATE.paper.questions, total=0, score=0;
  if(STATE.modeType==='exam'){
    var answered=answeredCount();
    $id('review-title').textContent='交卷成功';
    content.innerHTML='<div class="ok" style="font-size:14px;padding:14px"><b>本考试科目答题结果已提交。</b><br>考生应立即离开考场，不得在考场附近逗留、谈论和喧哗。</div>'+
      '<div class="review-summary"><div class="review-stat"><div class="small">已作答</div><b>'+answered+'/'+qs.length+'</b></div><div class="review-stat"><div class="small">未作答</div><b>'+(qs.length-answered)+'</b></div></div>';
    setReviewNotice();
    saveRecord(makeRecord(0,total,answered,qs.length,{source:'exam'}));
    return;
  }
  var subjStats={}, wrongList=[];
  var detail=qs.map(function(q,i){
    var a=STATE.answers[q.id]||{sel:[]};
    var user=a.sel.slice().sort().join('');
    var std=(q.answer||[]).slice().sort().join('');
    var right = user!=='' && user===std;
    var pts=q.points||1;
    total+=pts; if(right) score+=pts;
    var cls = user===''?'blank':(right?'right':'wrong');
    var subj=q.subject||'未标注';
    var st=subjStats[subj]=subjStats[subj]||{subject:subj,total:0,correct:0};
    st.total++; if(right) st.correct++;
    if(user!=='' && !right) wrongList.push({q:q, my:user});
    var opts=q.options.map(function(o,oi){ return String.fromCharCode(65+oi)+'. '+escHtml(o); }).join('　');
    return '<div class="review-q '+cls+'"><div><b>第'+(i+1)+'题</b> <span class="q-tag">'+escHtml(q.subject)+'</span> <span class="q-nonreal'+(q.kind==='真题回忆版'?' q-real':'')+'">'+escHtml(qKindLabel(q))+'</span> <span class="small">'+pts+' 分</span></div>'+
      '<div class="small" style="margin-top:4px">'+escHtml(q.stem)+'</div>'+
      '<div class="ans-line"><span class="your-ans">你的答案：</span>'+(user||'（未作答）')+'　<span class="right-ans">标准答案：</span>'+std+'</div>'+
      '<div class="small">'+(right?'✔ 正确':(user===''?'未作答':'✘ 错误（已收录错题本）'))+'</div>'+
      '<div class="analysis">'+escHtml(q.analysis||'')+'</div>'+
      '<div class="small" style="margin-top:4px">选项：'+opts+'</div></div>';
  }).join('');
  var answered=answeredCount(), rate=total?Math.round(score/total*100):0;
  content.innerHTML='<div class="review-summary">'+
    '<div class="review-stat"><div class="small">总分</div><b>'+score+'</b> 分 / '+total+'</div>'+
    '<div class="review-stat"><div class="small">正确率</div><b>'+rate+'%</b></div>'+
    '<div class="review-stat"><div class="small">已作答</div><b>'+answered+'/'+qs.length+'</b></div>'+
    (wrongList.length?('<div class="review-stat"><div class="small">新收录错题</div><b>'+wrongList.length+'</b> 题</div>'):'')+'</div>'+
    '<div class="section-title">逐题作答与解析回看</div>'+detail+
    '<div class="footer-note">说明：卷内「真题（回忆版）」为历年考生回忆版（非官方发布，答案已按来源核对）；「示例题（非真题）」为自编练习题。判分仅供练习参考，不代表真实考试结果。答错的题已自动收录到错题本（可在候考页「错题本」查看与移出）。</div>';
  $id('review-title').textContent=STATE.paper.name+' · 考试结果与作答回顾';
  setReviewNotice();
  try{ if(wrongList.length) addWrongItems(wrongList); }catch(e){}
  saveRecord(makeRecord(score,total,answered,qs.length,{source:'practice', subjectStats:Object.keys(subjStats).map(function(k){return subjStats[k];})}));
}

/* ================= 主观题回顾 ================= */
function renderSubjectiveReview(){
  var content=$id('review-content'), qs=(typeof visibleSubjQs==='function')?visibleSubjQs():STATE.paper.questions;
  /* v2.3.0：第 5 题点「放弃选做题」后，复盘把第 5 题标为「已放弃 · 不计分」，不计入题数与已作答数 */
  var skipped=!!(STATE.skipOpt && !STATE.optChoice && STATE.paper && STATE.mode==='subjective');
  var answered=qs.filter(function(q){ return (STATE.subjAnswers[q.id]||'').length>0; }).length;
  var parts=['<div class="review-summary"><div class="review-stat"><div class="small">计分题数</div><b>'+qs.length+'</b> 道'+(skipped?'<div class="small">第 5 题已放弃，不计分</div>':'')+'</div><div class="review-stat"><div class="small">已作答</div><b>'+answered+'/'+qs.length+'</b></div><div class="review-stat"><div class="small">系统不自动评分</div><b>人工自评</b></div></div>',
    '<div class="section-title">主观题作答回顾</div>'];
  qs.forEach(function(q,i){
    var a=STATE.subjAnswers[q.id]||'';
    parts.push('<div class="subj-card '+(a===''?'blank':'')+'"><div><b>第'+(i+1)+'题</b> <span class="q-tag">'+escHtml(q.subject)+'</span> <span class="q-nonreal'+(q.kind==='真题回忆版'?' q-real':'')+'">'+escHtml(qKindLabel(q))+'</span></div>');
    parts.push('<div class="small" style="margin-top:4px">'+escHtml(q.stem)+'</div>');
    parts.push('<div class="small" style="margin-top:6px">你的作答：</div><div class="myans">'+(a===''?'（未作答）':escHtml(a))+'</div>');
    parts.push('<div class="small" style="margin-top:6px">字数：'+a.replace(/\s/g,'').length+' 字</div>');
    if(STATE.modeType==='practice' && q.ref) parts.push('<div class="small" style="margin-top:6px">自评参考要点（系统不自动评分）：</div><div class="ref">'+escHtml(q.ref)+'</div>');
    parts.push('</div>');
  });
  if(skipped){
    parts.push('<div class="subj-card blank" id="subj-skipped-card"><div><b>第5题</b> <span class="q-tag">选作题（行政法 / 商法二选一）</span> <span class="q-nonreal">已放弃 · 不计分</span></div><div class="small" style="margin-top:4px">考生已点击「放弃选做题」，第 5 题不计分，复盘不评此题。</div></div>');
  }
  parts.push('<div class="footer-note" style="margin-top:10px">说明：主观题不提供自动评分，请保存好作答内容，可自行对照法条原文或自评参考要点复盘。</div>');
  content.innerHTML=parts.join('');
  $id('review-title').textContent=STATE.paper.name+' · 作答回顾';
  setReviewNotice();
  saveRecord(makeRecord(answered,qs.length,answered,qs.length,{source:(STATE.modeType==='practice'?'practice':'exam')}));
}
$id('review-retry').addEventListener('click',function(){ showPage('page-arrival'); });
$id('review-home').addEventListener('click',function(){ showPage('page-arrival'); });
$id('review-records').addEventListener('click',function(){ openRecords(); });
$id('records-back').addEventListener('click',function(){ showPage('page-arrival'); });

/* ================= 字体调节 ================= */
function setFont(delta){
  var min=13,max=21;
  if(delta==='reset') STATE.fontSize=15;
  else STATE.fontSize=Math.min(max,Math.max(min,STATE.fontSize+delta));
  document.documentElement.style.setProperty('--fs', STATE.fontSize+'px');
  safeStoreSet('fakao_font_size', String(STATE.fontSize));
}
$id('obj-font-up').onclick=function(){ setFont(1); };
$id('obj-font-down').onclick=function(){ setFont(-1); };
$id('obj-font-reset').onclick=function(){ setFont('reset'); };
$id('subj-font-up').onclick=function(){ setFont(1); };
$id('subj-font-down').onclick=function(){ setFont(-1); };
$id('subj-font-reset').onclick=function(){ setFont('reset'); };

/* ================= 题库导入 ================= */
function importQuestionsFromFile(file){
  return new Promise(function(resolve,reject){
    var reader=new FileReader();
    reader.onload=function(e){
      try{
        var text=e.target.result, arr;
        var trimmed=String(text||'').trim();
        if(!trimmed) throw new Error('文件为空，请选择包含题目的 JSON 或文本文件。');
        try{ arr=JSON.parse(trimmed); }catch(err){ arr=parseSimpleText(trimmed); }
        if(!Array.isArray(arr)) throw new Error('题库格式不正确：应为 JSON 数组，或按 A./B./ANS: 格式编写的文本。');
        var valid=arr.filter(function(q){ return q && typeof q==='object' && String(q.stem||'').trim().length>0; });
        if(!arr.length) throw new Error('文件中未找到有效题目：每题需包含 stem（题干）字段，或按 A./B./ANS: 文本格式编写。');
        if(!valid.length) throw new Error('文件中未找到有效题目：每题需包含 stem（题干）字段，或按 A./B./ANS: 文本格式编写。');
        var skipped=arr.length-valid.length;
        var tooLong=valid.filter(function(q){return String(q.stem).length>2000;}).length;
        arr=valid.map(function(q){
          return {
            id:q.id||('import_'+Math.random().toString(36).slice(2,9)),
            stem:String(q.stem).slice(0,2000),
            options:Array.isArray(q.options)?q.options.map(function(o){return String(o==null?'':o).slice(0,500);}):[],
            answer:Array.isArray(q.answer)?q.answer:[q.answer].filter(Boolean),
            type:q.type||'single',
            subject:q.subject||'未标注科目',
            analysis:String(q.analysis||'').slice(0,3000),
            points:Number(q.points)||(q.type==='single'?1:2),
            tag:'用户导入（示例题之外的自有题库）'
          };
        });
        var msg='已解析 '+arr.length+' 道题目';
        if(skipped) msg+='（已跳过 '+skipped+' 道缺题干的无效题）';
        if(tooLong) msg+='（'+tooLong+' 道超长题干已截断至 2000 字）';
        if(arr.length>1000) msg+='（大题库导入，切换题目可能需要稍候）';
        reader._fakaoMsg=msg+'，点击「导入并进入」开始考试。';
        if(!arr.length) throw new Error('题库为空，请检查文件内容');
        arr.forEach(function(q,i){
          if(!q.id) q.id='import_'+i;
          if(!q.tag) q.tag='用户导入';
          if(!q.options) q.options=[];
          if(!q.answer) q.answer=[];
          if(!q.stem) q.stem='(空题干)';
          if(!q.subject) q.subject='未标注科目';
          if(!q.type) q.type='single';
          if(!Array.isArray(q.answer)) q.answer=[q.answer];
          if(!q.points) q.points = (q.type==='single')?1:2;
          if(q.options&&q.options.length) q.options=q.options.map(function(o){ return String(o).replace(/^[A-Da-d][\.、．)）]\s*/,''); });
        });
        resolve({items:arr, msg:reader._fakaoMsg || ('已解析 '+arr.length+' 道题目，点击「导入并进入」开始考试。')});
      }catch(err){ reject(err); }
    };
    reader.onerror=function(){ reject(new Error('读取文件失败')); };
    reader.readAsText(file);
  });
}
function parseSimpleText(text){
  var blocks=text.split(/\n\s*\n/).map(function(b){return b.trim();}).filter(Boolean);
  var arr=[];
  blocks.forEach(function(block){
    var lines=block.split('\n').map(function(l){return l.trim();}).filter(Boolean);
    if(lines.length<2) return;
    var stem=lines[0], options=[], answer=[];
    for(var i=1;i<lines.length;i++){
      var l=lines[i];
      if(/^ANS[:：]\s*/i.test(l)){ answer=l.replace(/^ANS[:：]\s*/i,'').split(/[,，、\s]+/).filter(Boolean); }
      else if(/^[A-Da-d][.、）]/.test(l)){ options.push(l.replace(/^[A-Da-d][.、）]\s*/,'')); }
      else stem+='\n'+l;
    }
    arr.push({stem:stem,options:options,answer:answer,type:options.length?'single':'text',subject:'未标注',tag:'用户导入',points:1});
  });
  return arr;
}
var pendingImport=null;
$id('import-file').addEventListener('change', function(e){
  var file=e.target.files[0];
  if(!file){ $id('do-import').disabled=true; $id('import-msg').textContent=''; return; }
  importQuestionsFromFile(file).then(function(res){
    pendingImport=res.items; $id('do-import').disabled=false;
    $id('import-msg').textContent=res.msg;
    $id('import-msg').className='small ok';
  }).catch(function(err){
    pendingImport=null; $id('do-import').disabled=true;
    $id('import-msg').textContent='导入失败：'+err.message;
    $id('import-msg').className='small warn';
  });
});
$id('do-import').onclick=function(){
  if(!pendingImport || !pendingImport.length) return;
  var qs=pendingImport.slice();
  var subj=qs.filter(function(q){ return q.type==='case'||q.type==='doc'||q.type==='essay'||q.type==='text'; });
  var paper={key:'__imported', name:'用户导入题库', type:'objective', minutes:180, desc:'用户导入', questions:qs.filter(function(q){ return subj.indexOf(q)<0; })};
  if(!paper.questions.length) paper.questions=qs;
  STATE.importedPaper=paper;
  startPaper('__imported');
};



/* ================= 断电/误关恢复：%APPDATA% 按题/按秒落盘 ================= */
var DRAFT_KEY='fakao_exam_draft';
function writeDraftLocal(d){ safeStoreSet(DRAFT_KEY, JSON.stringify(d)); }
function readDraftLocal(){ var d=safeStoreJson(DRAFT_KEY, null); return (d && typeof d==='object' && d.paperKey) ? d : null; }
function clearDraftLocal(){ safeStoreDel(DRAFT_KEY); }
function writeDraft(d){
  try{ d.version='2.3.0'; }catch(e){}
  var s=''; try{ s=JSON.stringify(d); }catch(e){ return; }
  if(s.length>300000){ try{ d.answers={}; d.subjAnswers={}; s=JSON.stringify(d).slice(0,300000); }catch(e){ return; } }
  writeDraftLocal(d);
  try{ if(window.fakaoDesktop && window.fakaoDesktop.saveDraft) window.fakaoDesktop.saveDraft(d); }catch(e){}
}
function clearDraft(){
  clearDraftLocal();
  try{ if(window.fakaoDesktop && window.fakaoDesktop.clearDraft) window.fakaoDesktop.clearDraft(); }catch(e){}
}
function checkDraftValid(d){
  if(!d || typeof d!=='object') return null;
  if(!d.paperKey || !d.endAt) return null;
  if(Number(d.endAt) <= Date.now()) return null;
  if(d.version && !/^(1\.[456]\.|2\.)/.test(String(d.version))) return null;
  return d;
}
function readDraftSync(){
  var d=null;
  if(window.fakaoDesktop && window.fakaoDesktop.loadDraftSync) {
    try{ d=window.fakaoDesktop.loadDraftSync(); }catch(e){}
  } else d=readDraftLocal();
  d=checkDraftValid(d);
  if(!d) clearDraft();
  return d;
}
function saveDraft(){
  if(STATE.drill) return; /* 专项练习/错题重练为临时组卷，不落草稿 */
  if(!STATE.paper || STATE.autoSubmitted || STATE.submitStep>=2) return;
  if(STATE.mode==='subjective' && typeof saveCurrentSubj==='function') saveCurrentSubj();
  writeDraft({
    paperKey:STATE.paperKey, mode:STATE.mode,
    paperName:STATE.paper.name,
    startAt:STATE.startAt, endAt:STATE.endAt, durationSec:STATE.durationSec,
    answers:STATE.answers, marked:STATE.marked, subjAnswers:STATE.subjAnswers,
    currentIdx:STATE.currentIdx, leaveTipShown:STATE.leaveTipShown,
    draftTipShown:STATE.draftTipShown,
    cand:STATE.cand, optChoice:STATE.optChoice,
    questionIds:(STATE.paper && STATE.paper.questions ? STATE.paper.questions.map(function(q){return q.id;}) : []),
    savedAt:Date.now()
  });
}
function resumeDraft(){
  var d=readDraftSync();
  if(!d || typeof d!=='object' || !d.paperKey || !d.endAt) return;
  if(d.endAt <= Date.now()){ clearDraft(); return; }
  var p=findPaper(d.paperKey);
  if(!p){ clearDraft(); return; }
  if(p.officialCount && p.questions && p.questions.length>p.officialCount){
    var byId={}; p.questions.forEach(function(q){ byId[q.id]=q; });
    var qs=null;
    if(Array.isArray(d.questionIds) && d.questionIds.length){
      var got=d.questionIds.map(function(id){ return byId[id]; }).filter(Boolean);
      if(got.length===d.questionIds.length) qs=got;
    }
    if(!qs) qs=(p.type==='subjective')?pickSubjQuestions(p):pickExamQuestions(p);
    if(qs && qs.length) p=makeRunPaper(p, qs);
  }
  STATE.paper=p; STATE.paperKey=p.key; STATE.mode=(p.type==='subjective')?'subjective':'objective';
  STATE.track=(p.type==='subjective')?'subjective':'objective';
  STATE.durationSec=d.durationSec||p.minutes*60;
  STATE.startAt=d.startAt||Date.now(); STATE.endAt=d.endAt;
  STATE.answers=d.answers||{}; STATE.marked=d.marked||{}; STATE.subjAnswers=d.subjAnswers||{}; STATE.optChoice=d.optChoice||null;
  STATE.currentIdx=Math.max(0, Math.min((d.currentIdx||0), p.questions.length-1));
  STATE.leaveTipShown=!!d.leaveTipShown; STATE.draftTipShown=true; STATE.tenMinShown=false;
  STATE.autoSubmitted=false; STATE.submitStep=0;
  if(d.cand) STATE.cand=d.cand;
  if(typeof reportExamState==='function') reportExamState(true);
  if(STATE.mode==='objective') startObjectiveExam(); else startSubjectiveExam();
}
function showRecoveryIfNeeded(d){
  if(!d) d=readDraftSync();
  if(!d || typeof d!=='object' || !d.paperKey || !d.endAt || d.endAt<=Date.now()){ if(d) clearDraft(); return; }
  if(!findPaper(d.paperKey)){ clearDraft(); return; }
  var left=Math.max(0, Math.floor((d.endAt-Date.now())/1000));
  var objAns=Object.keys(d.answers||{}).filter(function(k){return d.answers[k]&&d.answers[k].sel&&d.answers[k].sel.length;}).length;
  var optCount=Object.keys(d.answers||{}).reduce(function(s,k){return s+((d.answers[k]&&d.answers[k].sel)?d.answers[k].sel.length:0);},0);
  var subjAns=Object.keys(d.subjAnswers||{}).filter(function(k){return String(d.subjAnswers[k]||'').length>0;}).length;
  var subjChars=Object.keys(d.subjAnswers||{}).reduce(function(s,k){return s+String(d.subjAnswers[k]||'').replace(/\s/g,'').length;},0);
  var detail=(d.mode==='subjective')?('已作答 '+subjAns+' 题，共 '+subjChars+' 字'):('已答 '+objAns+' 题（共选中 '+optCount+' 个选项）');
  $id('recovery-body').innerHTML='<b>'+escHtml(d.paperName||'未完成的考试')+'</b><br>'+
    '检测到未完成的考试，是否恢复？<br><span class="small">'+detail+'；剩余时间 '+fmtSec(left)+'。恢复后已选选项、已输入文字与剩余时间均保留。</span>';
  $id('recovery-modal').classList.add('open');
  $id('recovery-yes').onclick=function(){ $id('recovery-modal').classList.remove('open'); resumeDraft(); };
  $id('recovery-no').onclick=function(){ $id('recovery-modal').classList.remove('open'); clearDraft(); };
}


/* ================= v1.4.0 考前演练：错题本 / 专项练习 / 练习统计 ================= */
var SUBJECT_ORDER=['习近平法治思想','法理学','宪法','中国法律史','国际法','司法制度和法律职业道德','刑法','刑事诉讼法','行政法与行政诉讼法','民法','知识产权法','商法','经济法','环境资源法','劳动与社会保障法','国际私法','国际经济法','民事诉讼法（含仲裁制度）','刑诉法','民诉法','行政法','商经知','理论法'];
var WB_KEY='fakao_wrongbook';
var WRONGBOOK=null;
function sanitizeWrongList(arr){
  if(!Array.isArray(arr)) return [];
  var out=[];
  arr.forEach(function(it){
    if(!it || typeof it!=='object') return;
    var q=it.question;
    if(!q || typeof q!=='object' || !String(q.stem||'').trim()) return;
    var qid=String(it.qid||q.id||'').trim() || ('q_'+String(q.stem).slice(0,24));
    out.push({
      qid:qid,
      subject:String(it.subject||q.subject||'未标注'),
      myAnswer:String(it.myAnswer||''),
      wrongCount:Math.max(1, Number(it.wrongCount)||1),
      lastTime:String(it.lastTime||''),
      question:{
        id:qid, type:q.type||'single', subject:String(q.subject||it.subject||'未标注'),
        stem:String(q.stem||''), options:Array.isArray(q.options)?q.options.slice():[],
        answer:Array.isArray(q.answer)?q.answer.slice():[], analysis:String(q.analysis||''),
        points:Number(q.points)||((q.type==='single'||!q.type)?1:2), tag:String(q.tag||'示例题（非真题）')
      }
    });
  });
  return out;
}
function initWrongbook(){
  var arr=[];
  try{ arr=safeStoreJson(WB_KEY, []); }catch(e){}
  if(window.fakaoDesktop && window.fakaoDesktop.loadWrongbookSync){
    try{ var disk=window.fakaoDesktop.loadWrongbookSync(); if(Array.isArray(disk)) arr=disk; }catch(e){}
  }
  WRONGBOOK=sanitizeWrongList(arr);
}
function getWrongbook(){ if(WRONGBOOK===null) initWrongbook(); return WRONGBOOK||[]; }
function persistWrongbook(arr){
  WRONGBOOK=sanitizeWrongList(arr);
  try{ safeStoreSet(WB_KEY, JSON.stringify(WRONGBOOK)); }catch(e){}
  try{ if(window.fakaoDesktop && window.fakaoDesktop.saveWrongbook) window.fakaoDesktop.saveWrongbook(WRONGBOOK); }catch(e){}
}
function addWrongItems(list){
  if(!Array.isArray(list) || !list.length) return;
  var arr=getWrongbook().slice();
  var now=new Date().toLocaleString('zh-CN');
  list.forEach(function(w){
    var q=w.q||{}; if(!String(q.stem||'').trim()) return;
    var qid=String(q.id||'').trim() || ('q_'+String(q.stem).slice(0,24));
    var idx=-1; for(var i=0;i<arr.length;i++){ if(String(arr[i].qid)===qid){ idx=i; break; } }
    var question={ id:qid, type:q.type||'single', subject:q.subject||'未标注', stem:String(q.stem||''), options:(q.options||[]).slice(), answer:(q.answer||[]).slice(), analysis:String(q.analysis||''), points:Number(q.points)||1, tag:q.tag||'示例题（非真题）' };
    if(idx>=0){ arr[idx].wrongCount=(Number(arr[idx].wrongCount)||0)+1; arr[idx].myAnswer=String(w.my||''); arr[idx].lastTime=now; arr[idx].question=question; arr[idx].subject=question.subject; }
    else arr.push({ qid:qid, subject:question.subject, myAnswer:String(w.my||''), wrongCount:1, lastTime:now, question:question });
  });
  persistWrongbook(arr);
}
var pendingRemoveQid=null;
function askRemoveWrongItem(qid){ pendingRemoveQid=qid; modal('移出错题本','确定把这道题移出错题本吗？移出后可在练习中重新积累。','<button class="btn" onclick="closeModal()">取消</button> <button class="btn primary" onclick="closeModal();confirmRemoveWrongItem()">移出错题本</button>'); }
function confirmRemoveWrongItem(){ if(!pendingRemoveQid) return; var qid=pendingRemoveQid; pendingRemoveQid=null; persistWrongbook(getWrongbook().filter(function(it){ return String(it.qid)!==String(qid); })); renderWrongbook(); updateDrillWrongInfo(); toast('已移出错题本。'); }
function askClearWrongbook(){ if(!getWrongbook().length){ toast('错题本已为空。'); return; } modal('清空错题本','将清空错题本中的全部错题，且不可恢复。是否继续？','<button class="btn" onclick="closeModal()">取消</button> <button class="btn primary" onclick="closeModal();doClearWrongbook()">确认清空</button>'); }
function doClearWrongbook(){ persistWrongbook([]); renderWrongbook(); updateDrillWrongInfo(); toast('错题本已清空。'); }
function renderWrongbook(){
  var arr=getWrongbook().slice();
  var sum=$id('wrongbook-summary'), box=$id('wrongbook-box');
  if(!sum || !box) return;
  if(!arr.length){ sum.textContent=''; box.innerHTML='<div class="tip">错题本为空。在「练习复盘」模式完成一次客观题练习或专项练习，交卷后答错的题会自动收录到这里。</div>'; return; }
  var counts={}; arr.forEach(function(it){ var s=it.subject||'未标注'; counts[s]=(counts[s]||0)+1; });
  var subs=Object.keys(counts);
  var ordered=SUBJECT_ORDER.filter(function(s){return counts[s];}).concat(subs.filter(function(s){return SUBJECT_ORDER.indexOf(s)<0;}));
  sum.textContent='错题本共 '+arr.length+' 道题，涉及 '+ordered.length+' 个学科：'+ordered.map(function(s){return s+' '+counts[s];}).join('、');
  var html='';
  ordered.forEach(function(sub){
    html+='<div class="section-title">'+escHtml(sub)+'（'+counts[sub]+' 题）</div>';
    arr.filter(function(it){ return (it.subject||'未标注')===sub; }).forEach(function(it){
      var q=it.question||{};
      var std=(q.answer||[]).slice().sort().join('');
      var opts=(q.options||[]).map(function(o,oi){ return String.fromCharCode(65+oi)+'. '+escHtml(o); }).join('　');
      html+='<div class="wrong-card" data-qid="'+escHtml(it.qid)+'">'+
        '<div class="wc-head"><span class="q-tag">'+escHtml(q.subject||sub)+'</span> <span class="q-nonreal">'+escHtml(q.tag||'示例题（非真题）')+'</span> <span class="badge-wrong">错 '+Math.max(1,Number(it.wrongCount)||1)+' 次</span>'+
        '<span class="wc-meta">最近错误：'+escHtml(it.lastTime||'—')+'</span></div>'+
        '<div style="font-size:13px;color:#1a1a1a;line-height:1.6">'+escHtml(q.stem||'')+'</div>'+
        '<div class="ans-line"><span class="your-ans">我的答案：</span>'+escHtml(it.myAnswer||'（未作答）')+'　<span class="right-ans">正确答案：</span>'+escHtml(std)+'</div>'+
        (q.analysis?('<div class="analysis">'+escHtml(q.analysis)+'</div>'):'')+
        '<div class="small" style="margin-top:4px">选项：'+opts+'</div>'+
        '<div class="btn-group" style="margin-top:6px"><button class="btn wc-remove" type="button" data-qid="'+escHtml(it.qid)+'">移出错题本</button></div></div>';
    });
  });
  box.innerHTML=html;
}
function openWrongbook(){ if(STATE.modeType!=='practice') return; showPage('page-wrongbook'); renderWrongbook(); }
function shuffleArr(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function drillObjectiveQuestions(){
  var arr=[]; (DATA.papers||[]).forEach(function(p){ if(p.type==='objective' && p.questions){ p.questions.forEach(function(q){ if(q && q.options && q.options.length) arr.push(q); }); } });
  return arr;
}
function updateDrillWrongInfo(){
  var n=getWrongbook().length;
  var info=$id('drill-wrong-info');
  if(info) info.textContent = n ? ('错题本现有 '+n+' 道错题，可抽题重练（最多 50 题，按错题本顺序抽取）。') : '错题本为空。在练习复盘模式交卷后，答错的题会自动进入错题本。';
  var btn=$id('drill-wrong'); if(btn) btn.disabled = (n===0);
}
function renderDrillPage(){
  if(STATE.modeType!=='practice') return;
  var obj=drillObjectiveQuestions();
  var counts={}; obj.forEach(function(q){ var s=q.subject||'未标注'; counts[s]=(counts[s]||0)+1; });
  var subs=Object.keys(counts);
  var ordered=SUBJECT_ORDER.filter(function(s){return counts[s];}).concat(subs.filter(function(s){return SUBJECT_ORDER.indexOf(s)<0;}));
  var sel=$id('drill-subject'); if(!sel) return;
  var cur=sel.value; sel.innerHTML='';
  ordered.forEach(function(s){ var o=document.createElement('option'); o.value=s; o.textContent=s+'（'+counts[s]+' 题）'; sel.appendChild(o); });
  if(cur && ordered.indexOf(cur)>=0) sel.value=cur;
  var upd=function(){
    var s=sel.value, c=parseInt($id('drill-count').value,10)||20, avail=counts[s]||0;
    $id('drill-subject-info').textContent='该学科共 '+avail+' 题，本次抽取 '+Math.min(c,avail)+' 题';
  };
  sel.onchange=upd; $id('drill-count').onchange=upd; upd();
  updateDrillWrongInfo();
  showPage('page-drill');
}
function startDrillSubject(){
  var subj=$id('drill-subject').value, want=parseInt($id('drill-count').value,10)||20;
  var pool=drillObjectiveQuestions().filter(function(q){ return (q.subject||'未标注')===subj; });
  if(!pool.length){ toast('该学科暂无可用题目。','warn'); return; }
  var qs=shuffleArr(pool.slice()).slice(0, Math.min(want, pool.length));
  var total=0; qs.forEach(function(q){ total+=Number(q.points)||1; });
  var paper={key:'drill_subject', type:'objective', name:'学科专项 · '+subj+'（'+qs.length+' 题）', minutes:Math.max(10, Math.ceil(qs.length*1.8)), officialTotal:total, drillType:'subject', subject:subj, questions:qs};
  STATE.customPaper=paper;
  try{ clearDraft(); }catch(e){}
  startPaper('__drill', {drill:true, drillType:'subject', drillSubject:subj});
}
function startWrongDrill(){
  var arr=getWrongbook();
  if(!arr.length){ toast('错题本为空，暂无可重练的错题。','warn'); return; }
  var qs=arr.slice(0,50).map(function(it){
    var q=it.question||{};
    return { id:q.id||it.qid, type:q.type||'single', subject:q.subject||it.subject||'未标注', stem:q.stem||'', options:(q.options||[]).slice(), answer:(q.answer||[]).slice(), analysis:q.analysis||'', points:Number(q.points)||((q.type==='single'||!q.type)?1:2), tag:q.tag||'示例题（非真题）' };
  }).filter(function(q){ return q.stem && q.options && q.options.length; });
  if(!qs.length){ toast('错题本中没有可重练的客观题。','warn'); return; }
  var total=0; qs.forEach(function(q){ total+=q.points; });
  var paper={key:'wrongbook', type:'objective', name:'错题重练（'+qs.length+' 题）', minutes:Math.max(10, Math.ceil(qs.length*1.8)), officialTotal:total, drillType:'wrong', questions:qs};
  STATE.customPaper=paper;
  try{ clearDraft(); }catch(e){}
  startPaper('__drill', {drill:true, drillType:'wrong', drillSubject:null});
}
function startDrillPaperKey(key){
  try{ clearDraft(); }catch(e){}
  startPaper(key, {drill:true, drillType:'paper'});
}
function recordSource(r){ if(r && r.source) return r.source; if(r && (r.drill || /^专项|^错题/.test(String(r.paper||'')))) return 'practice'; return 'exam'; }
function trendSvg(list){
  var W=640,H=180,L=42,R=16,T=20,B=32;
  var vals=list.map(function(r){ var tot=recordTotalOf(r)||1; var sc=recordScoreOf(r); return Math.max(0, Math.min(100, Math.round(sc/tot*100))); });
  var n=vals.length;
  var stepX=(n>1)?((W-L-R)/(n-1)):0;
  var xOf=function(i){ return n>1 ? (L+i*stepX) : (W/2); };
  var yOf=function(v){ return T+(100-v)/100*(H-T-B); };
  var pts=vals.map(function(v,i){ return xOf(i)+','+yOf(v); }).join(' ');
  var svg='<svg class="trend-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="近10次客观题得分趋势">';
  [0,50,100].forEach(function(g){ var y=yOf(g); svg+='<line x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'" stroke="#d0d0d0" stroke-width="1"'+(g===0?'':' stroke-dasharray="4 3"')+'/><text x="'+(L-6)+'" y="'+(y+4)+'" font-size="11" fill="#666" text-anchor="end">'+g+'%</text>'; });
  svg+='<polyline fill="none" stroke="#2a5db0" stroke-width="2" points="'+pts+'"/>';
  vals.forEach(function(v,i){ var cx=xOf(i), cy=yOf(v); svg+='<circle cx="'+cx+'" cy="'+cy+'" r="3.5" fill="#2a5db0"/><text x="'+cx+'" y="'+(cy-8)+'" font-size="11" fill="#1a1a1a" text-anchor="middle">'+v+'%</text><text x="'+cx+'" y="'+(H-10)+'" font-size="10" fill="#666" text-anchor="middle">第'+(i+1)+'次</text>'; });
  svg+='</svg>';
  return svg;
}
function renderPracticeStats(recs){
  recs=Array.isArray(recs)?recs:[];
  var practice=recs.filter(function(r){ return recordSource(r)==='practice'; });
  var subjAgg={};
  recs.forEach(function(r){
    if(!r || !Array.isArray(r.subjectStats)) return;
    r.subjectStats.forEach(function(s){
      if(!s || !s.subject) return;
      var t=Number(s.total)||0, c=Number(s.correct)||0; if(t<=0) return;
      var o=subjAgg[s.subject]=subjAgg[s.subject]||{total:0,correct:0}; o.total+=t; o.correct+=c;
    });
  });
  var subs=Object.keys(subjAgg);
  var ordered=SUBJECT_ORDER.filter(function(k){return subs.indexOf(k)>=0;}).concat(subs.filter(function(k){return SUBJECT_ORDER.indexOf(k)<0;}));
  var wrongN=getWrongbook().length;
  var html='<div class="stats-panel"><h3>练习统计（练习复盘）</h3>'+
    '<div class="review-summary" style="margin-bottom:6px">'+
    '<div class="review-stat"><div class="small">累计练习次数</div><b>'+practice.length+'</b> 次</div>'+
    '<div class="review-stat"><div class="small">错题本</div><b>'+wrongN+'</b> 题</div>'+
    '<div class="review-stat"><div class="small">全部记录</div><b>'+recs.length+'</b> 条</div></div>'+
    '<div class="section-title" style="font-size:13px">各学科正确率（练习复盘客观题累计）</div>';
  if(!ordered.length){
    html+='<div class="small">暂无学科正确率数据（旧记录不含学科字段；完成一次练习复盘或专项练习的客观题后自动累计）。</div>';
  } else {
    ordered.forEach(function(sub){ var a=subjAgg[sub]; var pct=a.total?Math.round(a.correct/a.total*100):0; html+='<div class="stat-subject-row"><span class="sl">'+escHtml(sub)+'</span><span class="sb"><i style="width:'+pct+'%"></i></span><span class="sv">'+pct+'%（'+a.correct+'/'+a.total+'）</span></div>'; });
  }
  var trend=recs.filter(function(r){ return r && r.mode==='objective' && recordSource(r)==='practice' && (Number(r.total)>0); }).slice(0,10).reverse();
  html+='<div class="section-title" style="font-size:13px;margin-top:10px">近 10 次客观题得分趋势（得分率 %）</div>';
  html+=(trend.length?trendSvg(trend):'<div class="small">暂无练习复盘客观题记录，完成一次练习后自动绘制趋势。</div>');
  html+='</div>';
  return html;
}
$id('to-drill').addEventListener('click', function(e){ e.preventDefault(); if(STATE.modeType==='practice') renderDrillPage(); });
$id('to-wrongbook').addEventListener('click', function(){ if(STATE.modeType==='practice') openWrongbook(); });
$id('drill-obj1').onclick=function(){ startDrillPaperKey('obj1'); };
$id('drill-obj2').onclick=function(){ startDrillPaperKey('obj2'); };
$id('drill-subj').onclick=function(){ startDrillPaperKey('subj'); };
$id('drill-start-subject').onclick=function(){ startDrillSubject(); };
$id('drill-wrong').onclick=function(){ startWrongDrill(); };
$id('drill-open-wrongbook').onclick=function(){ openWrongbook(); };
$id('drill-back').onclick=function(){ showPage('page-arrival'); };
$id('wrongbook-close').onclick=function(){ showPage('page-arrival'); };
$id('wrongbook-redrill').onclick=function(){ startWrongDrill(); };
$id('wrongbook-clear').onclick=function(){ askClearWrongbook(); };
$id('wrongbook-box').addEventListener('click', function(e){ var t=e.target; while(t && t!==this && !(t.classList && t.classList.contains('wc-remove'))) t=t.parentNode; if(t && t!==this){ askRemoveWrongItem(t.getAttribute('data-qid')); } });

/* ================= E-11 切屏计数提示 ================= */
var focusSwitches=0;
function getFocusSwitches(){ return focusSwitches; }
function addFocusSwitch(){
  var n=++focusSwitches;
  if(n===1 || n%3===0){
    toast('监考提醒：考试过程中请勿切换窗口或离开考试界面（已记录离开 '+n+' 次）。', 'warn', 4000);
  }
}
window.addEventListener('blur', function(){ if(STATE.paper && !STATE.autoSubmitted && STATE.submitStep<2) addFocusSwitch(); });

/* ================= 桌面版接入 ================= */
function reportExamState(inExam){ try{ if(window.fakaoDesktop && window.fakaoDesktop.setExamState) window.fakaoDesktop.setExamState({inExam:!!inExam}); }catch(e){} }

/* ================= 初始化 ================= */
if(window.fakaoDesktop && window.fakaoDesktop.isDesktop){
  var qb=$id('quit-app');
  if(qb){ qb.style.display='inline-block'; qb.onclick=function(){ try{ window.fakaoDesktop.quit(); }catch(e){} }; }
  if(window.fakaoDesktop.loadRecords){
    try{
      window.fakaoDesktop.loadRecords().then(function(list){
        if(list && list.length && getRecords().length===0){ safeStoreSet('fakao_records', JSON.stringify(list)); }
      });
    }catch(e){}
  }
}
renderDocs();
if(typeof initLawFull==='function') initLawFull();
if(typeof initWrongbook==='function') initWrongbook();
STATE.track = (safeStoreGet('fakao_track','objective')==='subjective')?'subjective':'objective';
STATE.batch = (safeStoreGet('fakao_batch','1')==='2')?'2':'1';
if(typeof applyTrackUI==='function') applyTrackUI();
STATE.modeType=safeStoreGet('fakao_mode_type','exam');
if(STATE.modeType==='practice'){
  var me=$id('mode-exam'), mp=$id('mode-practice');
  if(me) me.className='btn';
  if(mp) mp.className='btn primary';
  var h=$id('to-history'); if(h) h.style.display='inline-block';
  var rec=$id('review-records'); if(rec) rec.style.display='inline-block';
}
if(typeof applyModeUI==='function') applyModeUI();
var initFont=parseInt(safeStoreGet('fakao_font_size','15'),10);
if(initFont>=13&&initFont<=21){ STATE.fontSize=initFont; document.documentElement.style.setProperty('--fs', initFont+'px'); }
runEnvCheck();
if(safeStoreGet('fakao_env_checked','')==='1'){ showPage('page-arrival'); } else { showPage('page-envcheck'); }
/* E-1: 恢复检测在点击「进入登录」后触发，避免遮挡入场核验页 */

if(typeof applySubjPanels==='function') applySubjPanels();
setFont('reset');
if(typeof window.__FKAO_READY__==='function') window.__FKAO_READY__();
