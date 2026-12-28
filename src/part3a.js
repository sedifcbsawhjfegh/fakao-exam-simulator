
/* ================= 全局状态 ================= */
var DATA = window.EXAM_DATA || { papers: [], laws: [], docs: {} };

var STATE = {
  mode: null, paperKey: null, paper: null,
  startAt: null, endAt: null, durationSec: 0,
  timerId: null, tenMinShown: false, autoSubmitted: false, submitStep: 0,
  track: 'objective', batch: '1',
  cand: { name: '张三', sfz: '110101199001010015', zh: '12345678', batch: '1', date: '9 月 12 日', school: '示例考点 · 某某中学', room: '第 12 考场', seatNo: '第 08 座位' },
  answers: {}, marked: {}, currentIdx: 0,
  subjAnswers: {}, importedPaper: null, customPaper: null,
  drill: false, drillType: null, drillSubject: null,
  fontSize: 15, leaveTipShown: false, draftTipShown: false,
  modeType: 'exam', warn15Shown: false, warn5Shown: false
};


/* ========== P0 崩溃防护：网页版存储统一封装，任何异常静默降级 ========== */
function safeStoreGet(k, fallback){
  try { var v = localStorage.getItem(k); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; }
}
function safeStoreSet(k, v){ try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function safeStoreDel(k){ try { localStorage.removeItem(k); return true; } catch (e) { return false; } }
function safeStoreJson(k, fallback){
  try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function $id(id){ return document.getElementById(id); }
function qsa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function escHtml(s){ return String(s===''||s===null||s===undefined?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fmtSec(s){ s=Math.max(0,Math.floor(s)); var h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sec=s%60; return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0'); }
function showPage(id){ clearToast(); qsa('.page').forEach(function(p){ p.classList.remove('active'); }); var p=$id(id); if(p) p.classList.add('active'); try{window.scrollTo(0,0);}catch(e){} }
function stopTimer(){ if(STATE.timerId){ clearInterval(STATE.timerId); STATE.timerId=null; } }
var toastTimer=null, toastFadeTimer=null, toastEl=null;
/* 监考提示：开考瞬间显示一条，4000ms 自动淡出，可手动 × 关闭；淡出后顶部不常驻 */
function toast(msg, kind, duration){
  var w=$id('toast-wrap');
  clearToast();
  var d=document.createElement('div'); d.className='toast'+(kind?' '+kind:'');
  var span=document.createElement('span'); span.textContent=msg; d.appendChild(span);
  var btn=document.createElement('button'); btn.className='toast-close'; btn.type='button'; btn.title='关闭提示'; btn.textContent='\u00d7';
  d.appendChild(btn);
  w.appendChild(d); toastEl=d;
  var close=function(){
    if(toastTimer){ clearTimeout(toastTimer); toastTimer=null; }
    if(toastFadeTimer){ clearTimeout(toastFadeTimer); toastFadeTimer=null; }
    if(d.parentNode && !d.classList.contains('fade-out')){
      d.classList.add('fade-out');
      toastFadeTimer=setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 460);
    }
    if(toastEl===d) toastEl=null;
  };
  btn.onclick=close;
  toastTimer=setTimeout(close, duration||4000);
  return close;
}
function clearToast(){
  if(toastTimer){ clearTimeout(toastTimer); toastTimer=null; }
  if(toastFadeTimer){ clearTimeout(toastFadeTimer); toastFadeTimer=null; }
  if(toastEl && toastEl.parentNode){ toastEl.parentNode.removeChild(toastEl); }
  toastEl=null;
}
function modal(title, bodyHtml, actions){
  $id('modal-title').textContent=title;
  $id('modal-body').innerHTML=bodyHtml;
  $id('modal-actions').innerHTML=actions||'<button class="btn primary" onclick="closeModal()">确定</button>';
  $id('modal').classList.add('open');
}
function closeModal(){ $id('modal').classList.remove('open'); }
$id('modal').addEventListener('click', function(e){ if(e.target===e.currentTarget) closeModal(); });


/* ================= G-2 首次运行环境自检（只显示一次） ================= */
/* ================= G-2 首次运行环境自检（同步检测并渲染，只显示一次） ================= */
function runEnvCheck(){
  var rows=[], problems=[];
  var sw=window.screen ? Number(window.screen.width)||0 : 0;
  var sh=window.screen ? Number(window.screen.height)||0 : 0;
  var resOk=(sw>=1024 && sh>=768);
  rows.push(['屏幕分辨率', sw+'×'+sh+'（最低要求 1024×768）', resOk?'通过':'异常']);
  if(!resOk) problems.push('屏幕分辨率 '+sw+'×'+sh+' 低于 1024×768，部分按钮可能显示不全。');
  var writeOk=false;
  try{
    safeStoreSet('fakao_env_probe','1');
    writeOk=(safeStoreGet('fakao_env_probe','')==='1');
    safeStoreDel('fakao_env_probe');
  }catch(e){ writeOk=false; }
  rows.push(['本地存储可写', writeOk?'可写（成绩与未交卷草稿可保存）':'不可写（成绩与草稿可能无法保存）', writeOk?'通过':'异常']);
  if(!writeOk) problems.push('本地存储不可写，答题进度可能无法自动保存，请检查磁盘权限。');
  var fullOk=false, fullDesc='';
  if(window.fakaoDesktop && window.fakaoDesktop.isDesktop){
    fullOk=true; fullDesc='桌面版全屏考场可用（Electron 全屏 + 隐藏系统栏）';
  } else {
    fullOk=!!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    fullDesc=fullOk?'浏览器全屏可用（F11）':'当前环境不支持全屏';
  }
  rows.push(['全屏考场模式', fullDesc, fullOk?'通过':'异常']);
  if(!fullOk) problems.push('当前环境不支持全屏，建议使用桌面版 exe 或直接按 F11 全屏。');
  var q=window.EXAM_DATA||{}, papers=q.papers||[], laws=q.laws||[];
  var c1=0,c2=0,cs=0;
  papers.forEach(function(p){
    if(p.key==='obj1') c1=(p.questions||[]).length;
    else if(p.key==='obj2') c2=(p.questions||[]).length;
    else if(p.key==='subj') cs=(p.questions||[]).length;
  });
  var lc=(q.meta && q.meta.lawCount) || laws.length;
  var qOk=(c1>=100 && c2>=100 && cs>=5 && lc>=20);
  rows.push(['题库完整性', '试卷一题库 '+c1+' 题 / 试卷二题库 '+c2+' 题 / 主观题题库 '+cs+' 题 / 法条 '+lc+' 部'+(c1>100||c2>100?'（整卷客观抽 100 题、主观抽 5 题）':''), qOk?'通过':'异常']);
  if(!qOk) problems.push('题库不完整（试卷一/试卷二题库各应不少于 100 题、主观题题库不少于 5 题、法条不少于 20 部），请确认题库文件随程序完整发布。');
  var html='<tr><th style="width:22%">检查项</th><th style="width:58%">结果</th><th style="width:20%">状态</th></tr>';
  rows.forEach(function(r){
    var cls=r[2]==='通过' ? 'color:#1e7a34;font-weight:bold' : 'color:#a01010;font-weight:bold';
    html+='<tr><td>'+escHtml(r[0])+'</td><td>'+escHtml(r[1])+'</td><td style="'+cls+'">'+escHtml(r[2])+'</td></tr>';
  });
  $id('envcheck-table').innerHTML=html;
  var warn=$id('envcheck-warn');
  if(problems.length){ warn.classList.remove('hide'); warn.innerHTML='<b>发现以下环境问题（不阻塞进入）：</b><br>'+problems.map(escHtml).join('<br>'); }
  else { warn.classList.add('hide'); warn.innerHTML=''; }
  $id('envcheck-go').onclick=function(){ safeStoreSet('fakao_env_checked','1'); showPage('page-arrival'); };
}
/* ================= G-4 程序内使用说明 ================= */
function showHelpDialog(){
  modal('使用说明',
    '<div style="font-size:13px;line-height:1.7">'+
    '<p><b>一、两种模式</b><br>「全真模拟」：贴近正式机考，交卷后不显示标准答案、解析与得分，首页隐藏成绩记录；「练习复盘」：交卷后显示逐题解析、自评参考要点与历史成绩记录。可在入场候考页切换。</p>'+
    '<p><b>二、快捷键</b><br>上一题/下一题/标记通过界面按钮操作；主观题作答区支持 Ctrl+A / C / V / X / Z 与中文输入法（切换 Ctrl+Shift 或 Win+Space）；Esc、F11、Alt+Enter 已拦截防止误退全屏；禁止切换窗口与截屏。</p>'+
    '<p><b>三、交卷与离场规则</b><br>官方未设「开考 30 分钟内禁止交卷」的限制；《国家统一法律职业资格考试应试规则》规定考试结束前 60 分钟内方可交卷离开考场。交卷需连续两次确认后才提交；交卷后应立即离开考场，不得在考场附近逗留、谈论和喧哗；时间到系统自动提交。本模拟器练习时可提前交卷。</p>'+
    '<p><b>四、断电与误关恢复</b><br>未交卷考试按题/按秒保存到本机用户目录（%APPDATA%\法考全真机考模拟器\未交卷草稿.json），重开后点「进入登录」会提示恢复，已选选项、主观题文字与剩余时间均保留。</p>'+
    '<p><b>五、导入自己的题库</b><br>候考页「导入题库 / 自选科目」支持导入 JSON 数组或简易文本。JSON 每题字段：stem（题干）、options（四选项数组）、answer（如 ["A","C"]）、type（single/multi/indef）、subject、analysis、points，可选 kind（示例题 / 真题回忆版 / 用户导入）与 src（来源说明）；简易文本每题空行分隔，首行题干，其后 A./B./C./D. 选项，末行 ANS: A,C。导入题均标记「用户导入」，与内置示例题互不混淆。</p>'+'<p><b>五之一、题目性质</b><br>内置题库分两类：①<b>真题（回忆版）</b>——共 878 道：客观题 2022–2025 年 828 道（试卷一 387 / 试卷二 441）+ 主观题 2018–2025 年 50 道（论述 / 案例 / 选做，均附逐题参考答案）；来源独角兽教育 dujiaoshou.com、233网校、厚大法考（网易号）、法考锦鲤 / 法考别老师 / 大隐法考（网易号）、老蔡（蔡雅奇刑法）、济南市中法院（今日头条）、人人文库 2022/2024 主观题文档、今日头条《[个人学习]法考客观题（2025.9.14）》、搜狐号《2025法考主观题回忆版及解析》、iget100 午后书（2024/2025 客观题回忆版，其数据标注来源 GitHub 开源题库 fakao-app / fakao-pwa），逐题带 year（年份）、paper（卷别）、src（来源）、answerStatus（核对状态）字段，整卷与主观题抽题时优先抽真题；②<b>示例题（非真题）</b>310 道（客观 297 + 主观 13），为自编练习题。另有 66 道回忆版题目（客观 60 + 主观 6）因题面残缺、缺参考答案或仅单一来源未达入库标准，单独放在程序目录「题库\真题待核.json」，不混入正式题库。</p>'+
    '<p><b>六、法条来源</b><br>电子法条为法律全文：宪法、刑法、刑事诉讼法、民法典、民事诉讼法、行政诉讼法、行政复议法、行政处罚法、公司法、合伙企业法、企业破产法、票据法、保险法、海商法、反垄断法、反不正当竞争法、消费者权益保护法、劳动合同法、环境保护法、涉外民事关系法律适用法共 20 部，取自北大法宝（pkulaw.com）法律法规库（现行有效版本），桌面版存放在程序目录 laws\\ 下按法律分文件，网页版内嵌；另附国际公约摘录 2 条（联合国海洋法公约、维也纳条约法公约），未逐条联网核对，标「待人工核实」。</p>'+'<p><b>六之一、真题说明</b><br>司法部不公布法考真题及参考答案。本程序内置的 878 道「真题（回忆版）」为考生考后回忆整理（2025 年客观题来源只分单选 / 多选两段，多选与不定项按官方卷结构 51–85 多选、86–100 不定项并结合答案项数推定，题性标签已注明）（客观题 2022–2025 年 828 道 + 主观题 2018–2025 年 50 道；非官方试题，个别题面、选项可能与原卷有出入；每题附来源解析或参考答案要点），另有 310 道自编示例题（非真题）。客观题整卷按官方结构随机抽 100 题，<b>优先抽真题</b>，真题不足时用示例题补位，试卷信息栏注明「本场含真题 N 题 / 示例题 M 题」；主观题按官方结构抽 5 题，抽到真题年份（论述 1 + 案例 3 + 选做 1）时本场 5 题全部为真题回忆版，复盘逐题标注来源。</p>'+
    '<p><b>七、免责声明</b><br>本程序为个人备考练习工具，与司法部官方机考系统无关，不构成法律意见；内置 878 道真题（回忆版）与 310 道示例题均不代表官方题库或评分结果。</p>'+'<p><b>八、考试安排（2026 年度）</b><br>客观题分两批次：第 1 批次 9 月 12 日、第 2 批次 9 月 13 日，考生只参加其中一个批次；每批次上午试卷一 9:00–12:00（180 分钟）、下午试卷二 14:30–17:30（180 分钟），两卷之间为午休（模拟器用 2.5 小时倒计时，可跳过）。主观题为另一天单独一场：10 月 18 日 9:00–13:00（240 分钟），仅客观题成绩合格人员可报名。开考 30 分钟后不得入场；考试结束前 60 分钟内方可交卷离场。客观题两卷合计 300 分，全国统一合格线 180 分；主观题满分 180 分，全国统一合格线 108 分（放宽地区另定）。</p>'+
    '</div>',
    '<button class="btn primary" onclick="closeModal()">我已了解</button>');
}
$id('open-help').addEventListener('click', function(e){ e.preventDefault(); showHelpDialog(); });
/* ================= 三份官方文档 ================= */
var LAW_GROUPS=['宪法','刑法','刑事诉讼法','民法','民事诉讼法','行政法','商法','经济法','国际法'];
function lawGroupOf(code){
  var c=String(code||'');
  if(c==='constitution') return '宪法';
  if(c==='criminal_law') return '刑法';
  if(c==='criminal_procedure') return '刑事诉讼法';
  if(c==='civil_code') return '民法';
  if(c==='civil_procedure') return '民事诉讼法';
  if(c.indexOf('admin')===0 || c==='state_comp') return '行政法';
  if(c==='company_law'||c==='partnership'||c==='bankruptcy_law'||c==='negotiable_instruments'||c==='insurance_law'||c==='maritime_law') return '商法';
  if(c==='consumer_law'||c==='labor_law'||c==='environment_law'||c==='economic_law'||c==='anti_monopoly_law'||c==='anti_unfair_competition_law') return '经济法';
  if(c.indexOf('international')===0) return '国际法';
  return '其他';
}
function renderLawSummary(){
  var laws=(typeof LAWS_FULL!=='undefined' && LAWS_FULL) ? LAWS_FULL : [];
  var el=$id('law-hint');
  if(!laws.length){ if(el) el.textContent='电子法条全文加载中…（桌面版从程序目录 laws\\ 读取；网页版内嵌）'; return; }
  var counts={}, arts={}, totalArts=0, exArts=0, fullLaws=0;
  laws.forEach(function(l){ var g=lawGroupOf(l.code); counts[g]=(counts[g]||0)+1; var n=(l.articles||[]).length; arts[g]=(arts[g]||0)+n; totalArts+=n; if(l.excerpt){ exArts+=n; } else { fullLaws++; } });
  var parts=LAW_GROUPS.filter(function(g){return counts[g];}).map(function(g){ return g+' '+counts[g]+'部/'+arts[g]+'条'; });
  var tail=exArts?('（其中国际公约 '+exArts+' 条为公开文本摘录，待人工核实）'):'';
  if(el) el.textContent='电子法条：'+fullLaws+' 部法律全文、'+totalArts+' 条（九大类）：'+parts.join(' · ')+tail+'。选择法律或输入关键词检索，点击结果展开原文。';
}
function renderDocs(){
  var d = DATA.docs||{};
  $id('tab-need').innerHTML = '<h3>考生须知</h3>' + (d.need||'');
  $id('tab-rule').innerHTML = '<h3>应试规则</h3>' + (d.rule||'');
  $id('tab-ops').innerHTML   = '<h3>操作说明</h3>'   + (d.ops||'');
}
/* v2.5.0 题目性质标签：真题回忆版 → 「真题（回忆版）·2023·试卷一·来源：独角兽教育」；其余 → 示例题（非真题） */
function qKindLabel(q){
  if(q && q.kind==='真题回忆版'){ return '真题（回忆版）·'+(q.year||'')+'·'+(q.paper||'')+'·来源：'+(q.srcShort||q.src||'')+(q.typeInferred?'·题型按答案项数推定':''); }
  if(q && q.kind && q.kind!=='示例题'){ return String(q.kind)+(q.src?('·'+q.src):''); }
  return '示例题（非真题）';
}
/* v3.0.1 起 题库异物自检（R14 复核）：任一题 stem/options/analysis/ref 含已知水印或网址词即 FAIL（防再犯） */
function bankHygieneScan(){
  var words=['江南博哥','人人文库','百度文库','豆丁','道客','www.','http'];
  var hits=[], n=0;
  ['obj1','obj2','subj'].forEach(function(k){
    var p=findPaper(k); if(!p) return;
    (p.questions||[]).forEach(function(q){
      n++;
      var t=[q.stem||'',(q.options||[]).join(' '),q.analysis||'',q.ref||''].join(' ');
      words.forEach(function(w){ if(t.indexOf(w)>=0) hits.push(q.id+':'+w); });
      if(/[\uE000-\uF8FF]/.test(t)) hits.push(q.id+':private-use');
    });
  });
  return (hits.length===0?'OK':'FAIL')+' scanned='+n+' hits='+hits.length+(hits.length?' ['+hits.slice(0,8).join(',')+']':'');
}
/* v3.1.1 起 题库 id 唯一性自检（R15 修复 obj3 重复 id 后的回归检查）：同一 id 出现在多道题上即 FAIL（答题记录/标记以 id 为键） */
function bankIdUniqueScan(){
  var seen={}, dups=[];
  ['obj1','obj2','subj'].forEach(function(k){
    var p=findPaper(k); if(!p) return;
    (p.questions||[]).forEach(function(q){
      var id=String(q.id||'');
      if(seen[id]) dups.push(id); else seen[id]=1;
    });
  });
  return (dups.length===0?'OK':'FAIL')+' ids='+Object.keys(seen).length+' dupIds='+dups.length+(dups.length?(' ['+dups.slice(0,8).join(',')+']'):'');
}
function paperHtml(paper){
  if(paper.type==='subjective'){
    var allq=paper.questions||[];
    var base=allq.filter(function(q){ return !isOptQ(q); });
    var optq=allq.filter(isOptQ);
    var rc=0, ec=0;
    base.forEach(function(q){ if(q.kind==='真题回忆版') rc++; else ec++; });
    if(optq.length){ var ro=optq.filter(function(q){return q.kind==='真题回忆版';}).length; if(ro>0 && ro===optq.length) rc++; else ec++; }
    var totq=base.length+(optq.length?1:0);
    return '<b>'+escHtml(paper.name)+'</b>　考试时间 '+paper.minutes+' 分钟　共 '+totq+' 题'+(optq.length?'（第 '+(base.length+1)+' 题行政法/商法二选一）':'')+'　满分 180 分，全国统一合格线 108 分　' + escHtml(paper.sections||'')
      + '　<span class="q-mixnote" id="subj-real-note">本场含真题 '+rc+' 题 / 示例题 '+ec+' 题</span>';
  }
  var total=0, rc=0;
  (paper.questions||[]).forEach(function(q){ total += (q.points||1); if(q.kind==='真题回忆版') rc++; });
  var ec=(paper.questions||[]).length-rc;
  var compose=(paper.key==='obj1')?'考查科目：习近平法治思想、法理学、宪法、中国法律史、国际法、司法制度和法律职业道德、刑法、刑事诉讼法、行政法与行政诉讼法':(paper.key==='obj2'?'考查科目：民法、知识产权法、商法、经济法、环境资源法、劳动与社会保障法、国际私法、国际经济法、民事诉讼法（含仲裁制度）':'');
  return '<b>'+escHtml(paper.name.replace('客观题 · ',''))+'</b>　考试时间 '+paper.minutes+' 分钟　共 '+paper.questions.length+' 题　满分 '+total+' 分（两卷合计 300 分，全国统一合格线 180 分）　'+escHtml(compose)
    +'　<span class="q-mixnote" id="paper-real-note">本场含真题 '+rc+' 题 / 示例题 '+ec+' 题</span>'
}

/* ================= 登录与等待 ================= */
function batchMeta(batch){
  var b=String(batch)==='2'?'2':'1';
  return b==='2' ? {batch:'2', label:'第 2 批次', date:'9 月 13 日'} : {batch:'1', label:'第 1 批次', date:'9 月 12 日'};
}
function applyBatchInfo(){
  var bm=batchMeta(STATE.batch);
  STATE.cand.batch=bm.batch; STATE.cand.date=bm.date;
  var bs=$id('arrival-batch'); if(bs) bs.value=bm.batch;
  var bt=$id('batch-note-text'); if(bt) bt.textContent=bm.label+'（'+bm.date+'）';
  var sel=$id('login-batch'); if(sel) sel.value=bm.batch;
  var ob=$id('obj-cand-batch'); if(ob) ob.textContent=bm.label;
}
function simulatedSessionTimes(track){
  /* 官方场次时间轴：按《应试规则》第五条，考前 45 分钟可入场、开考 30 分钟后不得入场 */
  if(track==='subjective') return {start:'9:00',end:'13:00',enterFrom:'8:15',enterUntil:'9:30',label:'主观题 9:00–13:00（240 分钟）'};
  if(STATE.track==='objective' && STATE.batch==='2') return {start:'9:00',end:'12:00',enterFrom:'8:15',enterUntil:'9:30',label:'第 2 批次 · 试卷一 9:00–12:00 · 入场窗口 8:15–9:30'};
  return {start:'9:00',end:'12:00',enterFrom:'8:15',enterUntil:'9:30',label:'试卷一 9:00–12:00 · 入场窗口 8:15–9:30（开考前 45 分钟至开考后 30 分钟）'};
}
function isLateEntrySimulation(){
  /* 仅 --selftest-late-entry 打开：模拟开考后 30 分钟后迟到入场 */
  try{ return String(location.search).indexOf('lateEntry=1')>=0 || !!window.FAKAO_LATE_ENTRY; }catch(e){ return false; }
}
function admissionWindow(){
  /* 默认锚定模拟开考时刻：用户点入口即处于可入场窗口内，不受本机墙上时钟影响 */
  if(isLateEntrySimulation()) return {blocked:true, enterFrom:null, enterUntil:null};
  return {blocked:false};
}
var LATE_WARN_PENDING=false;
function checkLateEntryBlock(){
  var w=admissionWindow();
  if(STATE.modeType==='exam' && w.blocked){
    modal('禁止入场','按《国家统一法律职业资格考试应试规则》第五条：考试开始三十分钟后，应试人员不得进入考场（当前为迟到场景自检：模拟开考后 30 分钟以上）。','<button class="btn primary" onclick="closeModal()">返回候考</button>');
    return true;
  }
  /* 练习模式：放行，但提示要等 showPage 之后再弹（showPage 会 clearToast） */
  if(w.blocked) LATE_WARN_PENDING=true;
  return false;
}
function renderArrivalWindow(){
  var el=$id('arrival-window-note'); if(!el) return;
  var t=simulatedSessionTimes(STATE.track);
  var bm=batchMeta(STATE.batch);
  var head=(STATE.track==='subjective') ? '主观题模拟（10 月 18 日）' : ('客观题模拟 · '+bm.label+'（'+bm.date+'）');
  el.innerHTML='本场模拟时间轴：<b>'+head+'</b><br>'+escHtml(t.label)+'；下午场试卷二 14:30–17:30（入场窗口 13:45–15:00）。<br><span class="small">模拟器已自动进入可入场时段，点任一入口即开始；不受本机时间影响。</span>';
}
function openTrack(track, e){
  if(e && e.preventDefault) e.preventDefault();
  if(checkLateEntryBlock()) return;
  STATE.track = (track==='subjective') ? 'subjective' : 'objective';
  safeStoreSet('fakao_track', STATE.track);
  if(STATE.track==='objective'){
    STATE.batch = safeStoreGet('fakao_batch','1');
    var sel=$id('login-batch'); if(sel) sel.value=(String(STATE.batch)==='2'?'2':'1');
  }
  applyTrackUI();
  if(typeof showRecoveryIfNeeded==='function'){
    if(window.fakaoDesktop && window.fakaoDesktop.loadDraft){
      window.fakaoDesktop.loadDraft().then(function(d){ showRecoveryIfNeeded(d); });
    } else { showRecoveryIfNeeded(); }
  }
  showPage('page-login');
  if(LATE_WARN_PENDING){ LATE_WARN_PENDING=false; toast('提示：迟到场景自检——全真模式此时禁止入场，练习模式已提示并放行。', 'warn', 4000); }
}
function applyTrackUI(){
  renderArrivalWindow();
  var subj=STATE.track==='subjective';
  var t=$id('login-title'); if(t) t.textContent = subj ? '考生登录（主观题模拟 · 单独一场）' : '考生登录（客观题模拟）';
  var n=$id('login-track-note'); if(n) n.textContent = subj ? '主观题为另一天单独一场（10 月 18 日 9:00–13:00，240 分钟），仅客观题成绩合格人员可参加；本模拟器为练习入口，不校验成绩。' : '进入答题系统后，请根据提示输入准考证号和身份证号，点击「登录」按钮进入系统等待界面。';
  var row=$id('login-batch-row'); if(row) row.style.display = subj ? 'none' : 'block';
  var fix=$id('login-batch-fixed'); if(fix) fix.style.display = subj ? 'block' : 'none';
  applyBatchInfo();
}
$id('arrival-batch').addEventListener('change', function(){ STATE.batch=this.value==='2'?'2':'1'; safeStoreSet('fakao_batch', STATE.batch); applyBatchInfo(); renderArrivalWindow(); });
$id('start-objective').addEventListener('click', function(e){ openTrack('objective', e); });
$id('start-subjective').addEventListener('click', function(e){ openTrack('subjective', e); });
$id('to-select').addEventListener('click', function(e){ e.preventDefault(); if(STATE.modeType==='practice') openSubjectSelect(); });
$id('back-to-arrival').addEventListener('click', function(e){ e.preventDefault(); showPage('page-arrival'); });
$id('to-history').addEventListener('click', function(e){ e.preventDefault(); openRecords(); });
function toggleHistory(){
  var box=$id('arrival-history');
  if(box.style.display==='none'){ box.style.display='block'; renderHistory(); } else { box.style.display='none'; }
}

function getRecords(){
  var arr=[];
  arr = safeStoreJson('fakao_records', []);
  if(window.fakaoDesktop && window.fakaoDesktop.loadRecordsSync){
    try{ var disk=window.fakaoDesktop.loadRecordsSync(); if(Array.isArray(disk)) arr=disk; }catch(e){}
  }
  return Array.isArray(arr)?arr:[];
}
function saveRecord(rec){
  try{
    var recs=getRecords();
    recs.unshift(rec); if(recs.length>300) recs=recs.slice(0,300);
    safeStoreSet('fakao_records', JSON.stringify(recs));
  }catch(e){}
  try{ if(window.fakaoDesktop && window.fakaoDesktop.saveRecord) window.fakaoDesktop.saveRecord(rec); }catch(e){}
}
function openRecords(){
  if(STATE.modeType!=='practice') return; /* 全真模拟模式不开放成绩记录与练习统计 */
  showPage('page-records');
  renderRecords();
}
/* ================= 成绩记录：三组归并 + 旧记录满分折算 ================= */
function normalizeGroupKey(r){
  var k=String(r.paperKey||r.paper||'');
  if(r && (r.drill || k==='wrongbook' || k.indexOf('drill')===0 || /^专项|^错题/.test(String(r.paper||'')))) return 'drill';
  if(k==='obj1' || /试卷一/.test(k)) return 'obj1';
  if(k==='obj2' || /试卷二/.test(k)) return 'obj2';
  if(k==='subj' || /主观题/.test(k) || r.mode==='subjective') return 'subj';
  var m=String(r.paper||'').match(/试卷([一二12])/);
  if(m) return (m[1]==='一'||m[1]==='1')?'obj1':'obj2';
  return 'other';
}
function normalizedTotal(r){
  var g=normalizeGroupKey(r);
  if(g==='drill') return Number(r.total)||0;
  var isSubj=g==='subj';
  return isSubj?180:150;
}
function normalizedScore(r){
  if(normalizeGroupKey(r)==='drill') return Number(r.score)||0;
  var isSubj=normalizeGroupKey(r)==='subj';
  var oldTotal=Number(r.total)||0, official=Number(r.officialTotal)||0;
  var score=Number(r.score)||0;
  if(isSubj){
    // 旧版主观题按作答/题数记录：按作答率折算为 180 分制
    if(official===180 && oldTotal>0 && oldTotal!==180) return Math.round(score/oldTotal*180);
    if(oldTotal>0 && oldTotal<=5 && score<=oldTotal) return Math.round(score/oldTotal*180);
    return score;
  }
  // 客观题统一按 150 分制显示（旧记录满分 134 等按比例折算并四舍五入）
  var base=official>0?official:oldTotal;
  if(base>0 && base!==150) return Math.round(score/base*150);
  return score;
}
function getGroupMeta(key){
  if(key==='obj1') return {title:'试卷一', total:150, subj:false};
  if(key==='obj2') return {title:'试卷二', total:150, subj:false};
  if(key==='subj') return {title:'主观题', total:180, subj:true};
  if(key==='drill') return {title:'专项练习 / 错题重练', total:null, subj:false};
  return {title:'其他记录', total:150, subj:false};
}
function recordTotalOf(r){
  var m=getGroupMeta(normalizeGroupKey(r));
  if(m.total) return m.total;
  return Number(r.total)||Number(r.officialTotal)||0;
}
function recordScoreOf(r){
  return normalizeGroupKey(r)==='drill' ? (Number(r.score)||0) : normalizedScore(r);
}
function renderRecords(){
  var recs=getRecords();
  var box=$id('records-box');
  var stats=$id('practice-stats');
  if(stats){ try{ stats.innerHTML = (typeof renderPracticeStats==='function') ? renderPracticeStats(recs) : ''; }catch(e){ stats.innerHTML=''; } }
  if(!recs.length){ box.innerHTML='<div class="tip">暂无成绩记录。完成一次模拟考试或专项练习后，这里会按试卷一 / 试卷二 / 主观题 / 专项练习分组记录。</div>'; return; }
  var order=['obj1','obj2','subj','drill'], groups={};
  recs.forEach(function(r){ var k=normalizeGroupKey(r); (groups[k]=groups[k]||[]).push(r); });
  var keys=order.filter(function(k){return groups[k];});
  Object.keys(groups).forEach(function(k){ if(keys.indexOf(k)<0) keys.push(k); });
  var html='<div class="tip">按「试卷一 / 试卷二 / 主观题 / 专项练习」分组；完整试卷与主观题记录统一按官方满分折算显示（客观题 150 分、主观题 180 分）；专项练习按当次实际满分显示；旧记录（缺学科字段等）照常显示。</div>';
  keys.forEach(function(k){
    var list=groups[k], meta=getGroupMeta(k);
    html+='<div class="section-title">'+escHtml(meta.title)+'（共 '+list.length+' 次记录'+(meta.total?' · 满分 '+meta.total+' 分':'')+'）</div>';
    html+='<table class="history-table"><tr><th style="width:24%">时间</th><th style="width:20%">'+(meta.subj?'折算得分（不自动评分）':'得分')+'</th><th style="width:18%">用时</th><th style="width:18%">未答</th><th style="width:20%">'+(meta.subj?'作答率':'正确率')+'</th></tr>';
    list.forEach(function(r){
      var mm=Math.floor((r.elapsed||0)/60), ss=(r.elapsed||0)%60;
      var sc=recordScoreOf(r), tot=recordTotalOf(r);
      var rate=(r.rate!=null)?r.rate:(tot>0?Math.round(sc/tot*100):0);
      html+='<tr><td>'+escHtml(r.time)+'</td><td>'+sc+' / '+tot+'</td><td>'+mm+' 分 '+ss+' 秒</td><td>'+(r.unanswered||0)+' 题</td><td>'+rate+'%</td></tr>';
    });
    html+='</table>';
  });
  box.innerHTML=html;
}
function renderHistory(){
  var recs = safeStoreJson('fakao_records', []);
  if(!recs.length){ $id('history-box').innerHTML='暂无记录'; return; }
  var h='<table class="history-table"><tr><th>时间</th><th>科目</th><th>得分（折算）</th><th>正确率</th><th>已答</th></tr>';
  recs.slice(0,30).forEach(function(r){
    var meta=getGroupMeta(normalizeGroupKey(r));
    h+='<tr><td>'+escHtml(r.time)+'</td><td>'+escHtml(meta.title)+'</td><td>'+recordScoreOf(r)+'/'+recordTotalOf(r)+'</td><td>'+(r.rate||0)+'%</td><td>'+(r.answered||0)+'/'+r.count+'</td></tr>';
  });
  h+='</table>';
  $id('history-box').innerHTML=h;
}
function isValidIdCard(s){
  if(!/^[0-9]{17}[0-9X]$/.test(s)) return false;
  var w=[7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2], sum=0;
  for(var i=0;i<17;i++) sum+=Number(s[i])*w[i];
  var codes='10X98765432';
  return codes[sum%11]===s[17];
}
/* v2.6.0 示例账号：准考证号 8 位（12345678）；身份证号 110101199001010015 —— 110101（地址码）19900101（出生日期）001（顺序码）+ 校验位 5（GB 11643-1999 加权模 11 算得） */
var SAMPLE_ACCOUNT={zh:'12345678', sfz:'110101199001010015'};
function validateLogin(zh, sfz){
  var z = String(zh||'').trim(), s = String(sfz||'').trim().toUpperCase();
  if(!/^[0-9]{8,18}$/.test(z)) return '准考证号应为 8–18 位数字，请按纸质准考证输入。';
  if(!isValidIdCard(s)) return '身份证号应为 18 位有效居民身份证号（第 18 位校验码须正确），请核对后重新输入。';
  return '';
}
$id('fill-sample').addEventListener('click', function(e){
  e.preventDefault();
  $id('login-zh').value=SAMPLE_ACCOUNT.zh;
  $id('login-sfz').value=SAMPLE_ACCOUNT.sfz;
  $id('login-err').classList.add('hide');
  $id('login-err').textContent='';
  toast('已填入示例账号：准考证号 '+SAMPLE_ACCOUNT.zh+' / 身份证号 '+SAMPLE_ACCOUNT.sfz+'，可直接点「登录」。', null, 2600);
  try{ $id('do-login').focus(); }catch(e){}
});
$id('records-clear').addEventListener('click', function(){
  modal('清空本机记录','将清空本机保存的全部模拟成绩记录，且不可恢复。是否继续？',
    '<button class="btn" onclick="closeModal()">取消</button> <button class="btn primary" onclick="closeModal();(function(){try{localStorage.removeItem(\'fakao_records\');}catch(e){}if(window.fakaoDesktop&&window.fakaoDesktop.clearRecords)window.fakaoDesktop.clearRecords();renderRecords();})()">确认清空</button>');
});
$id('do-login').addEventListener('click', function(e){
  e.preventDefault();
  var zh=$id('login-zh').value.trim(), sfz=$id('login-sfz').value.trim();
  var err=validateLogin(zh, sfz);
  if(!err){
    $id('login-err').classList.add('hide');
    STATE.cand.name='张三'; STATE.cand.zh=zh; STATE.cand.sfz=sfz.toUpperCase();
    if(STATE.track==='objective'){
      var bs=$id('login-batch'); if(bs) STATE.batch=String(bs.value)==='2'?'2':'1';
      safeStoreSet('fakao_batch', STATE.batch);
    }
    applyBatchInfo();
    if(checkLateEntryBlock()) return;
    openWaiting();
  } else {
    $id('login-err').classList.remove('hide');
    $id('login-err').textContent = err;
  }
});
$id('login-zh').addEventListener('input', function(){ this.value=this.value.replace(/[^0-9]/g,''); });
$id('login-sfz').addEventListener('input', function(){ this.value=this.value.replace(/[^0-9xX]/g,'').toUpperCase(); });
/* 模式切换：默认全真模拟，练习复盘才开放成绩记录与解析 */
function applyModeUI(){
  var exam = STATE.modeType==='exam';
  $id('mode-exam').className = exam?'btn primary':'btn';
  $id('mode-practice').className = exam?'btn':'btn primary';
  $id('mode-note').textContent = exam?'全真模拟：交卷后不显示答案与成绩；练习复盘：交卷后显示解析与成绩记录。':'练习复盘模式：交卷后显示逐题解析与成绩记录，供考后复盘使用。';
  var h=$id('to-history'); if(h) h.style.display = exam?'none':'inline-block';
  var ts=$id('to-select'); if(ts) ts.style.display = exam?'none':'inline-block';
  var dd=$id('to-drill'); if(dd) dd.style.display = exam?'none':'inline-block';
  var wb=$id('to-wrongbook'); if(wb) wb.style.display = exam?'none':'inline-block';
  var rec=$id('review-records'); if(rec) rec.style.display = exam?'none':'inline-block';
  var rRetry=$id('review-retry'); if(rRetry) rRetry.textContent = exam?'结束本场':'再模拟一次';
  if(typeof setReviewNotice==='function' && $id('page-review').classList.contains('active')) setReviewNotice();
}
$id('mode-exam').onclick=function(){ STATE.modeType='exam'; safeStoreSet('fakao_mode_type','exam'); applyModeUI(); };
$id('mode-practice').onclick=function(){ STATE.modeType='practice'; safeStoreSet('fakao_mode_type','practice'); applyModeUI(); };

function openWaiting(){
  showPage('page-waiting');
  $id('wait-name').textContent=STATE.cand.name;
  $id('wait-sfz').textContent=STATE.cand.sfz;
  $id('wait-zh').textContent=STATE.cand.zh;
  var bm=batchMeta(STATE.batch);
  $id('wait-batch').textContent = (STATE.track==='subjective') ? '不适用（单独一场）' : bm.label;
  $id('wait-date').textContent = (STATE.track==='subjective') ? '10 月 18 日 9:00–13:00' : (bm.date+'（上午 9:00–12:00 试卷一；下午 14:30–17:30 试卷二）');
  $id('wait-school').textContent=STATE.cand.school;
  $id('wait-room').textContent=STATE.cand.room;
  $id('wait-seat').textContent=STATE.cand.seatNo;
  $id('agree-check').checked=false;
  $id('enter-exam').disabled=true;
  $id('agree-check').onchange=function(){ $id('enter-exam').disabled=!this.checked; };
  qsa('#page-waiting button[data-tab]').forEach(function(btn){
    btn.onclick=function(){
      qsa('#page-waiting .tab-panel').forEach(function(t){ t.classList.add('hide'); });
      $id('tab-'+btn.dataset.tab).classList.remove('hide');
      qsa('#page-waiting button[data-tab]').forEach(function(b){ b.classList.remove('primary'); });
      btn.classList.add('primary');
    };
  });
  $id('wait-back').onclick=function(){ showPage('page-arrival'); };
  $id('enter-exam').onclick=function(){
    if(STATE.track==='subjective'){ clearDraft(); startPaper('subj'); }
    else { clearDraft(); startPaper('obj1'); }
  };
}

/* ================= 签到照片 ================= */
function showPhoto(){
  var c=STATE.cand;
  modal('考生信息与签到照片',
    '<div style="display:flex;gap:14px;align-items:center"><div class="photo large">签到照片<br>'+escHtml(c.name)+'</div>'+
    '<div><div>姓名：'+escHtml(c.name)+'</div><div>身份证号：'+escHtml(c.sfz)+'</div><div>准考证号：'+escHtml(c.zh)+'</div><div>考试批次：'+escHtml(STATE.track==='subjective'?'不适用（单独一场）':batchMeta(STATE.batch).label+'（'+batchMeta(STATE.batch).date+'）')+'</div><div>考点名称：'+escHtml(c.school)+'　考场名称：'+escHtml(c.room)+'　座位号：'+escHtml(c.seatNo)+'</div></div></div>'+
    '<div class="small" style="margin-top:8px">（示例照片位，点击可获取最新签到照片）</div>',
    '<button class="btn primary" onclick="closeModal()">关闭</button>');
}
$id('wait-photo').onclick=showPhoto;

/* ================= 科目选择 ================= */
function openSubjectSelect(){
  showPage('page-subject-select');
  var box=$id('paper-list'); box.innerHTML='';
  (DATA.papers||[]).forEach(function(p){
    var b=document.createElement('button');
    b.className='btn primary'; b.style.width='100%'; b.style.textAlign='left';
    var cntTxt = (p.officialCount && p.questions.length>p.officialCount) ? ('整卷 '+p.officialCount+' 题（题库 '+p.questions.length+' 题）') : (p.questions.length+' 题');
    b.innerHTML=escHtml(p.name)+'<br><span class="small" style="color:#dbe6f5">'+escHtml(p.desc||'')+' · 考试时间 '+p.minutes+' 分钟 · '+cntTxt+'</span>';
    b.onclick=function(){ startPaper(p.key); };
    box.appendChild(b);
  });
  $id('import-msg').textContent=''; $id('import-msg').className='small';
  $id('do-import').disabled=true;
}
$id('import-back').onclick=function(){ showPage('page-arrival'); };

/* ================= 启动考试 ================= */
function findPaper(key){ for(var i=0;i<(DATA.papers||[]).length;i++){ if(DATA.papers[i].key===key) return DATA.papers[i]; } return null; }
/* 整卷抽样：题库超出 100 题时，按官方结构（单选 50 + 多选 35 + 不定项 15）随机抽 100 题组成一份整卷 */
function batchSortSeed(){
  /* 按批次分半抽取：第 1 批次取各题型前半池，第 2 批次取后半池，重合度接近 0（官方两批次卷不同） */
  return (String(STATE.batch)==='2'?2:1);
}
function seededShuffle(arr, seed){
  var s=seed>>>0, a=arr.slice();
  for(var i=a.length-1;i>0;i--){ s=(Math.imul(s,1664525)+1013904223)>>>0; var j=s%(i+1); var t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
function randomSample(arr, n, rnd){
  var a=arr.slice(), out=[], r=(typeof rnd==='function')?rnd:Math.random;
  while(out.length<n && a.length){ var i=Math.floor(r()*a.length); out.push(a.splice(i,1)[0]); }
  return out;
}
function pickFromPool(pool, needN, key, batch){
  var ordered=seededShuffle(pool, key);
  var N=ordered.length;
  if(N<=needN) return ordered.slice(0,needN);
  var slack=Math.max(3, Math.min(N-needN, Math.round(needN*0.08)));
  var m=Math.min(N, needN+slack);
  var batchPool=(String(batch)==='2') ? ordered.slice(N-m) : ordered.slice(0, m);
  return randomSample(batchPool, needN);
}
function pickExamQuestions(p){
  if(!p || p.type!=='objective' || !p.officialCount || !p.questions || p.questions.length<=p.officialCount) return null;
  /* v2.5.0 优先抽真题回忆版：
     每个题型先在「真题池」里按批次池随机抽（同 v2.4.0 的池内随机：第 1 批次取排序后前 m、第 2 批次取后 m，再 Math.random）；
     真题不够 needN 时，剩余名额用「示例题池」按同一规则补位。 */
  var need={single:50,multi:35,indef:15}, picked=[];
  ['single','multi','indef'].forEach(function(tp){
    var realPool=[], exPool=[];
    p.questions.forEach(function(q){ if(q && q.type===tp){ if(q.kind==='真题回忆版') realPool.push(q); else exPool.push(q); } });
    var needN=need[tp];
    var key=(String(p.key||'')==='obj2'?97531:12345) ^ (tp==='single'?11:(tp==='multi'?23:37));
    var realTake=Math.min(needN, realPool.length);
    if(realTake>0) picked=picked.concat(pickFromPool(realPool, realTake, key, STATE.batch));
    var rest=needN-realTake;
    if(rest>0 && exPool.length) picked=picked.concat(pickFromPool(exPool, rest, key ^ 0x5bd1e995, STATE.batch));
  });
  return picked;
}
/* v2.6.0 选作题判定：slot=opt-admin/opt-business（真题），兼容旧示例题 T13 行政法 / T15 商法 */
function optSide(q){ if(!q) return null; if(q.slot==='opt-admin'||q.id==='T13') return 'admin'; if(q.slot==='opt-business'||q.id==='T15') return 'business'; return null; }
function isOptQ(q){ return !!optSide(q); }
function paperHasOpt(qs){ var a=false,b=false; (qs||[]).forEach(function(q){ var s=optSide(q); if(s==='admin') a=true; if(s==='business') b=true; }); return a&&b; }
function pickSubjQuestions(p){
  if(!p || p.type!=='subjective' || !p.officialCount || !p.questions || p.questions.length<=p.officialCount) return null;
  /* v2.8.0 主观题优先抽真题回忆版（2018-2025 年，共 45 道）：
     1) 先按年份随机出卷：组内完整（论述 1 + 案例 3 + 选做行政法/商法各 1）的年份权重更高，题目少的年份权重低；
     2) 该年份缺位（论述 / 案例 / 选做）时，优先用「其他年份同题型真题」补，每题各自标注年份与来源；
     3) 实在没有其他年份同题型真题时，才用示例题库补位（按「示例题（非真题）」如实标注）；
     4) 完全没有真题时回退原示例题库结构（案例 3 + 文书 1 + T13/T15 选做）。 */
  var all=p.questions||[];
  var real=all.filter(function(q){ return q && q.kind==='真题回忆版' && q.year; });
  var samples=all.filter(function(q){ return q && q.kind!=='真题回忆版'; });
  function pickSample(pred, used){
    var pool=samples.filter(function(q){ return pred(q) && used.indexOf(q.id)<0; });
    return pool.length? pool[Math.floor(Math.random()*pool.length)] : null;
  }
  if(real.length){
    var byYear={};
    real.forEach(function(q){ (byYear[q.year]=byYear[q.year]||[]).push(q); });
    var years=Object.keys(byYear).sort();
    var weights=years.map(function(y){
      var g=byYear[y];
      var es=g.filter(function(q){return q.slot==='essay';}).length;
      var cs=g.filter(function(q){return q.slot==='case';}).length;
      var oa=g.filter(function(q){return q.slot==='opt-admin';}).length;
      var ob=g.filter(function(q){return q.slot==='opt-business';}).length;
      if(es>=1 && cs>=3 && oa>=1 && ob>=1) return 3;
      return Math.max(1, Math.min(2, Math.floor(g.length/3)));
    });
    var total=weights.reduce(function(a,b){ return a+b; },0);
    var rv=Math.random()*total, acc=0, y=years[0];
    for(var i=0;i<years.length;i++){ acc+=weights[i]; if(rv<=acc){ y=years[i]; break; } }
    var g=byYear[y], used=[];
    function takeLocal(slot){
      var c=g.filter(function(q){ return q.slot===slot && used.indexOf(q.id)<0; });
      if(!c.length) return null;
      var q=c[Math.floor(Math.random()*c.length)]; used.push(q.id); return q;
    }
    function takeOther(slot){
      var pool=real.filter(function(q){ return q.slot===slot && used.indexOf(q.id)<0; });
      if(!pool.length) return null;
      var q=pool[Math.floor(Math.random()*pool.length)]; used.push(q.id); return q;
    }
    function fill(slot, samplePred){
      var q=takeLocal(slot);
      if(!q) q=takeOther(slot);
      if(!q) q=pickSample(samplePred, used);
      if(q) used.push(q.id);
      return q;
    }
    var essay=fill('essay', function(q){ return q.type==='essay'; });
    var cases=[];
    for(var k=0;k<3;k++){
      var c=fill('case', function(q){ return q.type==='case' && q.id!=='T13' && q.id!=='T15'; });
      if(c) cases.push(c);
    }
    var oa=fill('opt-admin', function(q){ return q.id==='T13'; });
    var ob=fill('opt-business', function(q){ return q.id==='T15'; });
    var picked=[essay].concat(cases);
    if(oa) picked.push(oa);
    if(ob) picked.push(ob);
    picked=picked.filter(Boolean);
    if(picked.length>=4) return picked;
  }
  var pool=p.questions.slice();
  function takeType(tp,n){ var r=[]; for(var i=0;i<pool.length && r.length<n;i++){ if(pool[i].type===tp && !isOptQ(pool[i])){ r.push(pool[i]); pool.splice(i,1); i--; } } return r; }
  var optAdmin=pool.filter(function(q){return optSide(q)==='admin';})[0];
  var optBiz=pool.filter(function(q){return optSide(q)==='business';})[0];
  var picked2=[].concat(takeType('case',3), takeType('doc',1));
  if(optAdmin) picked2.push(optAdmin);
  if(optBiz) picked2.push(optBiz);
  return picked2;
}function makeRunPaper(p, qs){ var o={}; Object.keys(p).forEach(function(k){ o[k]=p[k]; }); o.questions=qs; o.bankCount=(p.questions||[]).length; return o; }
function startPaper(key, opts){
  var p = key==='__imported' ? STATE.importedPaper : (key==='__drill' ? STATE.customPaper : findPaper(key));
  if(!p) return;
  if(p.type==='subjective'){ STATE.track='subjective'; } else if(p.key==='obj1'||p.key==='obj2'){ STATE.track='objective'; }
  if(p.type==='objective' && p.officialCount && p.questions && p.questions.length>p.officialCount){
    var _sampled=pickExamQuestions(p); if(_sampled && _sampled.length) p=makeRunPaper(p, _sampled);
  } else if(p.type==='subjective' && !(opts && opts.drill) && p.officialCount && p.questions && p.questions.length>p.officialCount){
    var _subSampled=pickSubjQuestions(p); if(_subSampled && _subSampled.length) p=makeRunPaper(p, _subSampled);
  }
  STATE.drill = !!(opts && opts.drill);
  STATE.drillType = (opts && opts.drillType) || (STATE.drill?'paper':null);
  STATE.drillSubject = (opts && opts.drillSubject) || null;
  STATE.paper=p; STATE.paperKey=p.key; STATE.mode = (p.type==='subjective') ? 'subjective' : 'objective';
  STATE.durationSec = p.minutes*60;
  STATE.startAt=Date.now(); STATE.endAt=STATE.startAt+STATE.durationSec*1000;
  STATE.timerId=null; STATE.tenMinShown=false; STATE.autoSubmitted=false; STATE.submitStep=0;
  STATE.answers={}; STATE.marked={}; STATE.subjAnswers={}; STATE.currentIdx=0; STATE.optChoice=null; STATE.skipOpt=false; STATE.allowEarlySubmit=false;
  STATE.leaveTipShown=false; STATE.draftTipShown=false; STATE.warn15Shown=false; STATE.warn5Shown=false;
  if(typeof reportExamState==='function') reportExamState(true);
  var savedFont=parseInt(safeStoreGet('fakao_font_size','15'),10); if(savedFont>=13&&savedFont<=21){ STATE.fontSize=savedFont; document.documentElement.style.setProperty('--fs', savedFont+'px'); }
  if(typeof saveDraft==='function') saveDraft();
  if(STATE.mode==='objective') startObjectiveExam(); else startSubjectiveExam();
}
function startObjectiveExam(){
  var p=STATE.paper;
  $id('obj-subject').textContent = p.name;
  $id('obj-cand-name').textContent=STATE.cand.name;
  $id('obj-cand-sfz').textContent=STATE.cand.sfz;
  $id('obj-cand-zh').textContent=STATE.cand.zh;
  var _bm=batchMeta(STATE.batch);
  /* 标题栏按官方仅显示姓名/身份证号/准考证号/照片，批次不写入考生信息栏 */
  $id('obj-paper-info').innerHTML = paperHtml(p);
  $id('obj-photo').onclick=showPhoto;
  $id('obj-header').classList.remove('collapsed');
  $id('obj-collapse').textContent='收起标题栏';
  var showNav = safeStoreGet('fakao_obj_qnav', '1');
  var nav=$id('obj-qnav');
  nav.classList.toggle('collapsed', showNav==='0');
  $id('obj-qnav-toggle').textContent = showNav==='0'?'展开题号':'收起题号';
  stopTimer(); renderObjective(); startObjTimer(); showPage('page-objective');
  if(!STATE.draftTipShown){ STATE.draftTipShown=true; toast('监考员提示：考试用笔与草稿纸已统一发放，草稿纸每人限量发放、用完不补，请在草稿纸上填写考点名称、姓名和准考证号。考场全程监控录像；考试机或鼠标、键盘、显示器、输入法出现异常，请立即举手报告，由监考人员或技术人员处理并按规定补时，切勿自行重启计算机。'); }
}
function startSubjectiveExam(){
  var p=STATE.paper;
  $id('subj-subject').textContent = p.name;
  $id('subj-cand-name').textContent=STATE.cand.name;
  $id('subj-cand-sfz').textContent=STATE.cand.sfz;
  $id('subj-cand-zh').textContent=STATE.cand.zh;
  $id('subj-paper-info').innerHTML = paperHtml(p);
  $id('subj-photo').onclick=showPhoto;
  $id('subj-header').classList.remove('collapsed');
  $id('subj-collapse').textContent='收起标题栏';
  stopTimer(); renderSubjectiveList(); renderSubjectiveCurrent(); startSubjTimer(); showPage('page-subjective');
  if(!STATE.draftTipShown){ STATE.draftTipShown=true; toast('监考员提示：考试用笔与草稿纸已统一发放，草稿纸每人限量发放、用完不补。考场全程监控录像；考试机或鼠标、键盘、显示器、输入法出现异常，请立即举手报告，由监考人员或技术人员处理并按规定补时，切勿自行重启计算机。'); }
}

/* ================= 客观题渲染 ================= */
function renderObjective(){
  var qlist=$id('obj-qlist'); qlist.innerHTML='';
  STATE.paper.questions.forEach(function(q,i){
    var btn=document.createElement('button');
    btn.type='button'; btn.className='qnum';
    btn.innerHTML=String(i+1);
    btn.title='第'+(i+1)+'题'+(isAnswered(q.id)?'（已作答）':'（未作答）')+(STATE.marked[q.id]?'（已标记）':'');
    btn.onclick=function(){ STATE.currentIdx=i; renderObjectiveCurrent(); renderQlistStates(); if(typeof saveDraft==='function') saveDraft(); };
    qlist.appendChild(btn);
  });
  renderObjectiveCurrent();
  renderQlistStates();
}
function renderObjectiveCurrent(){
  var area=$id('obj-qarea');
  var q=STATE.paper.questions[STATE.currentIdx];
  if(!q){ area.innerHTML='<div class="small">暂无题目</div>'; return; }
  var marked=!!STATE.marked[q.id];
  var ans=STATE.answers[q.id]||{sel:[]};
  var html='<div class="q-tag">'+escHtml(q.subject)+'</div><span class="q-nonreal'+(q.kind==='真题回忆版'?' q-real':'')+'">'+escHtml(qKindLabel(q))+'</span>'+
    '<div class="choice-mode">'+(q.type==='single'?'单项选择题（点击选项前按钮选择，再点可撤销）':(q.type==='multi'?'多项选择题（可点击多个选项前按钮，再点可逐项撤销）':'不定项选择题（可点击一个或多个选项前按钮，再点可逐项撤销）'))+'　本小题 '+escHtml(q.points||1)+' 分</div>'+
    '<div class="q-stem">'+escHtml(q.stem)+'</div><div class="options">';
  q.options.forEach(function(opt,oi){
    var letter=String.fromCharCode(65+oi);
    var sel=ans.sel.indexOf(letter)>=0;
    html+='<div class="option '+(q.type==='single'?'single':'multi')+(sel?' selected':'')+'" data-letter="'+letter+'" onclick="toggleOption(\''+q.id+'\',\''+letter+'\')">'+
      '<span class="chk'+(sel?' selected':'')+'"></span><b style="display:inline-block;min-width:16px">'+letter+'.</b> '+escHtml(opt)+'</div>';
  });
  html+='</div>';
  area.innerHTML=html;
  updateObjProgress();
  qsa('#obj-qlist .qnum').forEach(function(c,i){ c.classList.toggle('active', i===STATE.currentIdx); });
  $id('obj-mark').textContent = marked ? '取消标记' : '标记本题';
}
function toggleOption(qid,letter){
  var q=null;
  for(var i=0;i<STATE.paper.questions.length;i++){ if(STATE.paper.questions[i].id===qid) q=STATE.paper.questions[i]; }
  if(!q) return;
  if(!STATE.answers[qid]) STATE.answers[qid]={sel:[]};
  var sel=STATE.answers[qid].sel, i=sel.indexOf(letter);
  if(q.type==='single'){ STATE.answers[qid].sel = (i>=0) ? [] : [letter]; }
  else { if(i>=0) sel.splice(i,1); else sel.push(letter); }
  renderObjectiveCurrent(); renderQlistStates(); if(typeof saveDraft==='function') saveDraft();
}
function renderQlistStates(){
  qsa('#obj-qlist .qnum').forEach(function(c,i){
    var q=STATE.paper.questions[i];
    var ans=isAnswered(q.id), mk=!!STATE.marked[q.id];
    c.classList.toggle('answered', ans);
    c.classList.toggle('unans', !ans);
    c.classList.toggle('marked', mk);
    c.innerHTML=String(i+1);
    c.title='第'+(i+1)+'题'+(ans?'（已作答）':'（未作答）')+(mk?'（已标记）':'');
  });
}
function toggleMark(qid){
  STATE.marked[qid]=!STATE.marked[qid];
  renderObjectiveCurrent(); renderQlistStates(); if(typeof saveDraft==='function') saveDraft();
}
function isAnswered(qid){ var a=STATE.answers[qid]; return !!(a && a.sel && a.sel.length>0); }
function answeredCount(){ return STATE.paper.questions.filter(function(q){ return isAnswered(q.id); }).length; }
function updateObjProgress(){ $id('obj-progress').textContent='已答 '+answeredCount()+' / '+STATE.paper.questions.length; }
$id('obj-prev').addEventListener('click',function(){ if(STATE.currentIdx>0){ STATE.currentIdx--; renderObjectiveCurrent(); renderQlistStates(); if(typeof saveDraft==='function') saveDraft(); } });
$id('obj-next').addEventListener('click',function(){ if(STATE.currentIdx<STATE.paper.questions.length-1){ STATE.currentIdx++; renderObjectiveCurrent(); renderQlistStates(); if(typeof saveDraft==='function') saveDraft(); } });
$id('obj-mark').addEventListener('click',function(){ var q=STATE.paper.questions[STATE.currentIdx]; if(q) toggleMark(q.id); });
$id('obj-qnav-toggle').addEventListener('click',function(){
  var nav=$id('obj-qnav'); nav.classList.toggle('collapsed');
  this.textContent = nav.classList.contains('collapsed')?'题号':'收起题号';
  safeStoreSet('fakao_obj_qnav', nav.classList.contains('collapsed')?'0':'1');
});
$id('obj-collapse').addEventListener('click',function(){
  var h=$id('obj-header'); h.classList.toggle('collapsed');
  $id('obj-collapse').textContent = h.classList.contains('collapsed')?'展开标题栏':'收起标题栏';
});
$id('obj-submit').addEventListener('click',function(){ handleSubmit(); });
