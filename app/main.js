'use strict';
const { app, BrowserWindow, Menu, dialog, session, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
/* ========== P0 崩溃防护：所有落盘路径先校验、再降级、绝不抛出 ========== */
var LOG_FILE = null;
function logError(tag, err){
  try {
    var line = new Date().toISOString() + ' [' + tag + '] ' + (err && err.stack ? err.stack : String(err)) + '\n';
    var d = dataDir ? dataDir() : null;
    if (safeStr(d)) {
      if (!LOG_FILE) LOG_FILE = path.join(d, '运行日志.txt');
      fs.appendFileSync(LOG_FILE, line, 'utf8');
    }
  } catch (e) {}
  try { console.error('[' + tag + ']', err && err.stack || err); } catch (e) {}
}
process.on('uncaughtException', (err) => { logError('FATAL-GUARD', err); });
process.on('unhandledRejection', (err) => { logError('REJECT-GUARD', err); });
function safeStr(v){ return (typeof v === 'string' && v.length > 0) ? v : null; }
function fallbackDir(){ try { return path.dirname(process.execPath); } catch (e) { return __dirname; } }
function writableDir(){ var cands=[]; try { var u=app.getPath('userData'); if(safeStr(u)) cands.push(u); } catch(e){} try { var e1=path.join(path.dirname(process.execPath),'data'); if(safeStr(e1)) cands.push(e1); } catch(e){} try { if(safeStr(__dirname)) cands.push(__dirname); } catch(e){} for(var i=0;i<cands.length;i++){ try{ fs.mkdirSync(cands[i],{recursive:true}); fs.accessSync(cands[i],fs.constants.W_OK); return cands[i]; }catch(e){} } return null; }
function safeJsonRead(p,fb){ if(!safeStr(p)) return fb; try{ return JSON.parse(fs.readFileSync(p,'utf8')); }catch(e){ return fb; } }
function safeJsonWrite(p,o){ if(!safeStr(p)) return false; try{ var d=path.dirname(p); if(safeStr(d)) fs.mkdirSync(d,{recursive:true}); fs.writeFileSync(p,JSON.stringify(o,null,1),'utf8'); return true; }catch(e){ return false; } }
function safeRemove(p){ if(!safeStr(p)) return false; try{ if(fs.existsSync(p)){ fs.unlinkSync(p); return true; } }catch(e){} return false; }
var DATA_DIR=null;
function dataDir(){ if(DATA_DIR) return DATA_DIR; DATA_DIR=writableDir(); return DATA_DIR; }
function dataFile(name){ try{ var d=dataDir(); if(!safeStr(d)||!safeStr(name)) return null; return path.join(d,name); }catch(e){ return null; } }
let win = null;
let examActive = false;
/* 用户数据目录：优先 %APPDATA%\\法考全真机考模拟器；若该路径被文件占用/只读，则降级到 exe 同级 data\\，避免用户目录异常时启动报错或弹窗 */
try {
  var _udCands = [path.join(app.getPath('appData'), '法考全真机考模拟器'), path.join(path.dirname(process.execPath), 'data')];
  for (var _ui = 0; _ui < _udCands.length; _ui++) {
    try {
      var _c = _udCands[_ui]; var _st = null;
      try { _st = fs.statSync(_c); } catch (_e) { if (_e.code !== 'ENOENT') continue; }
      if (_st && !_st.isDirectory()) continue;
      fs.mkdirSync(_c, { recursive: true }); fs.accessSync(_c, fs.constants.W_OK);
      app.setPath('userData', _c); break;
    } catch (_e2) {}
  }
} catch (e) {}
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) { app.quit(); }
else { app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); }
function recordsPath(){ return dataFile('成绩记录.json'); }
function createWindow () {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 1024, minHeight: 640, show: false, fullscreen: true, autoHideMenuBar: true, backgroundColor: '#f5f5f5', title: '法考全真机考模拟器', icon: path.join(__dirname, 'build', 'icon.ico'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, spellcheck: false, devTools: false } });
  Menu.setApplicationMenu(null); win.setMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => { win.show(); win.focus(); });
  const tIdx = process.argv.indexOf('--selftest-timers');
  if (tIdx >= 0) { const outDir = process.argv[tIdx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>runTimerAudit(outDir), 600); }); }
  const eIdx = process.argv.indexOf('--edgeprobe');
  if (eIdx >= 0) { const outDir=process.argv[eIdx+1]; win.webContents.once('did-finish-load', () => { setTimeout(()=>runEdgeProbe(outDir), 600); }); }
  const wIdx = process.argv.indexOf('--walkthrough');
  if (wIdx >= 0) { const outDir=process.argv[wIdx+1], demo=process.argv[wIdx+2]; win.webContents.once('did-finish-load', () => { setTimeout(()=>runWalkthrough(outDir), 600); }); }
  const pickProbeIdx = process.argv.indexOf('--probe-pick');
  if (pickProbeIdx >= 0) { win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ win.webContents.executeJavaScript("(function(){var q=window.EXAM_DATA.papers.find(function(p){return p.key==='subj'});var s=pickSubjQuestions(q);return {total:q.questions.length,picked:s.map(function(x){return x.id+':'+x.subject+':'+x.type}),vis:(function(){STATE.paper=Object.assign({},q,{questions:s});return visibleSubjQs().length})()};})()",true).then(r=>{ require('fs').writeFileSync('D:/Users/huawei/.minimax/bunny/spaces/法考全真模拟器调研-dde64f0a-cdae-49a3-856f-9c7416e3e615/artifacts/2fbe2384-法考全真机考模拟器/tests/pick.json',JSON.stringify(r,null,1)); app.quit(); }); }catch(err){ logError('PROBE-PICK', err); } }, 900); }); }
  const hpIdx = process.argv.indexOf('--header-probe');
  if (hpIdx >= 0) { win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runHeaderProbe(); }catch(err){ logError('HEADER-PROBE', err); } }, 900); }); }
  const leIdx = process.argv.indexOf('--selftest-late-entry');
  if (leIdx >= 0) { const outDir = process.argv[leIdx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runLateEntryProbe(outDir); }catch(err){ logError('LATE-ENTRY', err); } }, 900); }); }
  const w4Idx = process.argv.indexOf('--walkthrough4');
  if (w4Idx >= 0) { const outDir = process.argv[w4Idx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runWalkthrough4(outDir); }catch(err){ logError('WALKTHROUGH4', err); } }, 900); }); }
  const w3Idx = process.argv.indexOf('--walkthrough3');
  if (w3Idx >= 0) { const outDir = process.argv[w3Idx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runWalkthrough3(outDir); }catch(err){ logError('WALKTHROUGH3', err); } }, 900); }); }
  const w2Idx = process.argv.indexOf('--walkthrough2');
  if (w2Idx >= 0) { const outDir = process.argv[w2Idx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runWalkthrough2(outDir); }catch(err){ logError('WALKTHROUGH2', err); } }, 900); }); }
  const reIdx = process.argv.indexOf('--selftest-resilience');
  if (reIdx >= 0) { const outDir = process.argv[reIdx+1] || dataDir(); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runResilienceProbe(outDir); }catch(err){ logError('RESILIENCE', err); } }, 900); }); }
  const ppIdx = process.argv.indexOf('--selftest-practice');
  if (ppIdx >= 0) { const outDir = process.argv[ppIdx+1] || path.join(path.dirname(process.execPath), 'practice-audit'); win.webContents.once('did-finish-load', () => { setTimeout(()=>{ try{ runPracticeAudit(outDir); }catch(err){ logError('PRACTICE-AUDIT', err); } }, 900); }); }
  const impIdx = process.argv.indexOf('--selftest-import');
  if (impIdx >= 0) { const outDir=process.argv[impIdx+1], demo=process.argv[impIdx+2]; win.webContents.once('did-finish-load', () => { setTimeout(()=>runImportAudit(outDir,demo), 600); }); }
  const stIdx = process.argv.indexOf('--selftest');
  if (stIdx >= 0) { const outDir = process.argv[stIdx+1] || path.join(path.dirname(process.execPath), 'selftest-shots'); win.webContents.once('did-finish-load', () => { logLine(outDir, 'did-finish-load'); setTimeout(()=>{ try{ logLine(outDir,'ST called'); runSelftestV21(outDir); }catch(err){ logLine(outDir,'ST throw '+err.message); } }, 800); }); win.webContents.on('console-message', (e, level, message, line, sourceId) => { if(level>=2) logLine(outDir, 'CONSOLE['+level+'] '+message+' @'+sourceId+':'+line); }); win.webContents.on('render-process-gone', (e, details) => { logLine(outDir, 'RENDER-GONE '+JSON.stringify(details)); }); }
  win.on('close', (e) => { if (examActive) { e.preventDefault(); dialog.showMessageBox(win, { type: 'warning', buttons: ['返回考试', '确认退出'], defaultId: 0, cancelId: 0, title: '考试尚未结束', message: '考试正在进行中，不能退出。', detail: '考试时间为不可中断的连续过程。如确需退出（例如遇到异常情况），请点击「确认退出」，本次作答将不予保存。' }).then((r) => { if (r.response === 1) { examActive = false; win.destroy(); app.quit(); } }); } });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.webContents.on('will-attach-webview', (e) => { e.preventDefault(); });
  // 禁用右键菜单中的开发者入口，但保留作答区复制粘贴
  win.webContents.on('context-menu', (e, params) => {
    if (params && params.isEditable) return;
    e.preventDefault();
  });
  // 渲染进程崩溃兜底：给出友好提示页，不弹系统错误框、不留白屏
  win.webContents.on('render-process-gone', (e, details) => {
    logError('RENDER-GONE', details);
    try {
      if (win && !win.isDestroyed()) {
        win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>考试程序异常</title>' +
          '<style>body{font-family:SimSun,Arial,sans-serif;background:#f5f5f5;color:#1a1a1a;padding:40px}' +
          '.card{background:#fff;border:1px solid #b7b7b7;padding:24px;max-width:640px;margin:0 auto}' +
          'h1{font-size:20px;margin:0 0 12px}.btn{padding:6px 16px;border:1px solid #8a8a8a;background:#e8e8e8;cursor:pointer}</style></head>' +
          '<body><div class="card"><h1>考试程序出现异常</h1>' +
          '<p>当前页面已停止响应，如有未交卷作答，程序已按题自动保存在本机，请重新启动程序并点击「进入登录」恢复考试。</p>' +
          '<p class="small">如反复出现，请联系考务技术人员。</p>' +
          '<button class="btn" onclick="location.reload()">重新载入</button></div></body></html>'
        ));
      }
    } catch (err) { logError('RENDER-GONE-UI', err); }
  });
  win.webContents.on('crashed', () => { logError('RENDER-CRASHED', 'renderer process crashed'); });

  win.webContents.on('before-input-event', (e, input) => { const k=(input.key||'').toLowerCase(); const ctrl=input.control||input.meta; const block = input.key==='Process'||input.key==='Unidentified' ? false : k==='f12'||(ctrl&&['r','p','w','t','n','+','-','='].indexOf(k)>=0)||(ctrl&&input.shift&&['i','j','c'].indexOf(k)>=0)||k==='printscreen'||(ctrl&&k==='s')||k==='escape'||k==='f11'||(input.alt&&k==='enter'); if(block) e.preventDefault(); });
  win.webContents.on('did-finish-load', () => { try{ win.webContents.setVisualZoomLevelLimits(1,1); }catch(e){} win.webContents.insertCSS('html,body{-webkit-user-select:none;user-select:none;} textarea,input{-webkit-user-select:text;user-select:text;} img{-webkit-user-drag:none;}'); });
}

/* 导入实操自检（仅 --selftest-import 参数启用） */
function runImportAudit(outDir, demo){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'import.log'),s+'\n','utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  const shot=async(n)=>{try{const img=await win.webContents.capturePage();fs.writeFileSync(path.join(outDir,n+'.png'),img.toPNG());fileLog('shot '+n)}catch(e){}};
  (async()=>{
    await sleep(700);
    await js("document.getElementById('envcheck-go').click()"); await sleep(200);
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    await js("document.getElementById('to-select').click()"); await sleep(300);
    fileLog('select-page '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,papers:document.querySelectorAll('#paper-list button').length})")));
    const makeFile=(txt,name)=>"(function(){var f=new File(["+JSON.stringify(txt)+"],"+JSON.stringify(name)+",{type:'application/json'});var dt=new DataTransfer();dt.items.add(f);var el=document.getElementById('import-file');Object.defineProperty(el,'files',{value:dt.files,configurable:true});el.dispatchEvent(new Event('change',{bubbles:true}));})()";
    await js(makeFile('[{\"a\":1}]','bad.json')); await sleep(300);
    fileLog('BAD-FORMAT '+await js("document.getElementById('import-msg').textContent"));
    await shot('G6-导入格式错误提示');
    await js(makeFile('','empty.json')); await sleep(300);
    fileLog('EMPTY-FILE '+await js("document.getElementById('import-msg').textContent"));
    await shot('G6-导入空文件提示');
    let demoText=''; try{ demoText=fs.readFileSync(demo,'utf8'); }catch(e){}
    await js(makeFile(demoText,'示例导入题库.json')); await sleep(400);
    fileLog('GOOD-FORMAT '+await js("document.getElementById('import-msg').textContent"));
    await shot('G6-导入成功提示');
    await js("document.getElementById('do-import').click()"); await sleep(500);
    fileLog('IMPORTED-EXAM '+JSON.stringify(await js("({paper:STATE.paper.name,count:STATE.paper.questions.length,first:STATE.paper.questions[0].stem.slice(0,30),tag:STATE.paper.questions[0].tag})")));
    await shot('G6-导入题开始考试');
    fileLog('IMPORT DONE'); app.quit();
  })().catch(e=>{fileLog('IMPORT ERROR '+e.message);app.quit();});
}



/* 边界压测（仅 --edgeprobe 参数启用） */
function runEdgeProbe(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const log=s=>{ try{ fs.appendFileSync(path.join(outDir,'edge.log'),s+'\n','utf8'); }catch(e){} };
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const js=c=>win.webContents.executeJavaScript(c,true);
  const shot=async n=>{try{const img=await win.webContents.capturePage();fs.writeFileSync(path.join(outDir,n+'.png'),img.toPNG());}catch(e){}};
  (async()=>{
    await sleep(800);
    // 1) 800x600 分辨率环境自检红字提示
    try{ win.setFullScreen(false); win.setSize(800,600); }catch(e){}
    await sleep(300);
    const env800=await js("({rows:document.querySelectorAll('#envcheck-table tr').length,text:document.getElementById('envcheck-table').textContent,warn:document.getElementById('envcheck-warn').textContent,visible:!document.getElementById('envcheck-warn').classList.contains('hide')})");
    log('RES-800x600 '+JSON.stringify(env800));
    await shot('I6-800x600环境自检红字');
    try{ win.setSize(1024,768); }catch(e){}
    await js("document.getElementById('envcheck-go').click()"); await sleep(150);
    await js("document.getElementById('to-login').click()"); await sleep(150);
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(200);
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(200);
    const makeFile=(txt,name)=>"(function(){var f=new File(["+JSON.stringify(txt)+"],"+JSON.stringify(name)+",{type:'application/json'});var dt=new DataTransfer();dt.items.add(f);var el=document.getElementById('import-file');Object.defineProperty(el,'files',{value:dt.files,configurable:true});el.dispatchEvent(new Event('change',{bubbles:true}));})()";
    // 2) 0题导入
    await js(makeFile('[]','zero.json')); await sleep(250);
    log('IMPORT-0 '+await js("document.getElementById('import-msg').textContent"));
    // 3) 1000题导入性能
    const big=[];for(let i=0;i<1000;i++)big.push({id:'B'+i,type:'single',subject:'民法',stem:'测试第'+i+'题：关于民法基本原则，下列说法正确的是（ ）。',options:['A项','B项','C项','D项'],answer:['A'],analysis:'《民法典》第四条：民事主体在民事活动中的法律地位一律平等。',points:1});
    const t0=Date.now();
    await js(makeFile(JSON.stringify(big),'big1000.json')); await sleep(400);
    log('IMPORT-1000 ms='+(Date.now()-t0)+' msg='+await js("document.getElementById('import-msg').textContent"));
    // 4) 2000字超长题干 + 缺字段
    await js(makeFile(JSON.stringify([{stem:'甲'.repeat(2500),options:['A','B'],answer:['A']},{options:['A','B']}]),'mixed.json')); await sleep(400);
    log('IMPORT-MIXED '+await js("document.getElementById('import-msg').textContent")+' firstStemLen='+await js("(pendingImport&&pendingImport[0]&&pendingImport[0].stem.length)||0"));
    // 5) 草稿损坏 JSON / 超大 / 异版本
    await js("localStorage.setItem('fakao_exam_draft','{broken json')");
    log('DRAFT-BROKEN '+JSON.stringify(await js("readDraftLocal()")));
    await js("localStorage.setItem('fakao_exam_draft',JSON.stringify({version:'0.0.1',paperKey:'obj1',endAt:Date.now()+3600000}))");
    log('DRAFT-OLDVER '+JSON.stringify(await js("readDraftLocal()"))+' afterClear='+await js("localStorage.getItem('fakao_exam_draft')"));
    await js("localStorage.setItem('fakao_exam_draft',JSON.stringify({version:'1.3.2',paperKey:'obj1',endAt:Date.now()+3600000,answers:{'x':{sel:['A']}}}))");
    log('DRAFT-VALID '+JSON.stringify(await js("readDraftLocal()")));
    // 6) 500条成绩记录 + 清空
    const recs=[];for(let i=0;i<500;i++)recs.push({time:'2026/12/25',paper:'客观题 · 试卷一',paperKey:'obj1',mode:'objective',score:1,total:150,rate:1,answered:2,count:100,unanswered:98,elapsed:5});
    await js("localStorage.setItem('fakao_records',JSON.stringify("+JSON.stringify(recs)+"))");
    await js("document.getElementById('mode-practice').click();document.getElementById('to-history').click()"); await sleep(300);
    const t1=Date.now();
    await js("document.getElementById('records-back').click();document.getElementById('to-history').click()"); await sleep(100);
    log('RECORDS-500 openMs='+(Date.now()-t1)+' rows='+await js("document.querySelectorAll('#records-box tr').length")+' verticalScroll='+await js("document.getElementById('page-records').scrollHeight>document.getElementById('page-records').clientHeight"));
    await shot('I6-500条成绩记录');
    await js("document.getElementById('records-clear').click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    log('RECORDS-CLEARED local='+await js("localStorage.getItem('fakao_records')")+' disk='+JSON.stringify(await js("window.fakaoDesktop.loadRecords()")));
    log('EDGE DONE'); app.quit();
  })().catch(e=>{log('EDGE ERROR '+e.message);app.quit();});
}

/* 真实考生走查（仅 --walkthrough 参数启用） */
function runWalkthrough(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const log=s=>{ try{ fs.appendFileSync(path.join(outDir,'walkthrough.log'),s+'\n','utf8'); }catch(e){} };
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const js=c=>win.webContents.executeJavaScript(c,true);
  let step=0;
  const shot=async n=>{try{const img=await win.webContents.capturePage();fs.writeFileSync(path.join(outDir,String(++step).padStart(2,'0')+'-'+n+'.png'),img.toPNG());log('shot '+n)}catch(e){log('shot-fail '+n+' '+e.message)}};
  (async()=>{
    await sleep(900);
    log('STEP1 envcheck rows='+await js("document.querySelectorAll('#envcheck-table tr').length")+' active='+await js("document.querySelector('.page.active').id"));
    await shot('01-环境自检');
    await js("document.getElementById('envcheck-go').click()"); await sleep(200);
    log('STEP2 候考模式按钮='+await js("document.getElementById('to-history').style.display"));
    await shot('02-候考页');
    await js("document.getElementById('to-login').click()"); await sleep(200);
    await js("document.getElementById('login-zh').value='123';document.getElementById('login-sfz').value='123';document.getElementById('do-login').click()"); await sleep(200);
    log('STEP3 登录错误提示='+await js("document.getElementById('login-err').textContent"));
    await shot('03-登录报错');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    log('STEP4 系统等待按钮禁用='+await js("document.getElementById('enter-exam').disabled"));
    await shot('04-系统等待');
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(200);
    await shot('05-科目选择');
    await js("document.querySelectorAll('#paper-list button')[0].click()"); await sleep(500);
    log('STEP5 试卷一 active='+await js("document.querySelector('.page.active').id")+' qnav='+await js("document.getElementById('obj-qnav').className"));
    await shot('06-试卷一展开题号');
    await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(200);
    await shot('07-试卷一折叠题号');
    await js("document.getElementById('obj-font-up').click();document.getElementById('obj-font-up').click()"); await sleep(150);
    log('FONT-UP '+await js("getComputedStyle(document.documentElement).getPropertyValue('--fs')"));
    await shot('08-字体放大');
    await js("document.getElementById('obj-font-down').click();document.getElementById('obj-font-reset').click()"); await sleep(150);
    for(let i=0;i<20;i++){
      await js("STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates()"); await sleep(40);
      let pick=i<10?[0]:(i%2?[0,1]:[0,1,2]);
      for(const idx of pick) await js("document.querySelectorAll('#obj-qarea .option')["+idx+"].click()");
      if(i===3||i===12||i===18) await js("document.getElementById('obj-mark').click()");
      if(i===9) await shot('09-第10题标记后');
    }
    log('STEP6 做20题 已答='+await js("document.getElementById('obj-progress').textContent")+' 标记='+await js("Object.keys(STATE.marked).length"));
    await js("document.querySelectorAll('#obj-qlist .qnum')[49].click()"); await sleep(120);
    await shot('10-跳到第50题');
    await js("document.querySelectorAll('#obj-qlist .qnum')[0].click()"); await sleep(120);
    await js("window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))"); await sleep(200);
    log('STEP7 切屏计数='+await js("localStorage.getItem('fakao_focus_switches')")+' toast='+await js("document.getElementById('toast-wrap').textContent"));
    await shot('11-切屏提醒');
    await js("document.getElementById('obj-submit').click()"); await sleep(200);
    log('STEP8 交卷1='+await js("document.getElementById('modal-title').textContent+' | '+document.getElementById('modal-body').textContent"));
    await shot('12-交卷提示');
    await js("document.getElementById('modal-actions').querySelector('button').click()"); await sleep(200);
    await js("document.getElementById('obj-submit').click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    log('STEP9 确认1='+await js("document.getElementById('modal-title').textContent"));
    await shot('13-交卷确认1');
    await js("document.getElementById('modal-actions').querySelector('button').click()"); await sleep(150);
    await js("document.getElementById('obj-submit').click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(400);
    await js("document.getElementById('next-paper-modal').classList.remove('open')");
    await shot('14-试卷一交卷页');
    await js("document.getElementById('next-paper-go').click()"); await sleep(300);
    await shot('15-场间等待');
    await js("document.getElementById('interval-skip').click()"); await sleep(500);
    log('STEP10 试卷二 active='+await js("STATE.paperKey"));
    for(let i=0;i<10;i++){ await js("STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates()"); await sleep(40); await js("document.querySelectorAll('#obj-qarea .option')[0].click()"); }
    await shot('16-试卷二第10题');
    await js("document.getElementById('obj-submit').click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(400);
    await js("document.getElementById('next-paper-go').click()"); await sleep(500);
    log('STEP11 主观题 active='+await js("STATE.paperKey"));
    const long='本案中，甲虽无处分权，但乙受让时不知情，支付了合理对价并已受领交付，符合《民法典》第三百一十一条规定的善意取得构成要件，应依法取得该字画所有权。甲对丙造成的损失，应由甲承担违约或侵权责任。乙向甲主张权利时，可基于买卖合同请求承担违约责任，也可在符合条件时主张不当得利返还。丙如认为其所有权受到侵害，应审查乙是否构成善意取得；若不构成，丙有权追回原物。综上，应重点围绕善意、合理价格、交付登记三项要件展开论证，并结合交易背景、价格合理性、占有状态与当事人认知综合判断。';
    await js("(function(){var ta=document.getElementById('subj-textarea');ta.value="+JSON.stringify(long)+";ta.dispatchEvent(new Event('input',{bubbles:true}));})()"); await sleep(200);
    await js("(function(){var ta=document.getElementById('subj-textarea');ta.focus();ta.setSelectionRange(0,40);document.execCommand('copy');ta.setSelectionRange(ta.value.length,ta.value.length);document.execCommand('paste');})()"); await sleep(200);
    log('STEP12 主观题字数='+await js("document.getElementById('subj-charcount').textContent")+' 实际长度='+await js("document.getElementById('subj-textarea').value.length"));
    await js("document.getElementById('law-filter').value='';document.getElementById('law-filter').dispatchEvent(new Event('change'));document.getElementById('law-keyword').value='善意取得';document.getElementById('law-search-btn').click()"); await sleep(300);
    log('STEP12B 法条命中='+await js("document.querySelectorAll('#law-results .law-item').length"));
    await js("(function(){var it=document.querySelectorAll('#law-results .law-item');if(it.length)it[0].click();})()"); await sleep(200);
    await shot('17-主观题作答与法条');
    await js("window.fakaoDesktop.saveDraft(Object.assign({},JSON.parse(localStorage.getItem('fakao_exam_draft')||'{}'),{endAt:Date.now()+3600*1000}))");
    log('STEP13 已保存主观题草稿');
    await js("document.getElementById('subj-submit').click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(400);
    await js("document.getElementById('next-paper-modal').classList.remove('open');document.getElementById('review-home').click();document.getElementById('mode-practice').click()"); await sleep(200);
    await shot('18-练习复盘模式');
    await js("document.getElementById('to-history').click()"); await sleep(300);
    await shot('19-成绩记录');
    log('WALKTHROUGH DONE');
    app.quit();
  })().catch(e=>{log('WALKTHROUGH ERROR '+e.message+' '+(e.stack||'').split('\n')[1]);app.quit();});
}

/* 时间提醒档位自检（仅 --selftest-timers 参数启用） */
function runTimerAudit(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'timer-probe.log'),s+'\n','utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  const shot=async(n)=>{try{const img=await win.webContents.capturePage();fs.writeFileSync(path.join(outDir,n+'.png'),img.toPNG());fileLog('shot '+n)}catch(e){}};
  (async()=>{ await sleep(800); await js("document.getElementById('start-objective').click()"); await sleep(250); await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(200); await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(600); await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(150); await js("STATE.endAt=Date.now()+890000;STATE.warn15Shown=false;STATE.warn5Shown=false;STATE.tenMinShown=false;STATE.leaveTipShown=true;startObjTimer()"); await sleep(250); fileLog('timer-15 '+JSON.stringify(await js("({shown:STATE.warn15Shown})"))); await shot('T1-15分钟提醒'); await js("STATE.endAt=Date.now()+590000;STATE.tenMinShown=false;STATE.warn5Shown=true;startObjTimer()"); await sleep(250); fileLog('timer-10 '+JSON.stringify(await js("({open:document.getElementById('timer-popup').classList.contains('open')})"))); await shot('T2-10分钟弹窗'); await js("document.getElementById('timer-popup-close').click()"); await sleep(150); await js("STATE.endAt=Date.now()+290000;STATE.warn5Shown=false;startObjTimer()"); await sleep(250); fileLog('timer-5 '+JSON.stringify(await js("({open:document.getElementById('timer-popup').classList.contains('open')})"))); await shot('T3-5分钟强提醒'); fileLog('TIMER AUDIT DONE'); app.quit(); })().catch(e=>{fileLog('TIMER AUDIT ERROR '+e.message);app.quit();});
}

/* ================= v1.4.0 练习复盘功能自检（仅 --selftest-practice 启用） ================= */
function runPracticeAudit(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir = dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'practice-audit.log'), s+'\n', 'utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let shotN=0;
  const shot=async(n)=>{ try{ shotN++; const img=await win.webContents.capturePage(); fs.writeFileSync(path.join(outDir,String(shotN).padStart(2,'0')+'-'+n+'.png'), img.toPNG()); fileLog('shot '+n); }catch(e){ fileLog('shot-fail '+n+' '+e.message); } };
  (async()=>{
    await sleep(900);
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(350);
    const act0=await js("document.querySelector('.page.active').id");
    if(act0==='page-envcheck'){ await js("document.getElementById('envcheck-go').click()"); await sleep(250); }
    await js("document.getElementById('mode-practice').click()"); await sleep(250);
    fileLog('entry-visible '+JSON.stringify(await js("({drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display})")));
    await shot('1024x768-候考页-专项练习入口');
    await js("document.getElementById('mode-exam').click()"); await sleep(200);
    fileLog('exam-hidden '+JSON.stringify(await js("({drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display})")));
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    await js("document.getElementById('to-drill').click()"); await sleep(300);
    fileLog('drill-page '+JSON.stringify(await js("({page:document.querySelector('.page.active').id,subjects:document.querySelectorAll('#drill-subject option').length,counts:[].slice.call(document.getElementById('drill-count').options).map(function(o){return o.value}).join(','),wrongDisabled:document.getElementById('drill-wrong').disabled})")));
    await shot('1024x768-专项练习页');
    fileLog('obj1-sample '+JSON.stringify(await js("(function(){var p=findPaper('obj1'); var s=pickExamQuestions(p); var t={}; s.forEach(function(q){t[q.type]=(t[q.type]||0)+1;}); var ids={}; s.forEach(function(q){ids[q.id]=1;}); return {bank:p.questions.length,count:s.length,types:t,unique:Object.keys(ids).length,pts:s.reduce(function(a,q){return a+(q.points||1);},0)};})()")));
    fileLog('obj2-sample '+JSON.stringify(await js("(function(){var p=findPaper('obj2'); var s=pickExamQuestions(p); var t={}; s.forEach(function(q){t[q.type]=(t[q.type]||0)+1;}); var ids={}; s.forEach(function(q){ids[q.id]=1;}); return {bank:p.questions.length,count:s.length,types:t,unique:Object.keys(ids).length,pts:s.reduce(function(a,q){return a+(q.points||1);},0)};})()")));
    fileLog('subj-sample '+JSON.stringify(await js("(function(){var p=findPaper('subj'); var s=pickSubjQuestions(p); var t={}; s.forEach(function(q){t[q.type]=(t[q.type]||0)+1;}); return {bank:p.questions.length,count:s.length,types:t};})()")));
    fileLog('laws '+JSON.stringify(await js("(function(){var L=(typeof LAWS_FULL!=='undefined'&&LAWS_FULL)||[]; var g={},a=0; L.forEach(function(l){var k=lawGroupOf(l.code); g[k]=(g[k]||0)+1; a+=(l.articles||[]).length;}); return {total:L.length,articles:a,groups:g,hint:document.getElementById('law-hint').textContent.slice(0,140)};})()")));
    await js("document.getElementById('drill-subject').value='民法';document.getElementById('drill-subject').onchange();"); await sleep(120);
    fileLog('drill-minfa '+await js("document.getElementById('drill-subject-info').textContent"));
    await shot('1024x768-专项练习-民法题量');
    await js("document.getElementById('drill-subject').value='刑法';document.getElementById('drill-subject').onchange();document.getElementById('drill-count').value='20';document.getElementById('drill-count').onchange();"); await sleep(120);
    fileLog('subject-info '+await js("document.getElementById('drill-subject-info').textContent"));
    await js("document.getElementById('drill-start-subject').click()"); await sleep(600);
    fileLog('subject-drill '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,name:STATE.paper.name,count:STATE.paper.questions.length,subjOk:STATE.paper.questions.every(function(q){return q.subject==='刑法'}),drill:STATE.drill,minutes:STATE.paper.minutes})")));
    await js("(function(){var qs=STATE.paper.questions; for(var i=0;i<qs.length;i++){ var q=qs[i]; var ans=q.answer||[]; if(i===0){ STATE.answers[q.id]={sel:ans.slice()}; } else { var pick='A'; if(ans.indexOf('A')>=0){ var ls=['A','B','C','D']; for(var k=0;k<ls.length;k++){ if(ans.indexOf(ls[k])<0){ pick=ls[k]; break; } } } STATE.answers[q.id]={sel:[pick]}; } } })()");
    await sleep(120);
    await js("document.getElementById('obj-submit').click()"); await sleep(280);
    fileLog('submit-modal '+await js("document.getElementById('modal-body').textContent"));
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(220);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(600);
    fileLog('practice-review '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,wrongInReview:document.querySelectorAll('#review-content .review-q.wrong').length,rightInReview:document.querySelectorAll('#review-content .review-q.right').length,nextModal:document.getElementById('next-paper-modal').classList.contains('open'),wrongbook:getWrongbook().length,rec:(function(){var r=getRecords()[0]||{};return {source:r.source,drill:r.drill,drillType:r.drillType,subject:r.subject,score:r.score,total:r.total,stats:(r.subjectStats||[]).length};})()})")));
    await shot('1024x768-练习复盘-解析页');
    await js("document.getElementById('review-home').click()"); await sleep(250);
    await js("document.getElementById('to-wrongbook').click()"); await sleep(300);
    fileLog('wrongbook '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,summary:document.getElementById('wrongbook-summary').textContent,hasAns:document.querySelector('#wrongbook-box .wrong-card').textContent.indexOf('正确答案')>=0,analysisEls:document.querySelectorAll('#wrongbook-box .analysis').length,removeBtns:document.querySelectorAll('#wrongbook-box .wc-remove').length})")));
    await shot('1024x768-错题本');
    await js("var b=document.querySelector('#wrongbook-box .wc-remove'); if(b) b.click();"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(300);
    fileLog('wrongbook-remove '+JSON.stringify(await js("({cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,saved:getWrongbook().length})")));
    await js("document.getElementById('wrongbook-close').click()"); await sleep(200);
    await js("(function(){var old={time:'2025/06/01 09:00:00',paper:'客观题 · 试卷一',paperKey:'obj1',mode:'objective',score:60,total:134,rate:45,answered:80,count:100,unanswered:20,elapsed:3600}; if(window.fakaoDesktop&&window.fakaoDesktop.saveRecord){ window.fakaoDesktop.saveRecord(old); } else { var a=safeStoreJson('fakao_records',[]); a.push(old); safeStoreSet('fakao_records', JSON.stringify(a)); } })()");
    await sleep(400);
    await js("document.getElementById('to-history').click()"); await sleep(450);
    fileLog('records-stats '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,stats:!!document.querySelector('#practice-stats .stats-panel'),statCount:document.querySelectorAll('#practice-stats .review-stat').length,bars:document.querySelectorAll('#practice-stats .stat-subject-row').length,points:document.querySelectorAll('#practice-stats svg.trend-svg circle').length,groups:document.querySelectorAll('#records-box .section-title').length,oldCompat:(document.getElementById('records-box').textContent.indexOf('试卷一')>=0)&&(document.getElementById('records-box').textContent.indexOf('/ 150')>=0),statText:(document.querySelector('#practice-stats .review-stat')||{}).textContent||''})")));
    await shot('1024x768-成绩记录-练习统计');
    await js("document.getElementById('records-back').click()"); await sleep(200);
    await js("document.getElementById('to-drill').click()"); await sleep(250);
    await js("document.getElementById('drill-wrong').click()"); await sleep(500);
    fileLog('wrong-drill '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,name:STATE.paper.name,count:STATE.paper.questions.length,drill:STATE.drill,drillType:STATE.drillType})")));
    await shot('1024x768-错题重练');
    await js("(function(){var qs=STATE.paper.questions; for(var i=0;i<qs.length;i++){ STATE.answers[qs[i].id]={sel:['A']}; } })()"); await sleep(120);
    await js("document.getElementById('obj-submit').click()"); await sleep(220);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('wrong-drill-submit '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,wrongbook:getWrongbook().length,rec:(function(){var r=getRecords()[0]||{};return {source:r.source,drill:r.drill,drillType:r.drillType,paper:r.paper,total:r.total};})()})")));
    await shot('1024x768-错题重练-交卷解析');
    await js("document.getElementById('review-home').click();document.getElementById('to-history').click();"); await sleep(450);
    fileLog('records-stats-2 '+JSON.stringify(await js("({points:document.querySelectorAll('#practice-stats svg.trend-svg circle').length,lines:document.querySelectorAll('#practice-stats svg.trend-svg polyline').length,count:(document.querySelector('#practice-stats .review-stat')||{}).textContent||''})")));
    await shot('1024x768-成绩记录-练习统计-两次趋势');
    await js("document.getElementById('records-back').click();document.getElementById('to-drill').click();"); await sleep(300);
    await js("document.getElementById('drill-subj').click();"); await sleep(450);
    fileLog('subj-drill '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,name:STATE.paper.name,count:STATE.paper.questions.length,drill:STATE.drill,minutes:STATE.paper.minutes})")));
    await js("(function(){var ta=document.getElementById('subj-textarea'); ta.value='练习专项：本案中乙符合善意取得构成要件，应认定取得所有权。'; ta.dispatchEvent(new Event('input',{bubbles:true})); saveCurrentSubj(); })()"); await sleep(150);
    await js("document.getElementById('subj-submit').click()"); await sleep(200);
    fileLog('subj-drill-modal '+await js("document.getElementById('modal-body').textContent.slice(0,120)"));
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    fileLog('subj-drill-submit '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,nextModal:document.getElementById('next-paper-modal').classList.contains('open'),title:document.getElementById('review-title').textContent,groups:(function(){var r=getRecords()[0]||{};return normalizeGroupKey(r)+'/'+r.source;})()})")));
    await shot('1024x768-只做主观题-练习复盘');
    await js("document.getElementById('review-home').click();document.getElementById('mode-exam').click();"); await sleep(250);
    fileLog('final-exam-hidden '+JSON.stringify(await js("({drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display,active:document.querySelector('.page.active').id})")));
    fileLog('PRACTICE AUDIT DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>{ fileLog('PRACTICE AUDIT ERROR '+e.message); setTimeout(function(){ try{ app.quit(); }catch(_){} }, 300); });
}
/* ================= v1.4.0 第二轮完整考生走查（仅 --walkthrough2 启用） ================= */
function runWalkthrough2(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'walkthrough2.log'), s+'\n', 'utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let shotN=0;
  const shot=async(n)=>{ try{ shotN++; const img=await win.webContents.capturePage(); fs.writeFileSync(path.join(outDir,String(shotN).padStart(2,'0')+'-'+n+'.png'), img.toPNG()); fileLog('shot '+n); }catch(e){ fileLog('shot-fail '+n+' '+e.message); } };
  (async()=>{
    await sleep(900);
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(350);
    const a0=await js("document.querySelector('.page.active').id"); fileLog('STEP0 首屏='+a0);
    if(a0==='page-envcheck'){ await shot('首次运行-环境自检'); await js("document.getElementById('envcheck-go').click()"); await sleep(250); }
    await js("document.getElementById('mode-practice').click()"); await sleep(250);
    fileLog('STEP1 候考页 '+JSON.stringify(await js("({ver:document.getElementById('app-version').textContent,modeNote:document.getElementById('mode-note').textContent,drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display,buttons:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'}).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('候考页-版本v1.4.0-练习入口');
    await js("document.getElementById('to-drill').click()"); await sleep(300);
    await shot('专项练习页');
    await js("document.getElementById('drill-subject').value='刑法';document.getElementById('drill-subject').onchange();document.getElementById('drill-count').value='20';document.getElementById('drill-count').onchange();"); await sleep(100);
    await js("document.getElementById('drill-start-subject').click()"); await sleep(550);
    fileLog('STEP2 学科专项 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,name:STATE.paper.name,count:STATE.paper.questions.length,minutes:STATE.paper.minutes,subjOk:STATE.paper.questions.every(function(q){return q.subject==='刑法'})})")));
    await shot('学科专项-刑法20题-开考');
    await js("(function(){var qs=STATE.paper.questions; for(var i=0;i<5;i++){ var q=qs[i]; var ans=(q.answer||[]).slice(); if(i<2){ STATE.answers[q.id]={sel:ans}; } else { var ls=['A','B','C','D'], pick='A'; if(ans.indexOf('A')>=0){ for(var k=0;k<ls.length;k++){ if(ans.indexOf(ls[k])<0){ pick=ls[k]; break; } } } STATE.answers[q.id]={sel:[pick]}; } } STATE.currentIdx=4; renderObjectiveCurrent(); renderQlistStates(); updateObjProgress(); })()");
    await sleep(150);
    fileLog('STEP3 作答5题 '+JSON.stringify(await js("({answered:answeredCount(),total:STATE.paper.questions.length,progress:document.getElementById('obj-progress').textContent})")));
    await shot('学科专项-作答5题');
    await js("document.getElementById('obj-submit').click()"); await sleep(250);
    fileLog('STEP4 交卷确认1 '+await js("document.getElementById('modal-body').textContent"));
    await shot('专项练习-交卷第一次确认');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await shot('专项练习-交卷第二次确认');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('STEP5 练习复盘 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,wrong:document.querySelectorAll('#review-content .review-q.wrong').length,right:document.querySelectorAll('#review-content .review-q.right').length,blank:document.querySelectorAll('#review-content .review-q.blank').length,wrongbook:getWrongbook().length,nextModal:document.getElementById('next-paper-modal').classList.contains('open')})")));
    await shot('练习复盘-解析与错题收录');
    await js("document.getElementById('review-home').click()"); await sleep(250);
    await js("document.getElementById('to-wrongbook').click()"); await sleep(300);
    fileLog('STEP6 错题本确认 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,summary:document.getElementById('wrongbook-summary').textContent})")));
    await shot('错题本-3题在');
    await js("document.getElementById('wrongbook-close').click()"); await sleep(200);
    await js("document.getElementById('to-drill').click()"); await sleep(250);
    fileLog('STEP7 专项页错题信息 '+await js("document.getElementById('drill-wrong-info').textContent"));
    await js("document.getElementById('drill-wrong').click()"); await sleep(500);
    fileLog('STEP7 错题重练开始 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,name:STATE.paper.name,count:STATE.paper.questions.length})")));
    await shot('错题重练-开考');
    await js("(function(){var qs=STATE.paper.questions; for(var i=0;i<2 && i<qs.length;i++){ STATE.answers[qs[i].id]={sel:['A']}; } STATE.currentIdx=1; renderObjectiveCurrent(); renderQlistStates(); updateObjProgress(); })()"); await sleep(120);
    await shot('错题重练-作答2题');
    await js("document.getElementById('obj-submit').click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    fileLog('STEP8 错题重练交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,wrongbook:getWrongbook().length,nextModal:document.getElementById('next-paper-modal').classList.contains('open')})")));
    await shot('错题重练-交卷解析');
    await js("document.getElementById('review-home').click()"); await sleep(200);
    await js("document.getElementById('mode-exam').click()"); await sleep(250);
    fileLog('STEP9 切全真 '+JSON.stringify(await js("({drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display,modeNote:document.getElementById('mode-note').textContent})")));
    await shot('切全真模式-练习入口消失');
    await js("document.getElementById('to-login').click()"); await sleep(300);
    await shot('登录页');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    await shot('系统等待界面');
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(250);
    await shot('科目选择页');
    await js("document.querySelectorAll('#paper-list button')[0].click()"); await sleep(500);
    await shot('试卷一-开考');
    await js("(function(){for(var i=0;i<10;i++){ STATE.currentIdx=i; renderObjectiveCurrent(); renderQlistStates(); var opts=document.querySelectorAll('#obj-qarea .option'); if(opts.length) opts[i%opts.length].click(); } })()"); await sleep(200);
    fileLog('STEP10 试卷一作答 '+await js("document.getElementById('obj-progress').textContent"));
    await shot('试卷一-作答10题');
    await js("document.getElementById('obj-submit').click()"); await sleep(220);
    await shot('试卷一-交卷第一次确认');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    fileLog('STEP11 试卷一交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,nextOpen:document.getElementById('next-paper-modal').classList.contains('open'),nextText:document.getElementById('next-paper-body').textContent})")));
    await shot('试卷一-交卷后');
    await js("document.getElementById('next-paper-go').click()"); await sleep(400);
    fileLog('STEP12 场间等待 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,left:document.getElementById('interval-timer').textContent,goDisabled:document.getElementById('interval-go').disabled})")));
    await shot('场间等待');
    await js("document.getElementById('interval-skip').click()"); await sleep(550);
    fileLog('STEP13 试卷二开始 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,subject:document.getElementById('obj-subject').textContent})")));
    await shot('试卷二-开考');
    await js("(function(){for(var i=0;i<5;i++){ STATE.currentIdx=i; renderObjectiveCurrent(); renderQlistStates(); var opts=document.querySelectorAll('#obj-qarea .option'); if(opts.length) opts[0].click(); } })()"); await sleep(150);
    await shot('试卷二-作答5题');
    await js("document.getElementById('obj-submit').click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    await shot('试卷二-交卷后');
    await js("document.getElementById('next-paper-go').click()"); await sleep(550);
    fileLog('STEP14 主观题开始 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,subject:document.getElementById('subj-subject').textContent,count:STATE.paper.questions.length})")));
    await shot('主观题-开考');
    const essay='本案中，甲未经权利人同意擅自处分案涉房屋，属于无权处分。乙在受让时对甲的处分权瑕疵并不知情，支付了合理对价，并已依法办理不动产变更登记，符合《民法典》第三百一十一条规定的善意取得构成要件，依法取得该房屋所有权。丙作为原权利人，其损失可向甲主张违约或侵权损害赔偿；如丙认为乙不构成善意取得，应就乙受让时的主观状态、交易价格是否合理、是否完成登记等事实承担举证责任。综合全案证据，应认定乙构成善意取得。';
    await js("(function(){var ta=document.getElementById('subj-textarea'); ta.value="+JSON.stringify(essay)+"; ta.dispatchEvent(new Event('input',{bubbles:true})); })()"); await sleep(250);
    fileLog('STEP15 主观题字数 '+await js("document.getElementById('subj-charcount').textContent")+' 实际='+await js("document.getElementById('subj-textarea').value.length"));
    await shot('主观题-作答约200字');
    await js("document.getElementById('subj-submit').click()"); await sleep(200);
    await shot('主观题-交卷第一次确认');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    fileLog('STEP16 主观题交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,nextOpen:document.getElementById('next-paper-modal').classList.contains('open')})")));
    await shot('主观题-交卷后整场结束');
    await js("document.getElementById('next-paper-end').click()"); await sleep(250);
    fileLog('STEP17 返回候考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,mode:STATE.modeType,examButtons:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'}).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('最终返回候考页-全真');
    fileLog('WALKTHROUGH2 DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>{ fileLog('WALKTHROUGH2 ERROR '+e.message+' '+(e.stack||'').slice(0,200)); setTimeout(function(){ try{ app.quit(); }catch(_){} }, 300); });
}
/* ================= v1.4.0 损坏数据韧性探针（仅 --selftest-resilience 启用） ================= */
function runResilienceProbe(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'resilience.log'), s+'\n', 'utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let shotN=0;
  const shot=async(n)=>{ try{ shotN++; const img=await win.webContents.capturePage(); fs.writeFileSync(path.join(outDir,String(shotN).padStart(2,'0')+'-'+n+'.png'), img.toPNG()); fileLog('shot '+n); }catch(e){ fileLog('shot-fail '+n+' '+e.message); } };
  (async()=>{
    await sleep(900);
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(300);
    const a=await js("document.querySelector('.page.active').id"); fileLog('start-page='+a);
    if(a==='page-envcheck'){ await js("document.getElementById('envcheck-go').click()"); await sleep(250); }
    // 坏场景：草稿 JSON 损坏 → 自动清空并按无草稿处理
    await js("document.getElementById('start-objective').click()"); await sleep(350);
    fileLog('draft-corrupt '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,recoveryOpen:document.getElementById('recovery-modal').classList.contains('open')})")));
    try { fileLog('draft-after '+JSON.stringify(await win.webContents.executeJavaScript("window.fakaoDesktop.loadDraft()",true))); } catch(e){ fileLog('draft-after-err '+e.message); }
    await shot('损坏草稿-自动清空-登录页');
    await js("document.getElementById('back-to-arrival').click()"); await sleep(200);
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    await js("document.getElementById('to-wrongbook').click()"); await sleep(350);
    fileLog('corrupt-wrongbook '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,boxText:document.getElementById('wrongbook-box').textContent.slice(0,90),summary:document.getElementById('wrongbook-summary').textContent,listLen:getWrongbook().length})")));
    await shot('错题本损坏JSON-空态提示');
    await js("document.getElementById('wrongbook-close').click()"); await sleep(150);
    await js("document.getElementById('to-drill').click()"); await sleep(250);
    fileLog('drill-page-after-corrupt '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,wrongDisabled:document.getElementById('drill-wrong').disabled,info:document.getElementById('drill-wrong-info').textContent.slice(0,60)})")));
    await shot('损坏错题本后-专项练习页正常');
    // 坏场景：800×600 低分屏 → 环境自检红字提示不崩
    await js("(function(){try{Object.defineProperty(window.screen,'width',{value:800,configurable:true});Object.defineProperty(window.screen,'height',{value:600,configurable:true});}catch(e){} runEnvCheck(); showPage('page-envcheck');})()"); await sleep(300);
    fileLog('lowres-800x600 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,warnVisible:!document.getElementById('envcheck-warn').classList.contains('hide'),warn:document.getElementById('envcheck-warn').textContent.slice(0,120),rows:document.querySelectorAll('#envcheck-table tr').length,goDisabled:document.getElementById('envcheck-go').disabled})")));
    await shot('800x600-低分屏红字提示');
    fileLog('RESILIENCE DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>{ fileLog('RESILIENCE ERROR '+e.message); setTimeout(function(){ try{ app.quit(); }catch(_){} }, 300); });
}
/* ================= v1.6.1 第三次完整考生走查（仅 --walkthrough3 启用） ================= */
function runWalkthrough3(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'walkthrough3.log'), s+'\n', 'utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let shotN=0;
  const shot=async(n)=>{ try{ shotN++; const img=await win.webContents.capturePage(); fs.writeFileSync(path.join(outDir,String(shotN).padStart(2,'0')+'-'+n+'.png'), img.toPNG()); fileLog('shot '+n); }catch(e){ fileLog('shot-fail '+n+' '+e.message); } };
  (async()=>{
    await sleep(900);
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(350);
    const a0=await js("document.querySelector('.page.active').id"); fileLog('STEP0 first='+a0);
    if(a0==='page-envcheck'){ await shot('首次运行-环境自检'); await js("document.getElementById('envcheck-go').click()"); await sleep(250); }
    fileLog('STEP1 候考页-默认全真 '+JSON.stringify(await js("({ver:document.getElementById('app-version').textContent,mode:STATE.modeType,drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,hist:getComputedStyle(document.getElementById('to-history')).display,visible:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'}).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('候考页-默认全真');
    await js("document.getElementById('to-login').click()"); await sleep(300);
    await shot('登录页');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    await shot('系统等待界面');
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(250);
    await shot('科目选择页');
    await js("document.querySelectorAll('#paper-list button')[0].click()"); await sleep(550);
    fileLog('STEP2 试卷一开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,subject:document.getElementById('obj-subject').textContent,count:STATE.paper.questions.length,newCount:STATE.paper.questions.filter(function(q){return /^N1/.test(q.id)}).length})")));
    await shot('试卷一-开考');
    const idx1=await js("(function(){var qs=STATE.paper.questions, idx=[]; for(var i=0;i<15 && i<qs.length;i++) idx.push(i); var ni=-1; for(var j=0;j<qs.length;j++){ if(/^N1/.test(qs[j].id)){ ni=j; break; } } if(ni>=0 && idx.indexOf(ni)<0) idx[14]=ni; return idx;})()");
    for(const i of idx1){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+ (i%4) +"%opts.length].click();})()");
      await sleep(40);
    }
    fileLog('STEP3 试卷一作答15题 '+JSON.stringify(await js("({progress:document.getElementById('obj-progress').textContent,newHit:STATE.paper.questions.filter(function(q){return /^N1/.test(q.id) && STATE.answers[q.id] && STATE.answers[q.id].sel.length}).map(function(q){return q.id}).join(',')})")));
    await shot('试卷一-作答15题');
    await js("document.getElementById('obj-submit').click()"); await sleep(250);
    fileLog('STEP4 试卷一交卷确认 '+await js("document.getElementById('modal-body').textContent"));
    await shot('试卷一-交卷确认1');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await shot('试卷一-交卷确认2');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('STEP5 试卷一交卷成功 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,nextOpen:document.getElementById('next-paper-modal').classList.contains('open')})")));
    await shot('试卷一-交卷成功');
    await js("document.getElementById('next-paper-go').click()"); await sleep(450);
    fileLog('STEP6 场间等待 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,left:document.getElementById('interval-timer').textContent,goDisabled:document.getElementById('interval-go').disabled})")));
    await shot('场间等待');
    await js("document.getElementById('interval-skip').click()"); await sleep(600);
    fileLog('STEP7 试卷二开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,subject:document.getElementById('obj-subject').textContent,newCount:STATE.paper.questions.filter(function(q){return /^N2/.test(q.id)}).length})")));
    await shot('试卷二-开考');
    for(let i=0;i<10;i++){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+ (i%4) +"%opts.length].click();})()");
      await sleep(35);
    }
    fileLog('STEP8 试卷二作答10题 '+JSON.stringify(await js("({progress:document.getElementById('obj-progress').textContent,newHit:STATE.paper.questions.filter(function(q){return /^N2/.test(q.id) && STATE.answers[q.id] && STATE.answers[q.id].sel.length}).map(function(q){return q.id}).join(',')})")));
    await shot('试卷二-作答10题');
    await js("document.getElementById('obj-submit').click()"); await sleep(220);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    await shot('试卷二-交卷成功');
    await js("document.getElementById('next-paper-go').click()"); await sleep(550);
    fileLog('STEP9 主观题开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,subject:document.getElementById('subj-subject').textContent,count:STATE.paper.questions.length,ids:STATE.paper.questions.map(function(q){return q.id}).join(',')})")));
    await shot('主观题-开考');
    const essay300='本案中，甲未经权利人同意擅自处分案涉房屋，构成无权处分。乙受让时对甲的处分权瑕疵并不知情，支付了合理对价，并已依法办理不动产变更登记，符合民法典第三百一十一条规定的善意取得构成要件，依法取得该房屋所有权。丙作为原权利人，其损失可向甲主张违约或者侵权损害赔偿；如丙认为乙不构成善意取得，应就乙受让时的主观状态、交易价格是否合理、是否完成登记等事实承担举证责任。人民法院应当结合交易背景、价款支付凭证、占有与登记状态、当事人认知能力等证据综合判断。综上，乙构成善意取得，丙的损失应向甲主张。乙取得所有权后，原权利人丙不得向乙主张返还原物，但可向无处分权人甲主张损害赔偿；甲与丙之间另有约定的，依照约定处理。当事人对是否构成善意取得发生争议的，应当依照民事诉讼法关于举证责任的规定，由主张不构成善意取得的一方就受让人明知或者应当知道处分人无处分权等事实承担举证责任。';
    await js("(function(){var ta=document.getElementById('subj-textarea'); ta.value="+JSON.stringify(essay300)+"; ta.dispatchEvent(new Event('input',{bubbles:true})); })()"); await sleep(250);
    fileLog('STEP10 主观题作答 '+await js("document.getElementById('subj-charcount').textContent")+' 实际='+await js("document.getElementById('subj-textarea').value.length"));
    await shot('主观题-作答300字');
    await js("document.getElementById('law-keyword').value='无理由退货';document.getElementById('law-search-btn').click()"); await sleep(250);
    fileLog('STEP11 查新法条 '+JSON.stringify(await js("({count:document.querySelectorAll('#law-results .law-item').length,first:(document.querySelector('#law-results .law-cite')||{}).textContent||'',hint:document.getElementById('law-hint').textContent.slice(0,60)})")));
    await js("var it=document.querySelector('#law-results .law-item'); if(it) it.click();"); await sleep(200);
    await shot('主观题-查新法条-无理由退货');
    await js("document.getElementById('subj-submit').click()"); await sleep(220);
    await shot('主观题-交卷确认1');
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('STEP12 主观题交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,nextOpen:document.getElementById('next-paper-modal').classList.contains('open'),nextText:document.getElementById('next-paper-body').textContent,buttons:[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('主观题-交卷成功-仅结束本场');
    await js("document.getElementById('next-paper-end').click()"); await sleep(250);
    fileLog('STEP13 全真结束回候考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,mode:STATE.modeType,visible:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'}).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('全真结束回候考');
    await js("document.getElementById('mode-practice').click()"); await sleep(250);
    fileLog('STEP14 切练习复盘 '+JSON.stringify(await js("({mode:STATE.modeType,drill:getComputedStyle(document.getElementById('to-drill')).display,wb:getComputedStyle(document.getElementById('to-wrongbook')).display,visible:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'}).map(function(b){return b.textContent.trim()}).join('/')})")));
    await shot('切练习复盘-练习入口出现');
    await js("document.getElementById('to-drill').click()"); await sleep(300);
    await js("document.getElementById('drill-subject').value='民法';document.getElementById('drill-subject').onchange();document.getElementById('drill-count').value='20';document.getElementById('drill-count').onchange();"); await sleep(120);
    fileLog('STEP15 专项页-民法 '+await js("document.getElementById('drill-subject-info').textContent"));
    await shot('专项练习页-民法题量');
    await js("document.getElementById('drill-start-subject').click()"); await sleep(600);
    fileLog('STEP16 民法专项开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,name:STATE.paper.name,count:STATE.paper.questions.length,subjOk:STATE.paper.questions.every(function(q){return q.subject==='民法'}),newCount:STATE.paper.questions.filter(function(q){return /^N2/.test(q.id)}).length})")));
    await shot('民法专项-开考');
    for(let i=0;i<5;i++){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+ (i%4) +"%opts.length].click();})()");
      await sleep(60);
    }
    await js("STATE.currentIdx=4;renderObjectiveCurrent();renderQlistStates();updateObjProgress();"); await sleep(100);
    fileLog('STEP17 民法专项作答5题 '+await js("document.getElementById('obj-progress').textContent"));
    await shot('民法专项-作答5题');
    await js("document.getElementById('obj-submit').click()"); await sleep(230);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('STEP18 民法专项复盘 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,wrong:document.querySelectorAll('#review-content .review-q.wrong').length,right:document.querySelectorAll('#review-content .review-q.right').length,blank:document.querySelectorAll('#review-content .review-q.blank').length,wrongbook:getWrongbook().length,nextOpen:document.getElementById('next-paper-modal').classList.contains('open')})")));
    await shot('民法专项-练习复盘解析');
    await js("document.getElementById('review-home').click()"); await sleep(250);
    await js("document.getElementById('to-wrongbook').click()"); await sleep(350);
    fileLog('STEP19 错题本 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,summary:document.getElementById('wrongbook-summary').textContent})")));
    await shot('错题本');
    await js("document.getElementById('wrongbook-close').click()"); await sleep(200);
    await js("document.getElementById('to-history').click()"); await sleep(450);
    fileLog('STEP20 成绩记录与统计 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,stats:!!document.querySelector('#practice-stats .stats-panel'),statText:(document.querySelector('#practice-stats .review-stat')||{}).textContent||'',bars:document.querySelectorAll('#practice-stats .stat-subject-row').length,points:document.querySelectorAll('#practice-stats svg.trend-svg circle').length,groups:document.querySelectorAll('#records-box .section-title').length})")));
    await shot('成绩记录-练习统计');
    fileLog('WALKTHROUGH3 DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>{ fileLog('WALKTHROUGH3 ERROR '+e.message+' '+(e.stack||'').slice(0,200)); setTimeout(function(){ try{ app.quit(); }catch(_){} }, 300); });
}
/* ================= v2.0.0 第四次完整考生走查（客观题两卷 / 主观题单独一场 / 法条全文，仅 --walkthrough4 启用） ================= */
function runWalkthrough4(outDir){
  try { if (safeStr(outDir)) fs.mkdirSync(outDir,{recursive:true}); } catch(e) { outDir=dataDir(); }
  const fileLog=(s)=>{ try{ fs.appendFileSync(path.join(outDir,'walkthrough4.log'), s+'\n', 'utf8'); }catch(e){} };
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let shotN=0;
  const shot=async(n)=>{ try{ shotN++; const img=await win.webContents.capturePage(); fs.writeFileSync(path.join(outDir,String(shotN).padStart(2,'0')+'-'+n+'.png'), img.toPNG()); fileLog('shot '+n); }catch(e){ fileLog('shot-fail '+n+' '+e.message); } };
  (async()=>{
    await sleep(900);
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(350);
    const a0=await js("document.querySelector('.page.active').id"); fileLog('STEP0 first='+a0);
    if(a0==='page-envcheck'){ await shot('首次运行-环境自检'); await js("document.getElementById('envcheck-go').click()"); await sleep(300); }
    fileLog('STEP1 候考页 '+JSON.stringify(await js("({ver:document.getElementById('app-version').textContent,mode:STATE.modeType,entries:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'&&b.offsetParent!==null}).map(function(b){return b.textContent.trim()}),batch:document.getElementById('arrival-batch').value,windowText:document.getElementById('arrival-window-note').textContent.slice(0,110)})")));
    await shot('候考页-两个独立入口');
    /* v2.4.0：首屏必须同时看到两个入口按钮（1024x768 窗口内完整可见），且「考生须知」默认收起 */
    fileLog('STEP1B 首屏入口按钮 '+JSON.stringify(await js("(function(){var r=function(id){var b=document.getElementById(id).getBoundingClientRect();return {top:Math.round(b.top),bottom:Math.round(b.bottom),inView:b.top>=0&&b.bottom<=window.innerHeight&&b.left>=0&&b.right<=window.innerWidth};};var d=document.getElementById('candidate-notice');var ok=r('start-objective').inView&&r('start-subjective').inView&&!d.open&&document.getElementById('arrival-window-note').textContent.indexOf('--selftest')<0;return {ok:ok,objective:r('start-objective'),subjective:r('start-subjective'),noticeOpen:d.open,innerH:window.innerHeight,cliTextInArrival:document.getElementById('arrival-window-note').textContent.indexOf('--selftest')>=0};})()")));
    await js("document.getElementById('candidate-notice').open=true"); await sleep(150);
    await shot('考生须知-展开');
    await js("document.getElementById('candidate-notice').open=false"); await sleep(120);
    // 客观题：登录（选第2批次）
    await js("document.getElementById('start-objective').click()"); await sleep(350);
    fileLog('STEP2 客观题登录 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('login-title').textContent,batchRow:getComputedStyle(document.getElementById('login-batch-row')).display,fixed:getComputedStyle(document.getElementById('login-batch-fixed')).display,opts:[].slice.call(document.getElementById('login-batch').options).map(function(o){return o.textContent})})")));
    await shot('客观题登录-考试批次可选');
    /* v2.6.0 登录页：一键填入示例账号 + 格式校验（旧号/错位校验码须报错） */
    await js("document.getElementById('login-zh').value='1234';document.getElementById('login-sfz').value='110101199001010014';document.getElementById('do-login').click()"); await sleep(180);
    fileLog('STEP2C 登录格式校验 '+JSON.stringify(await js("({page:document.querySelector('.page.active').id,errShown:!document.getElementById('login-err').classList.contains('hide'),err:document.getElementById('login-err').textContent.slice(0,60)})")));
    await js("document.getElementById('fill-sample').click()"); await sleep(200);
    fileLog('STEP2B 一键填入示例账号 '+JSON.stringify(await js("({zh:document.getElementById('login-zh').value,sfz:document.getElementById('login-sfz').value,note:document.getElementById('sample-account-note').textContent,errHidden:document.getElementById('login-err').classList.contains('hide'),btn:(document.getElementById('fill-sample')||{}).textContent})")));
    await shot('客观题登录-一键填入示例账号');
    await js("document.getElementById('login-batch').value='2';document.getElementById('do-login').click()"); await sleep(350);
    fileLog('STEP3 等待页 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,name:document.getElementById('wait-name').textContent,zh:document.getElementById('wait-zh').textContent,batch:document.getElementById('wait-batch').textContent,date:document.getElementById('wait-date').textContent,school:document.getElementById('wait-school').textContent,room:document.getElementById('wait-room').textContent,seat:document.getElementById('wait-seat').textContent})")));
    await shot('系统等待-批次与考点信息');
    fileLog('STEP3B 凌晨全真入场 '+await js("JSON.stringify({hour:new Date().getHours(),modal:document.getElementById('modal-title').textContent,page:document.querySelector('.page.active').id})"));
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(800);
    fileLog('STEP4 试卷一开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,track:STATE.track,subject:document.getElementById('obj-subject').textContent,minutes:STATE.paper.minutes,count:STATE.paper.questions.length,batch:STATE.batch,kinds:(function(){var k={};STATE.paper.questions.forEach(function(q){var t=q.kind||'示例题';k[t]=(k[t]||0)+1;});return k;})()})")));
    await js("clearToast()"); await sleep(150);
    await shot('试卷一-开考');
    fileLog('STEP4B 本场真题构成 '+JSON.stringify(await js("(function(){var qs=STATE.paper.questions; var r=0; qs.forEach(function(q){if(q.kind==='真题回忆版')r++;}); var note=document.getElementById('paper-real-note'); var t=note?note.textContent:''; var info=document.getElementById('obj-paper-info').textContent; return {real:r,example:qs.length-r,note:t,ok:(r===qs.length && t.indexOf('本场含真题 100 题')>=0 && t.indexOf('示例题 0 题')>=0 && info.indexOf('本场含真题')>=0)};})()")));
    for(let i=0;i<12;i++){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+(i%4)+"%opts.length].click();})()");
      await sleep(45);
    }
    await js("STATE.currentIdx=11;renderObjectiveCurrent();renderQlistStates();updateObjProgress();"); await sleep(150);
    fileLog('STEP5 试卷一作答 '+JSON.stringify(await js("({progress:document.getElementById('obj-progress').textContent,timer:document.getElementById('obj-timer').textContent})")));
    await shot('试卷一-作答12题');
    await js("STATE.endAt=Date.now()+30*60*1000;document.getElementById('obj-submit').click()"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    fileLog('STEP6 试卷一交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('next-paper-title').textContent,body:document.getElementById('next-paper-body').textContent,btns:[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()})})")));
    await shot('试卷一交卷-进入午休等待');
    await js("document.getElementById('next-paper-go').click()"); await sleep(500);
    fileLog('STEP7 午休等待 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,left:document.getElementById('interval-timer').textContent,start:document.getElementById('interval-start').textContent,goDisabled:document.getElementById('interval-go').disabled,text:document.querySelector('#page-interval .card').textContent.slice(0,90)})")));
    await shot('午休等待-下午场14点30分开始');
    await js("document.getElementById('interval-skip').click()"); await sleep(700);
    fileLog('STEP8 试卷二开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,minutes:STATE.paper.minutes,count:STATE.paper.questions.length})")));
    await shot('试卷二-开考');
    for(let i=0;i<10;i++){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+(i%4)+"%opts.length].click();})()");
      await sleep(40);
    }
    await js("STATE.endAt=Date.now()+30*60*1000;document.getElementById('obj-submit').click()"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(550);
    fileLog('STEP9 试卷二交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('next-paper-title').textContent,body:document.getElementById('next-paper-body').textContent,btns:[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()}),hasSubjBtn:!!document.getElementById('next-paper-go')})")));
    await shot('试卷二交卷-客观题结束仅结束本场');
    await js("document.getElementById('next-paper-end').click()"); await sleep(400);
    fileLog('STEP10 客观题结束回候考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id})")));
    // 主观题：单独一场
    await js("document.getElementById('start-subjective').click()"); await sleep(350);
    fileLog('STEP11 主观题登录 '+JSON.stringify(await js("({title:document.getElementById('login-title').textContent,batchRow:getComputedStyle(document.getElementById('login-batch-row')).display,fixed:document.getElementById('login-batch-fixed').textContent,track:STATE.track})")));
    await shot('主观题登录-不适用批次');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(350);
    fileLog('STEP12 主观题等待页 '+JSON.stringify(await js("({batch:document.getElementById('wait-batch').textContent,date:document.getElementById('wait-date').textContent,school:document.getElementById('wait-school').textContent,room:document.getElementById('wait-room').textContent,seat:document.getElementById('wait-seat').textContent})")));
    await shot('主观题-系统等待');
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(800);
    fileLog('STEP13 主观题开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,key:STATE.paperKey,track:STATE.track,minutes:STATE.paper.minutes,count:STATE.paper.questions.length,subject:document.getElementById('subj-subject').textContent,name:document.getElementById('subj-cand-name').textContent})")));
    /* v2.6.0 主观题优先抽真题：核验本场构成（整卷一份年份：论述 1 + 案例 3 + 选做行政法/商法） */
    fileLog('STEP13A 主观题真题构成 '+JSON.stringify(await js("(function(){var qs=visibleSubjQs();var r=qs.filter(function(q){return q.kind==='真题回忆版'}).length;var note=document.getElementById('subj-real-note');var kd=document.getElementById('subj-kind');var all=STATE.paper.questions;return {visible:qs.length,real:r,example:qs.length-r,note:note?note.textContent:'',kind:kd?kd.textContent:'',ids:qs.map(function(q){return q.id}).join(','),paperIds:all.map(function(q){return q.id}).join(','),ok:!!note&&/本场含真题/.test(note.textContent)&&r>=1&&qs.length>=4};})()")));
    await shot('主观题-开考-标题栏恢复');
    await js("clearToast();STATE.currentIdx=4;renderSubjectiveCurrent();"); await sleep(200);
    fileLog('STEP13B 第5题选做题 '+JSON.stringify(await js("({tabs:getComputedStyle(document.getElementById('subj-opt-tabs')).display,optChoice:STATE.optChoice,textarea:document.getElementById('subj-textarea').value.length})")));
    await shot('主观题-第5题选做题-两个标签');
    await js("document.getElementById('subj-submit').click()"); await sleep(200);
    /* v2.7.0 主观题抽题年份分布（300 次模拟抽题，验证 2018-2025 各年份都能被抽到） */
    fileLog('STEP13E 抽题年份分布 '+JSON.stringify(await js("(function(){var p=findPaper('subj');var c={};for(var i=0;i<300;i++){var s=pickSubjQuestions(p);if(!s)continue;var ys=s.filter(function(q){return q.kind==='真题回忆版';}).map(function(q){return q.year;});var k=ys.length?ys[0]:'none';c[k]=(c[k]||0)+1;}return c;})()")));
    /* v2.8.0 主观题抽题质量抽样：300 次模拟抽题，统计每场真题占比与年份分布 */
    fileLog('STEP13F 真题占比分布 '+JSON.stringify(await js("(function(){var p=findPaper('subj');var c={};var yc={};for(var i=0;i<300;i++){var s=pickSubjQuestions(p);if(!s)continue;var base=s.filter(function(q){return q.slot!=='opt-admin'&&q.slot!=='opt-business';}).slice(0,4);var opt=s.filter(function(q){return q.slot==='opt-admin'||q.slot==='opt-business';})[0];var vis=base.concat(opt?[opt]:[]);var r=vis.filter(function(q){return q.kind==='真题回忆版';}).length;c[r]=(c[r]||0)+1;var ys=vis.filter(function(q){return q.kind==='真题回忆版';}).map(function(q){return q.year;}).join('+');yc[ys]=(yc[ys]||0)+1;}return {realPerPaper:c,yearCombos:yc};})()")));
    fileLog('STEP13C 交卷规则提示 '+await js("document.getElementById('modal-body').textContent"));
    await js("closeModal();STATE.endAt=Date.now()+30*60*1000;document.getElementById('subj-submit').click()"); await sleep(220);
    fileLog('STEP13C2 未选选做题拦截 '+await js("document.getElementById('modal-body').textContent"));
    await js("var bs=document.querySelectorAll('#modal-actions button'); if(bs[1]) bs[1].click();"); await sleep(220);
    fileLog('STEP13C3 放弃选做题状态 '+await js("JSON.stringify({skip:STATE.skipOpt,choice:STATE.optChoice,visible:visibleSubjQs().map(function(q){return q.id})})"));
    /* v2.3.0 断言：放弃第 5 题选作题后交卷 → 复盘显示「已放弃 · 不计分」，不计入计分题数 */
    await js("STATE.currentIdx=0;renderSubjectiveCurrent();(function(){var ta=document.getElementById('subj-textarea');ta.value='本案中，乙受让时不知情、支付合理对价并已受领交付，符合《民法典》第三百一十一条规定的善意取得要件。';ta.dispatchEvent(new Event('input',{bubbles:true}));})()"); await sleep(200);
    await js("closeModal();STATE.endAt=Date.now()+30*60*1000;document.getElementById('subj-submit').click()"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(220);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(600);
    const skipRev=await js("JSON.stringify({active:document.querySelector('.page.active').id,nextModal:document.getElementById('next-paper-modal').classList.contains('open'),cards:document.querySelectorAll('#review-content .subj-card').length,skipped:!!document.getElementById('subj-skipped-card'),skippedText:(document.getElementById('subj-skipped-card')||{}).textContent||'',summary:(document.querySelector('#review-content .review-summary')||{}).textContent||''})");
    { const sr=JSON.parse(skipRev); const okSkip=(sr.active==='page-review') && sr.skipped && sr.cards===5 && /已放弃/.test(sr.skippedText) && /不计分/.test(sr.skippedText) && /计分题数.?4/.test(sr.summary.replace(/\s/g,''));
      fileLog('STEP13C4 放弃选作后复盘 '+(okSkip?'OK ':'FAIL ')+skipRev); }
    /* v2.6.0 主观题复盘逐题标来源：真题回忆版显示「真题（回忆版）·年份·主观题·来源：独角兽教育」 */
    fileLog('STEP13C6 主观题复盘真题标注 '+JSON.stringify(await js("(function(){var tags=[].slice.call(document.querySelectorAll('#review-content .q-nonreal')).map(function(e){return e.textContent});return {tags:tags,real:document.querySelectorAll('#review-content .q-nonreal.q-real').length,example:document.querySelectorAll('#review-content .q-nonreal:not(.q-real)').length};})()")));
    await js("document.getElementById('next-paper-modal').classList.remove('open');document.querySelector('.page.active').scrollTop=0"); await sleep(150);
    await shot('主观题-放弃选做题-复盘-计分题数4');
    await js("(function(){var p=document.querySelector('.page.active');p.scrollTop=p.scrollHeight;})()"); await sleep(250);
    await shot('主观题-放弃选做题-复盘-第5题不计分卡片');
    await js("var p=document.querySelector('.page.active');p.scrollTop=0;");
    await js("if(document.getElementById('next-paper-end')) document.getElementById('next-paper-end').click(); else closeModal();"); await sleep(350);
    await js("document.getElementById('start-subjective').click()"); await sleep(300);
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(700);
    fileLog('STEP13C5 重新进入主观题 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,skipOpt:STATE.skipOpt,count:STATE.paper.questions.length})")));
    await js("document.getElementById('subj-opt-admin').click()"); await sleep(250);
    fileLog('STEP13D 已选行政法 '+JSON.stringify(await js("({optChoice:STATE.optChoice,stem:document.getElementById('subj-stem').textContent.slice(0,50),visible:visibleSubjQs().length})")));
    await shot('主观题-第5题选做题-已选行政法');
    await js("STATE.currentIdx=0;renderSubjectiveCurrent();"); await sleep(150);
    const essay='本案中，甲并非名贵字画的所有权人，却以30万元价格出卖给不知情的乙，构成无权处分。乙受让时对甲的处分权瑕疵并不知情，支付了合理对价，且甲已当场将字画交付给乙，符合民法典第三百一十一条规定的善意取得动产要件，乙依法取得该字画所有权。丙作为原权利人，其损失可向无处分权人甲主张违约或者侵权损害赔偿。';
    await js("(function(){var ta=document.getElementById('subj-textarea'); ta.value="+JSON.stringify(essay)+"; ta.dispatchEvent(new Event('input',{bubbles:true})); })()"); await sleep(250);
    // 法条全文检索：按法律列条 + 关键词全库搜
    await js("(function(){var sel=document.getElementById('law-filter'); sel.value='宪法'; sel.dispatchEvent(new Event('change')); document.getElementById('law-keyword').value=''; document.getElementById('law-search-btn').click();})()"); await sleep(400);
    fileLog('STEP14 法条按法律列出 '+JSON.stringify(await js("({lawOptions:document.getElementById('law-filter').options.length,items:document.querySelectorAll('#law-results .law-item').length,first:(document.querySelector('#law-results .law-cite')||{}).textContent||'',hint:document.getElementById('law-hint').textContent.slice(0,160)})")));
    await js("var it=document.querySelector('#law-results .law-item'); if(it) it.click();"); await sleep(250);
    await shot('主观题-法条全文-按法律列条');
    await js("(function(){var sel=document.getElementById('law-filter'); sel.value=''; sel.dispatchEvent(new Event('change')); document.getElementById('law-keyword').value='善意取得'; document.getElementById('law-search-btn').click();})()"); await sleep(500);
    fileLog('STEP15 法条关键词全库搜 '+JSON.stringify(await js("({items:document.querySelectorAll('#law-results .law-item').length,laws:(function(){var s={};[].slice.call(document.querySelectorAll('#law-results .law-src')).forEach(function(d){var n=d.textContent.split('　|　')[0];s[n]=(s[n]||0)+1;});return s;})(),first:(document.querySelector('#law-results .law-cite')||{}).textContent||''})")));
    await shot('主观题-法条全文-关键词检索');
    await js("(function(){var sel=document.getElementById('law-filter'); sel.value=''; sel.dispatchEvent(new Event('change')); document.getElementById('law-keyword').value='正当防卫'; document.getElementById('law-search-btn').click();})()"); await sleep(450);
    fileLog('STEP15B 跨库检索正当防卫 '+JSON.stringify(await js("({groups:document.querySelectorAll('#law-results .law-group').length,items:document.querySelectorAll('#law-results .law-item').length,head:(document.querySelector('#law-results .small')||{}).textContent||''})")));
    await shot('主观题-法条全文-跨库检索正当防卫');
    fileLog('STEP16 主观题作答 '+await js("document.getElementById('subj-charcount').textContent"));
    await js("STATE.endAt=Date.now()+30*60*1000;document.getElementById('subj-submit').click()"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(550);
    fileLog('STEP17 主观题交卷 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('next-paper-title').textContent,body:document.getElementById('next-paper-body').textContent,btns:[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()})})")));
    await shot('主观题交卷-仅结束本场');
    await js("document.getElementById('next-paper-end').click()"); await sleep(400);
    fileLog('STEP18 回候考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id})")));
    // 练习模式
    await js("document.getElementById('mode-practice').click()"); await sleep(300);
    fileLog('STEP19 切练习 '+JSON.stringify(await js("({entries:[].slice.call(document.querySelectorAll('#page-arrival .btn-group .btn')).filter(function(b){return getComputedStyle(b).display!=='none'&&b.offsetParent!==null}).map(function(b){return b.textContent.trim()})})")));
    await shot('练习复盘-入口');
    await js("document.getElementById('to-drill').click()"); await sleep(350);
    await js("document.getElementById('drill-subject').value='民法';document.getElementById('drill-subject').onchange();document.getElementById('drill-count').value='20';document.getElementById('drill-count').onchange();"); await sleep(150);
    fileLog('STEP20 专项页-民法 '+await js("document.getElementById('drill-subject-info').textContent"));
    await shot('专项练习-民法题量');
    await js("document.getElementById('drill-start-subject').click()"); await sleep(700);
    fileLog('STEP21 民法专项开考 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,name:STATE.paper.name,count:STATE.paper.questions.length,subjOk:STATE.paper.questions.every(function(q){return q.subject==='民法'}),minutes:STATE.paper.minutes})")));
    for(let i=0;i<5;i++){
      await js("(function(){STATE.currentIdx="+i+";renderObjectiveCurrent();renderQlistStates();var opts=document.querySelectorAll('#obj-qarea .option');if(opts.length)opts["+(i%4)+"%opts.length].click();})()");
      await sleep(60);
    }
    await js("STATE.currentIdx=4;renderObjectiveCurrent();renderQlistStates();updateObjProgress();"); await sleep(120);
    await shot('民法专项-作答5题');
    await js("document.getElementById('obj-submit').click()"); await sleep(250);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(550);
    fileLog('STEP22 民法专项复盘 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,title:document.getElementById('review-title').textContent,wrong:document.querySelectorAll('#review-content .review-q.wrong').length,right:document.querySelectorAll('#review-content .review-q.right').length,blank:document.querySelectorAll('#review-content .review-q.blank').length,wrongbook:getWrongbook().length})")));
    fileLog('STEP22C 复盘真题标注 '+JSON.stringify(await js("(function(){var els=[].slice.call(document.querySelectorAll('#review-content .q-nonreal.q-real')); var exs=[].slice.call(document.querySelectorAll('#review-content .q-nonreal:not(.q-real)')); var t=(document.querySelector('#review-content .q-nonreal')||{}).textContent||''; return {realTags:els.length,exampleTags:exs.length,first:els.length?els[0].textContent:'',sampleFirst:t};})()")));
    { const r22d=await js("(function(){var els=[].slice.call(document.querySelectorAll('#review-content .q-nonreal.q-real'));for(var i=0;i<els.length;i++){if(/题型按答案项数推定/.test(els[i].textContent)){els[i].scrollIntoView({block:'center'});return {i:i,text:els[i].textContent};}}return null;})()");
      fileLog('STEP22D 题型推定标注可见 '+JSON.stringify(r22d));
      if(r22d){ await sleep(400); await shot('复盘-题型按答案项数推定标注'); } }
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    fileLog('STEP22B 试卷二三国法归属 '+JSON.stringify(await js("(function(){var p=findPaper('obj2');var s=p.questions.filter(function(q){return /国际私法|国际经济法/.test(q.subject||'')});var p1=findPaper('obj1');var s1=p1.questions.filter(function(q){return /国际私法|国际经济法/.test(q.subject||'')});return {obj2Bank:p.questions.length,obj2Sangi:s.length,obj2Ids:s.map(function(q){return q.id+':'+q.subject}),obj1Sangi:s1.length};})()")));
    await js("document.getElementById('to-select').click()"); await sleep(250);
    await js("(function(){var bs=document.querySelectorAll('#paper-list button');for(var i=0;i<bs.length;i++){if(bs[i].textContent.indexOf('试卷二')>=0){bs[i].click();return;}}})()"); await sleep(550);
    await shot('试卷二-含国际私法国际经济法题量');
    await js("(function(){var qs=STATE.paper.questions;for(var i=0;i<3 && i<qs.length;i++){var a=qs[i].answer||[];STATE.answers[qs[i].id]={sel:a.slice()};}STATE.currentIdx=0;renderObjectiveCurrent();renderQlistStates();updateObjProgress();})()"); await sleep(120);
    await js("document.getElementById('obj-submit').click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(350);
    await shot('试卷二-练习复盘解析');
    await js("document.getElementById('review-home').click()"); await sleep(250);
    await js("document.getElementById('to-drill').click()"); await sleep(250);
    await js("document.getElementById('drill-subject').value='刑法';document.getElementById('drill-subject').onchange();document.getElementById('drill-count').value='20';document.getElementById('drill-count').onchange();"); await sleep(100);
    await js("document.getElementById('drill-start-subject').click()"); await sleep(550);
    await js("(function(){var qs=STATE.paper.questions;for(var i=0;i<qs.length;i++){var a=qs[i].answer||[];STATE.answers[qs[i].id]={sel:(i===0?a.slice():['A'])};}STATE.currentIdx=0;renderObjectiveCurrent();renderQlistStates();updateObjProgress();})()"); await sleep(120);
    await js("document.getElementById('obj-submit').click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(150);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(400);
    await shot('民法专项-练习复盘解析');
    await js("document.getElementById('review-home').click()"); await sleep(300);
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    await js("document.getElementById('to-wrongbook').click()"); await sleep(350);
    fileLog('STEP23 错题本 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,cards:document.querySelectorAll('#wrongbook-box .wrong-card').length,summary:document.getElementById('wrongbook-summary').textContent})")));
    await shot('错题本');
    await js("document.getElementById('wrongbook-close').click()"); await sleep(250);
    await js("document.getElementById('to-history').click()"); await sleep(500);
    fileLog('STEP24 成绩记录 '+JSON.stringify(await js("({active:document.querySelector('.page.active').id,stats:!!document.querySelector('#practice-stats .stats-panel'),groups:document.querySelectorAll('#records-box .section-title').length,oldCompat:document.getElementById('records-box').textContent.indexOf('试卷一')>=0})")));
    await shot('成绩记录-练习统计');
    fileLog('WALKTHROUGH4 DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>{ fileLog('WALKTHROUGH4 ERROR '+e.message+' '+(e.stack||'').slice(0,200)); setTimeout(function(){ try{ app.quit(); }catch(_){} }, 300); });
}
function runHeaderProbe(){
  const fs=require('fs');
  const file='D:/Users/huawei/.minimax/bunny/spaces/法考全真模拟器调研-dde64f0a-cdae-49a3-856f-9c7416e3e615/artifacts/2fbe2384-法考全真机考模拟器/tests/header-probe.json';
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  (async()=>{
    await sleep(900);
    await js("document.getElementById('start-subjective').click()"); await sleep(250);
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(250);
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(700);
    const r=await js("(function(){var h=document.getElementById('subj-header'),c=document.getElementById('subj-subject'),n=document.getElementById('subj-cand-name');var cr=c.getBoundingClientRect(),hr=h.getBoundingClientRect(),tr=document.getElementById('toast-wrap').getBoundingClientRect();return {headerClass:h.className,centerText:c.textContent,nameText:n.textContent,centerDisplay:getComputedStyle(c).display,centerRect:{t:cr.top,l:cr.left,w:cr.width,h:cr.height},headerRect:{t:hr.top,l:hr.left,w:hr.width,h:hr.height},toastRect:{t:tr.top,h:tr.height},toastHtml:document.getElementById('toast-wrap').innerHTML.slice(0,120)};})()");
    fs.writeFileSync(file,JSON.stringify(r,null,1));
    const img=await win.webContents.capturePage(); fs.writeFileSync(file.replace('.json','.png'),img.toPNG());
    setTimeout(function(){ examActive=false; app.quit(); },300);
  })().catch(e=>{ logError('HEADER-PROBE', e); setTimeout(function(){ app.quit(); },300); });
}
/* ================= 自检模式（仅 --selftest 参数启用） ================= */
function logLine(outDir,msg){ try{ var d=safeStr(outDir)?outDir:dataDir(); if(!safeStr(d)) return; fs.mkdirSync(d,{recursive:true}); fs.appendFileSync(path.join(d,'selftest.log'), new Date().toISOString()+' '+msg+'\n', 'utf8'); }catch(e){} }
function runSelftestV21(outDir){
  logLine(outDir,'selftest start');
  try { if (safeStr(outDir)) require('fs').mkdirSync(outDir,{recursive:true}); } catch(e){}
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  let n=0;
  const shot=async(name)=>{ try{ n++; const p=require('path').join(outDir,String(n).padStart(2,'0')+'-'+name+'.png'); const img=await win.webContents.capturePage(); require('fs').writeFileSync(p,img.toPNG()); logLine(outDir,'shot '+p); }catch(e){ logLine(outDir,'shot-fail '+e.message); } };
  const vp=(w,h)=>{ try{ win.setFullScreen(false); }catch(e){} win.setSize(w,h); win.center(); };
  const check=async(label)=>{ const r=await js("(function(){var d=document.documentElement,b=document.body,act=document.querySelector('.page.active');var vis=function(e){var r=e.getBoundingClientRect();return r.right<=window.innerWidth+1&&r.bottom<=window.innerHeight+1&&r.left>=-1&&r.top>=-1;};var bad=[];var btns=act?act.querySelectorAll('button,a.btn'):[];for(var i=0;i<btns.length;i++){var o=btns[i];if(o.offsetParent===null)continue;if(o.closest('.qnav-list')||o.closest('.law-results'))continue;if(!vis(o))bad.push((o.textContent||'').trim().slice(0,20));}return {sw:d.scrollWidth,cw:d.clientWidth,bw:b.scrollWidth,bad:bad};})()"); const scrollable=['page-review','page-records','page-waiting','page-arrival','page-subject-select','page-envcheck']; const pg=await js("(function(){var a=document.querySelector('.page.active');return a?a.id:'';})()"); var ok=r.sw<=r.cw+1 && r.bw<=r.cw+1 && (r.bad.length===0 || scrollable.indexOf(pg)>=0); logLine(outDir,'viewport '+label+' scrollWidth='+r.sw+' clientWidth='+r.cw+' bodyScroll='+r.bw+' offscreenButtons='+JSON.stringify(r.bad)+' -> '+(ok?'OK':'FAIL')); return ok; };
  const netAssert=async()=>{ const r=await js("(function(){var p=[];try{var perf=performance.getEntriesByType('resource')||[];for(var i=0;i<perf.length;i++){var n=perf[i].name||'';if(/^https?:/i.test(n))p.push(n);}}catch(e){}return p;})()"); logLine(outDir,'network-external-resources '+JSON.stringify(r)+' -> '+(r.length===0?'OK':'FAIL')); };
  const submitTwice=async(label)=>{ await js("STATE.endAt=Date.now()+30*60*1000;document.getElementById('obj-submit').click()"); await sleep(220); await shot(label+'-交卷第一次确认'); await check(label+'-交卷第一次确认'); await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(180); await shot(label+'-交卷第二次确认'); await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450); };
  (async()=>{
    await sleep(900);
    logLine(outDir,'app-version '+await js("(document.getElementById('app-version')||{}).textContent||''"));
    logLine(outDir,'bank-hygiene '+await js("bankHygieneScan()"));
    logLine(outDir,'bank-id-unique '+await js("bankIdUniqueScan()"));
    if(await js("document.querySelector('.page.active').id")==='page-envcheck'){ await shot('G2-首次运行环境自检页'); await js("document.getElementById('envcheck-go').click()"); await sleep(200); }
    await js("document.getElementById('open-help').click()"); await sleep(180); await shot('G4-程序内使用说明'); await js("closeModal()");
    for(const [w,h] of [[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080]]){ vp(w,h); await sleep(200); await check(w+'x'+h+'-入场候考'); await shot(w+'x'+h+'-入场候考'); }
    vp(1024,768); await sleep(200);
    await js("document.getElementById('arrival-batch').value='2';document.getElementById('arrival-batch').dispatchEvent(new Event('change'))"); await sleep(150);
    logLine(outDir,'arrival-batch '+await js("document.getElementById('arrival-batch').value"));
    logLine(outDir,'batch-switch-window '+await js("(/第 2 批次/.test(document.getElementById('arrival-window-note').textContent)&&/入场窗口 8:15–9:30/.test(document.getElementById('arrival-window-note').textContent)?'OK ':'FAIL ')+document.getElementById('arrival-window-note').textContent.slice(0,90)"));
    await js("document.getElementById('start-objective').click()"); await sleep(250);
    await check('1024x768-登录'); await shot('1024x768-登录');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(250);
    await check('1024x768-系统等待'); await shot('1024x768-系统等待');
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(600);
    logLine(outDir,'objective-start '+await js("document.querySelector('.page.active').id+'/'+STATE.paperKey+'/'+STATE.paper.questions.length"));
    logLine(outDir,'batch-switch-pick '+await js("JSON.stringify({batch:STATE.batch,first3:STATE.paper.questions.slice(0,3).map(function(q){return q.id}),total:STATE.paper.questions.length,types:STATE.paper.questions.reduce(function(m,q){m[q.type]=(m[q.type]||0)+1;return m;},{})})"));
    await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(150);
    await check('1024x768-试卷一'); await shot('1024x768-折叠题号栏-试卷一');
    await js("document.querySelectorAll('#obj-qarea .option')[0].click()"); await sleep(120);
    await js("document.getElementById('obj-next').click()"); await sleep(120);
    await js("document.querySelectorAll('#obj-qarea .option')[1].click();document.querySelectorAll('#obj-qarea .option')[2].click();document.getElementById('obj-mark').click()"); await sleep(150);
    await check('1024x768-试卷一-多选标记'); await shot('1024x768-试卷一-多选标记');
    await submitTwice('试卷一'); await js("document.getElementById('next-paper-go').click()"); await sleep(350); await shot('F6-午休等待页');
    await js("document.getElementById('interval-skip').click()"); await sleep(500); logLine(outDir,'next-paper-1 '+await js("STATE.paperKey"));
    await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(150); await check('1280x720-试卷二');
    await js("document.querySelectorAll('#obj-qarea .option')[0].click()"); await sleep(120);
    await submitTwice('试卷二');
    logLine(outDir,'obj2-end-modal '+await js("document.getElementById('next-paper-title').textContent+' | '+[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()}).join('/')"));
    await shot('F7-试卷二交卷-客观题结束');
    await js("document.getElementById('next-paper-end').click()"); await sleep(300);
    await js("document.getElementById('start-subjective').click()"); await sleep(250);
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(250);
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(600);
    logLine(outDir,'subjective-start '+await js("document.querySelector('.page.active').id+'/'+STATE.paperKey+'/'+STATE.paper.questions.length"));
    await js("(function(){document.getElementById('subj-opt-business').click();STATE.currentIdx=0;renderSubjectiveCurrent();var ta=document.getElementById('subj-textarea');ta.value='本案中乙受让名贵字画时不知甲无处分权，已支付30万元合理价款并当场受领交付，符合民法典第三百一十一条善意取得要件，依法取得所有权；丙可向甲主张损害赔偿。';ta.dispatchEvent(new Event('input',{bubbles:true}));saveCurrentSubj();})()"); await sleep(200);
    await js("document.getElementById('law-filter').value='';document.getElementById('law-filter').dispatchEvent(new Event('change'));document.getElementById('law-keyword').value='善意取得';document.getElementById('law-search-btn').click()"); await sleep(300);
    logLine(outDir,'law-hits '+await js("document.querySelectorAll('#law-results .law-item').length"));
    await js("(function(){var it=document.querySelectorAll('#law-results .law-item');if(it.length)it[0].click();})()"); await sleep(180);
    await check('1024x768-主观题'); await shot('1024x768-主观题-字数与法条左栏');
    await js("saveCurrentSubj()"); await sleep(100);
    logLine(outDir,'subj-checkpoint-A '+await js("JSON.stringify({opt:STATE.optChoice,answers:Object.keys(STATE.subjAnswers),idx:STATE.currentIdx,qid:(visibleSubjQs()[STATE.currentIdx]||{}).id,taLen:document.getElementById('subj-textarea').value.length,picked:STATE.paper.questions.map(function(q){return q.id})})"));
    await js("document.getElementById('subj-submit').click()"); await sleep(180);
    logLine(outDir,'subj-checkpoint-B '+await js("document.getElementById('modal-body').textContent.slice(0,80)"));
    await js("closeModal();STATE.endAt=Date.now()+30*60*1000;"); await sleep(100);
    await js("document.getElementById('subj-submit').click()"); await sleep(180);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(160);
    await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(450);
    logLine(outDir,'subj-checkpoint-C '+await js("document.getElementById('next-paper-title').textContent"));
    await js("var b=document.getElementById('next-paper-end');if(b)b.click();"); await sleep(250);
    logLine(outDir,'subj-checkpoint-D');
    await js("document.getElementById('mode-practice').click()"); await sleep(200);
    await js("document.getElementById('to-history').click()"); await sleep(300);
    for(const [w,h] of [[1024,768],[1280,720],[1440,900]]){ vp(w,h); await sleep(200); await check(w+'x'+h+'-成绩记录'); await shot(w+'x'+h+'-成绩记录'); }
    await netAssert();
    logLine(outDir,'SELFTEST DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 500);
  })().catch(e=>logLine(outDir,'SELFTEST ERROR '+e.message));
}
function runLateEntryProbe(outDir){
  const fs2=require('fs'),p2=require('path');
  try{ if(safeStr(outDir)) fs2.mkdirSync(outDir,{recursive:true}); }catch(e){}
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const js=(c)=>win.webContents.executeJavaScript(c,true);
  const logf=p2.join(outDir,'late-entry.log');
  try{ if(fs2.existsSync(logf)) fs2.unlinkSync(logf); }catch(e){}
  const log=(s)=>{ try{ fs2.appendFileSync(logf,s+'\n','utf8'); }catch(e){} };
  const shot=async(n)=>{ try{ const img=await win.webContents.capturePage(); fs2.writeFileSync(p2.join(outDir,n+'.png'),img.toPNG()); }catch(e){} };
  (async()=>{
    try{ win.setFullScreen(false); win.setSize(1024,768); win.center(); }catch(e){}
    await sleep(900);
    const first=await js("document.querySelector('.page.active').id");
    log('first-page '+first);
    if(first==='page-envcheck'){ await js("document.getElementById('envcheck-go').click()"); await sleep(250); }
    log('arrival-page '+await js("document.querySelector('.page.active').id"));
    const note=await js("document.getElementById('arrival-window-note').textContent");
    log('arrival-note '+note.slice(0,220));
    log('note-anchored-to-sim '+(/入场窗口/.test(note)&&/模拟器已自动进入可入场时段/.test(note)&&!/--selftest/.test(note)?'OK':'FAIL'));
    /* 1) 默认状态（任意本机时刻）：全真模式可直接进入登录页 */
    await js("document.getElementById('start-objective').click()"); await sleep(250);
    const normal=await js("JSON.stringify({page:document.querySelector('.page.active').id,modal:document.getElementById('modal').classList.contains('open')})");
    log('normal-entry '+((JSON.parse(normal).page==='page-login'&&!JSON.parse(normal).modal)?'OK ':'FAIL ')+normal);
    await js("document.getElementById('back-to-arrival').click()"); await sleep(200);
    /* 2) 迟到场景：模拟开考后 31 分钟，全真模式禁止入场 */
    await js("window.FAKAO_LATE_ENTRY=true;renderArrivalWindow()"); await sleep(200);
    await js("document.getElementById('mode-exam').click()"); await sleep(150);
    await js("document.getElementById('start-objective').click()"); await sleep(300);
    const late=await js("JSON.stringify({page:document.querySelector('.page.active').id,modalTitle:document.getElementById('modal-title').textContent,modalBody:document.getElementById('modal-body').textContent,open:document.getElementById('modal').classList.contains('open')})");
    { const r=JSON.parse(late); log('late-entry-exam '+((r.open&&r.modalTitle==='禁止入场'&&r.page==='page-arrival'&&/三十分钟/.test(r.modalBody))?'OK ':'FAIL ')+late); }
    await shot('01-迟到场景-禁止入场弹窗');
    await js("closeModal()"); await sleep(150);
    /* 3) 迟到场景下练习模式：提示后放行 */
    await js("document.getElementById('mode-practice').click()"); await sleep(150);
    await js("document.getElementById('start-objective').click()"); await sleep(300);
    const prac=await js("JSON.stringify({page:document.querySelector('.page.active').id,modalOpen:document.getElementById('modal').classList.contains('open'),toast:(document.getElementById('toast-wrap')||{}).textContent||''})");
    { const r=JSON.parse(prac); log('late-entry-practice '+((r.page==='page-login'&&!r.modalOpen&&/迟到/.test(r.toast))?'OK ':'FAIL ')+prac); }
    await shot('02-迟到场景-练习模式提示后放行');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    log('practice-login '+await js("document.querySelector('.page.active').id"));
    log('LATE-ENTRY DONE');
    setTimeout(function(){ examActive=false; app.quit(); },300);
  })().catch(e=>{ log('LATE-ENTRY ERROR '+e.message); setTimeout(function(){ app.quit(); },200); });
}
function runSelfTest(outDir){
  logLine(outDir,'selftest start');
  const fs2=require('fs'), p2=require('path');
  try { if (safeStr(outDir)) fs2.mkdirSync(outDir,{recursive:true}); else outDir=dataDir(); } catch (e) { outDir=dataDir(); }
  let n=0;
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  const shot=async (name)=>{ try{ n++; const img=await win.webContents.capturePage(); const p=p2.join(outDir, String(n).padStart(2,'0')+'-'+name+'.png'); fs2.writeFileSync(p, img.toPNG()); logLine(outDir,'shot '+p); }catch(e){ logLine(outDir,'shot-fail '+name+' '+e.message); } };
  const js=(code)=>win.webContents.executeJavaScript(code, true);
  const vp=(w,h)=>{ try{ win.setFullScreen(false); }catch(e){} win.setSize(w,h); win.center(); };
  const check=async(label)=>{ const r=await js("(function(){var d=document.documentElement,b=document.body,act=document.querySelector('.page.active');var vis=function(e){var r=e.getBoundingClientRect();return r.right<=window.innerWidth+1&&r.bottom<=window.innerHeight+1&&r.left>=-1&&r.top>=-1;};var bad=[];var btns=act?act.querySelectorAll('button,a.btn'):[];for(var i=0;i<btns.length;i++){var o=btns[i];if(o.offsetParent===null)continue;if(o.closest('.qnav-list')||o.closest('.law-results'))continue;if(!vis(o))bad.push((o.textContent||'').trim().slice(0,20));}return {sw:d.scrollWidth,cw:d.clientWidth,bw:b.scrollWidth,bad:bad};})()"); const scrollablePages=['page-review','page-records','page-waiting','page-arrival','page-subject-select','page-envcheck']; const pg=await js("(function(){var a=document.querySelector('.page.active');return a?a.id:'';})()"); const ok=r.sw<=r.cw+1 && r.bw<=r.cw+1 && (r.bad.length===0 || scrollablePages.indexOf(pg)>=0); logLine(outDir,'viewport '+label+' scrollWidth='+r.sw+' clientWidth='+r.cw+' bodyScroll='+r.bw+' offscreenButtons='+JSON.stringify(r.bad)+' -> '+(ok?'OK':'FAIL')); return ok; };
  const netAssert=async()=>{
    const r=await js("(function(){var p=[];try{var perf=performance.getEntriesByType('resource')||[];for(var i=0;i<perf.length;i++){var n=perf[i].name||'';if(/^https?:/i.test(n))p.push(n);}}catch(e){}return p;})()");
    logLine(outDir,'network-external-resources '+JSON.stringify(r)+' -> '+(r.length===0?'OK':'FAIL'));
    return r.length===0;
  };
  const submitTwice=async(label)=>{ await js("document.getElementById('obj-submit').click()"); await sleep(250); logLine(outDir,'submit-modal-1 '+await js("document.getElementById('modal-title').textContent+' | '+document.getElementById('modal-body').textContent")); await shot(label+'-交卷第一次确认'); await check(label+'-交卷第一次确认'); const cnt=await js("document.querySelectorAll('#modal-actions button').length"); if(cnt>=2){ await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200); await shot(label+'-交卷第二次确认'); await js("document.querySelectorAll('#modal-actions button')[1].click()"); } else { await js("document.querySelectorAll('#modal-actions button')[0].click()"); } await sleep(500); }; (async()=>{
    await sleep(1000);
    logLine(outDir,'app-version '+await js("(document.getElementById('app-version')||{}).textContent||''"));
    const envActive=await js("document.querySelector('.page.active').id"); logLine(outDir,'envcheck-active '+envActive); await shot('G2-首次运行环境自检页');
    await js("document.getElementById('envcheck-go').click()"); await sleep(200);
    await js("document.getElementById('open-help').click()"); await sleep(200); await shot('G4-程序内使用说明'); await js("closeModal()");
    for(const [w,h] of [[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080]]){ vp(w,h); await sleep(250); await check(w+'x'+h+'-入场候考'); await shot(w+'x'+h+'-入场候考'); }
    vp(1024,768); await sleep(250);
    await js("document.getElementById('start-objective').click()"); await sleep(300);
    await check('1024x768-登录'); await shot('1024x768-登录');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(300);
    await check('1024x768-系统等待'); await shot('1024x768-系统等待');
    logLine(outDir,'arrival-batch '+await js("String(document.getElementById('arrival-batch')?document.getElementById('arrival-batch').value:'NONE')"));
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(700);
    logLine(outDir,'objective-start '+await js("document.querySelector('.page.active').id+'/'+STATE.paperKey+'/'+STATE.paper.questions.length"));
    await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(200);
    await check('1024x768-试卷一'); await shot('1024x768-折叠题号栏-试卷一'); await sleep(4200);
    await js("document.querySelectorAll('#obj-qarea .option')[0].click()"); await sleep(150);
    await js("document.getElementById('obj-next').click()"); await sleep(150);
    await js("document.querySelectorAll('#obj-qarea .option')[1].click();document.querySelectorAll('#obj-qarea .option')[2].click();document.getElementById('obj-mark').click()"); await sleep(200);
    await check('1024x768-试卷一-多选标记'); await shot('1024x768-试卷一-多选标记');
    await submitTwice('试卷一'); await js("document.getElementById('next-paper-go').click()"); await sleep(400); await shot('F6-场间等待页');
    await js("document.getElementById('interval-skip').click()"); await sleep(600); logLine(outDir,'next-paper-1 '+await js("STATE.paperKey"));
    await js("document.getElementById('obj-qnav-toggle').click()"); await sleep(200); await check('1280x720-试卷二');
    await js("document.querySelectorAll('#obj-qarea .option')[0].click()"); await sleep(150);
    await submitTwice('试卷二');
    logLine(outDir,'obj2-end-modal '+await js("document.getElementById('next-paper-title').textContent+' | '+document.getElementById('next-paper-body').textContent+' | '+[].slice.call(document.querySelectorAll('#next-paper-actions button')).map(function(b){return b.textContent.trim()}).join('/')"));
    await shot('F7-试卷二交卷-客观题结束');
    await js("document.getElementById('next-paper-end').click()"); await sleep(400);
    logLine(outDir,'obj2-end-page '+await js("document.querySelector('.page.active').id"));
    await js("document.getElementById('start-subjective').click()"); await sleep(350);
    logLine(outDir,'subj-login '+await js("({title:document.getElementById('login-title').textContent,batchRow:getComputedStyle(document.getElementById('login-batch-row')).display,track:STATE.track})"));
    await shot('1024x768-主观题登录-单独一场');
    await js("document.getElementById('login-zh').value='12345678';document.getElementById('login-sfz').value='110101199001010015';document.getElementById('do-login').click()"); await sleep(350);
    await js("document.getElementById('agree-check').checked=true;document.getElementById('agree-check').dispatchEvent(new Event('change'));document.getElementById('enter-exam').click()"); await sleep(700);
    logLine(outDir,'subjective-start '+await js("document.querySelector('.page.active').id+'/'+STATE.paperKey+'/'+STATE.paper.questions.length"));
    await js("(function(){var ta=document.getElementById('subj-textarea');ta.value='本案中乙符合民法典第三百一十一条善意取得条件。';ta.dispatchEvent(new Event('input',{bubbles:true}));})()"); await sleep(200);
    await js("document.getElementById('law-keyword').value='善意取得';document.getElementById('law-search-btn').click()"); await sleep(250);
    await js("var it=document.querySelectorAll('#law-results .law-item'); if(it.length) it[0].click();"); await sleep(200);
    await check('1024x768-主观题'); await shot('1024x768-主观题-字数与法条左栏');
    await js("document.getElementById('subj-submit').click()"); await sleep(200); await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(200); await js("document.querySelectorAll('#modal-actions button')[1].click()"); await sleep(500);
    await js("document.getElementById('next-paper-modal').classList.remove('open');document.getElementById('review-home').click();document.getElementById('mode-practice').click()"); await sleep(250);
    await js("document.getElementById('to-history').click()"); await sleep(300);
    for(const [w,h] of [[1024,768],[1280,720],[1440,900]]){ vp(w,h); await sleep(250); await check(w+'x'+h+'-成绩记录'); await shot(w+'x'+h+'-成绩记录'); }
    try{ await js("if(typeof clearDraft==='function') clearDraft();"); }catch(e){}
    await netAssert();
    logLine(outDir,'SELFTEST DONE');
    setTimeout(function(){ try{ examActive=false; app.quit(); }catch(e){} }, 600);
  })().catch(e=>logLine(outDir,'SELFTEST ERROR '+e.message));
}
ipcMain.on('exam-state', (e, state) => { examActive = !!state && !!state.inExam; });
function draftPath(){ return dataFile('未交卷草稿.json'); }
function wrongPath(){ return dataFile('错题本.json'); }
function lawsDirPath(){ try { return path.resolve(__dirname, '..', '..', '..', '..', 'laws'); } catch(e) { return null; } }
ipcMain.handle('load-laws', () => {
  try {
    var dir=lawsDirPath(); if(!dir) return [];
    var man=safeJsonRead(path.join(dir,'manifest.json'), null);
    if(!man || !Array.isArray(man.files)) return [];
    var out=[];
    man.files.forEach(function(f){ var d=safeJsonRead(path.join(dir,f), null); if(d && d.name && Array.isArray(d.articles)) out.push(d); });
    return out;
  } catch(e) { logError('LOAD-LAWS', e); return []; }
});
ipcMain.on('load-wrongbook-sync', (e) => { var r=safeJsonRead(wrongPath(), []); e.returnValue=Array.isArray(r)?r:[]; });
ipcMain.handle('load-wrongbook', () => { var r=safeJsonRead(wrongPath(), []); return Array.isArray(r)?r:[]; });
ipcMain.on('save-wrongbook', (e, arr) => { safeJsonWrite(wrongPath(), Array.isArray(arr)?arr:[]); });
ipcMain.on('clear-wrongbook', () => { safeRemove(wrongPath()); });
ipcMain.on('save-draft', (e, d) => { safeJsonWrite(draftPath(), d || {}); });
ipcMain.on('clear-draft', () => { safeRemove(draftPath()); });
ipcMain.handle('load-draft', () => { return safeJsonRead(draftPath(), null); });
ipcMain.on('load-draft-sync', (e) => { e.returnValue = safeJsonRead(draftPath(), null); });
ipcMain.on('load-records-sync', (e) => { var r=safeJsonRead(recordsPath(),[]); e.returnValue=Array.isArray(r)?r:[]; });
ipcMain.handle('load-records', () => { var r=safeJsonRead(recordsPath(),[]); return Array.isArray(r)?r:[]; });
ipcMain.on('save-record', (e, rec) => { var p=recordsPath(), arr=safeJsonRead(p,[]); if(!Array.isArray(arr)) arr=[]; arr.unshift(rec); if(arr.length>300) arr=arr.slice(0,300); safeJsonWrite(p,arr); });
ipcMain.on('clear-records', () => { safeRemove(recordsPath()); });
ipcMain.on('quit-app', () => { examActive=false; app.quit(); });
ipcMain.handle('app-info', () => { var d=null; try{ d=app.getPath('userData'); }catch(e){} return { version:app.getVersion(), name:'法考全真机考模拟器', dataDir:d||dataDir()||fallbackDir() }; });
app.whenReady().then(() => { session.defaultSession.webRequest.onBeforeRequest((details, cb) => { const u=details.url||''; if(u.startsWith('file://')||u.startsWith('devtools://')||u.startsWith('blob:')||u.startsWith('data:')) return cb({cancel:false}); logError('NETWORK-BLOCKED', u); cb({cancel:true}); }); createWindow(); app.on('activate', () => { if(BrowserWindow.getAllWindows().length===0) createWindow(); }); });
app.on('window-all-closed', () => { app.quit(); });
app.on('before-quit', () => { examActive = false; });
