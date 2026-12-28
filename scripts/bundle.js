
const fs=require('fs'), path=require('path');
const root=path.resolve(__dirname,'..');
const rd=p=>fs.readFileSync(path.join(root,p),'utf8');
const loadAll=(f)=>JSON.parse(rd(f));
const singles=[].concat(loadAll('data/obj_single.json'),loadAll('data/obj_single_b.json'),loadAll('data/obj_single_c.json'),loadAll('data/obj_single_d.json'),loadAll('data/obj_single_e.json'),loadAll('data/obj_single_f.json'));
const multis=[].concat(loadAll('data/obj_multi.json'),loadAll('data/obj_multi_b.json'),loadAll('data/obj_multi_c.json'),loadAll('data/obj_multi_d.json'),loadAll('data/obj_multi_e.json'));
const indefs=[].concat(loadAll('data/obj_indef.json'),loadAll('data/obj_indef_b.json'));
const subjective=loadAll('data/subjective5.json').concat(loadAll('data/subjective_add7.json'));
const extra1=loadAll('data/extra_obj1.json');
const extra2=loadAll('data/extra_obj2.json');
const realObj1Raw=loadAll('data/real_obj1.json');
const realObj2Raw=loadAll('data/real_obj2.json');
const realObj3Raw=loadAll('data/real_obj3.json');
const realObj4Raw=loadAll('data/real_obj4.json');
const realSubj=loadAll('data/real_subj.json');
const pendingReal=loadAll('data/pending_real.json');
const laws=loadAll('data/laws.json');
const docs=loadAll('data/docs.json');
const VERSION='3.1.1';

/* 统一清理选项文字自带的 "A." 前缀，并保证字段完整；v2.0.0 起每道题带 kind（题目性质）与 src（来源） */
const stripOpt=function(q){ if(q&&q.options){ q.options=q.options.map(function(o){ return String(o).replace(/^[A-Da-d][\.、．)）]\s*/,''); }); } if(q){ if(!q.tag) q.tag='示例题（非真题）'; if(!q.kind) q.kind='示例题'; if(!q.src) q.src='内置示例题库（自编，非真题）'; if(!q.points) q.points=(q.type==='single')?1:2; } return q; };
[singles,multis,indefs,subjective,extra1,extra2].forEach(function(arr){ arr.forEach(stripOpt); });
/* v2.6.0 主观题真题回忆版（2019–2021，独角兽教育，含逐题参考答案）：并入主观题库，保留 kind=真题回忆版 与 slot（essay/case/opt-admin/opt-business） */
realSubj.forEach(function(q){ q.kind='真题回忆版'; q.tag='真题（回忆版）'; if(!q.srcShort) q.srcShort='独角兽教育'; if(q.points==null) q.points=0; if(!q.slot) q.slot='case'; });
realSubj.forEach(function(q){ subjective.push(q); });
var subjRealN=realSubj.length, subjExN=subjective.length-subjRealN;
var subjRealYears=Object.keys(realSubj.reduce(function(m,q){ m[q.year]=1; return m; },{})).sort().join('、');
/* v2.5.0 真题回忆版：独立归一化（kind=真题回忆版，标签不再写「示例题」），不参与 RECLASS / isPaper 过滤（卷别由来源确定） */
function normReal(q){ if(q.options){ q.options=q.options.map(function(o){ return String(o).replace(/^[A-Da-d][\.、．)）]\s*/,''); }); } q.tag='真题（回忆版）'; if(!q.kind) q.kind='真题回忆版'; if(!q.points) q.points=(q.type==='single')?1:2; if(q.src&&!q.srcShort){ q.srcShort=String(q.src).split(' ')[0].replace(/（.*$/,''); } return q; }
[realObj1Raw,realObj2Raw,realObj3Raw,realObj4Raw].forEach(function(arr){ arr.forEach(normReal); });

/* R3：按 2026 司法部公告(六)官方学科口径细化旧粗分标签 */
var RECLASS={
  'M032':'国际私法','M033':'民事诉讼法（含仲裁制度）','M070':'国际法',
  'S061':'国际法','S062':'国际法','I026':'国际法','I027':'国际法','I030':'国际法',
  'N143':'国际法','N144':'国际法','N145':'国际法','N149':'国际法','N150':'国际法',
  'I032':'国际经济法','I031':'国际私法','N146':'国际私法','N147':'国际经济法','N148':'国际经济法',
  'N246':'国际私法','N247':'国际经济法','M071':'国际私法','M072':'国际经济法',
  'N241':'劳动与社会保障法','M075':'劳动与社会保障法','I035':'劳动与社会保障法',
  'N239':'经济法','N240':'经济法','N244':'经济法','N245':'经济法',
  'M074':'环境资源法','N242':'商法','N231':'商法','N232':'商法','N233':'商法',
  'N234':'经济法','N235':'商法','N236':'商法','N237':'商法','N238':'商法','N243':'商法',
  'M073':'知识产权法','I036':'知识产权法',
  'N138':'宪法','N139':'宪法','N140':'宪法','N141':'宪法','N142':'司法制度和法律职业道德',
  'S059':'宪法','S060':'宪法','M030':'宪法','M031':'法理学','I028':'习近平法治思想','I029':'法理学'
};
[singles,multis,indefs,extra1,extra2].forEach(function(arr){ arr.forEach(function(q){ if(RECLASS[q.id]) q.subject=RECLASS[q.id]; }); });


/* 客观题两卷：各 100 题 150 分（单选 50×1 + 多选 35×2 + 不定项 15×2），各 180 分钟 */
function buildPaper(key,name,si,mi,ii){
  const s=singles.slice(si,si+50).map(function(q,i){ q.points=1; return q; });
  const m=multis.slice(mi,mi+35).map(function(q){ q.points=2; return q; });
  const n=indefs.slice(ii,ii+15).map(function(q){ q.points=2; return q; });
  const questions=[].concat(s,m,n);
  return {key:key,type:'objective',name:name,minutes:180,
    officialTotal:150, officialCount:100,
    sections:'题型：单项选择题 50 题×1 分、多项选择题 35 题×2 分、不定项选择题 15 题×2 分',
    sampleNote:'（本卷为示例题库，题量与结构与官方一致）',
    questions:questions};
}
const obj1=buildPaper('obj1','客观题 · 试卷一',0,0,0);
const obj2=buildPaper('obj2','客观题 · 试卷二',50,35,15);
/* 扩展题库：整卷仍为 100 题 150 分官方结构（开考时从本卷题库随机抽 100 题），专项练习使用本卷全部题库 */
function attachBank(paper, extra, label){
  paper.questions=paper.questions.concat(extra);
  paper.bankCount=paper.questions.length;
  paper.officialCount=100; paper.officialTotal=150;
  paper.sampleNote='（本卷题库 '+paper.bankCount+' 题：原有 100 题 + 扩展 '+extra.length+' 题；全真整卷按官方结构随机抽取 100 题：单选 50 + 多选 35 + 不定项 15）';
  return paper;
}
/* 官方科目归属：试卷一保留国际法；国际私法、国际经济法题归试卷二（2026 司法部公告（六）） */
var PAPER1_SUBS=['习近平法治思想','法理学','宪法','中国法律史','国际法','司法制度和法律职业道德','刑法','刑事诉讼法','行政法与行政诉讼法'];
var PAPER2_SUBS=['民法','知识产权法','商法','经济法','环境资源法','劳动与社会保障法','国际私法','国际经济法','民事诉讼法（含仲裁制度）'];
function isPaper2(q){ return PAPER2_SUBS.indexOf(String(q.subject||''))>=0; }
function isPaper1(q){ return PAPER1_SUBS.indexOf(String(q.subject||''))>=0; }
const extra1Obj1=extra1.filter(function(q){ return !isPaper2(q); });
const extra2Obj2=extra2.filter(function(q){ return !isPaper1(q); });
obj1.questions=obj1.questions.filter(function(q){ return !isPaper2(q); });
obj2.questions=obj2.questions.filter(function(q){ return !isPaper1(q); });
attachBank(obj1, extra1Obj1, '试卷一');
attachBank(obj2, extra2Obj2, '试卷二');
/* v2.5.0 把真题回忆版并入对应的卷题库（试卷一 / 试卷二），并改 sampleNote 注明真题数量 */
function attachReal(paper, real){
  paper.questions=paper.questions.concat(real);
  paper.realCount=real.length; paper.bankCount=paper.questions.length;
  var byYearYear={}; real.forEach(function(q){ byYearYear[q.year]=(byYearYear[q.year]||0)+1; });
  var ys=Object.keys(byYearYear).sort().map(function(y){ return y+' 年 '+byYearYear[y]; }).join(' / ');
  paper.sampleNote='（本卷题库 '+paper.bankCount+' 题：真题回忆版 '+real.length+' 题（'+ys+'；来源：独角兽教育 / 网易号法考别老师 / 法考锦鲤 / 头条个人整理 / iget100 午后书）+ 示例题 '+(paper.bankCount-real.length)+' 题；整卷按官方结构抽 100 题，优先抽真题：单选 50 + 多选 35 + 不定项 15）';
}
attachReal(obj1, realObj1Raw.concat(realObj3Raw.filter(function(q){ return q.paperKey==='obj1'; })).concat(realObj4Raw.filter(function(q){ return q.paperKey==='obj1'; })));
attachReal(obj2, realObj2Raw.concat(realObj3Raw.filter(function(q){ return q.paperKey==='obj2'; })).concat(realObj4Raw.filter(function(q){ return q.paperKey==='obj2'; })));
const subjPaper={key:'subj',type:'subjective',name:'主观题 · 案例分析 / 法律文书 / 论述',minutes:240,
  officialTotal:180, officialCount:5, sample:true, bankCount:subjective.length,
  sections:'题型：案例分析题、法律文书题、论述题等（整卷抽 5 题：必答 4 题 + 第 5 题行政法/商法选作二选一；满分 180 分）',
  sampleNote:'（主观题题库 '+subjective.length+' 题：真题回忆版 '+subjRealN+' 题（'+subjRealYears+' 年，独角兽教育，含参考答案）+ 示例题 '+subjExN+' 题；整卷按官方结构抽 5 题，优先抽真题；系统不自动评分）',
  questions:subjective};
const papers=[obj1,obj2,subjPaper];
const kindCount={};
[].concat(obj1.questions,obj2.questions,subjective).forEach(function(q){ kindCount[q.kind]=(kindCount[q.kind]||0)+1; });

/* v2.0.0 法条全文：按法律分文件存放在 laws/ 目录；桌面版运行时从程序目录读取，网页版把全文内嵌进 HTML */
const lawsDir=path.join(root,'laws');
let lawsFull=[], lawFiles=[];
try{
  const man=JSON.parse(fs.readFileSync(path.join(lawsDir,'manifest.json'),'utf8'));
  lawFiles=man.files||[];
  lawFiles.forEach(function(f){ lawsFull.push(JSON.parse(fs.readFileSync(path.join(lawsDir,f),'utf8'))); });
}catch(e){ console.error('laws/ 读取失败：'+e.message); }
const lawArticles=lawsFull.reduce(function(a,l){ return a+(l.articles||[]).length; },0);
if(!lawsFull.length) throw new Error('laws/ 目录缺失或为空，无法打包 v2.0.0');

const meta={name:'法考全真机考模拟器',version:VERSION,updated:new Date().toISOString().slice(0,10),
 bankTotal:obj1.questions.length+obj2.questions.length+subjective.length, objectiveBank:obj1.questions.length+obj2.questions.length, subjectiveBank:subjective.length,
 realObj1:obj1.realCount||0, realObj2:obj2.realCount||0, realTotal:(obj1.realCount||0)+(obj2.realCount||0), realSubj:subjRealN, realSubjYears:subjRealYears, realPending:(pendingReal.items||[]).length,
 lawCount:lawsFull.length, lawArticles:lawArticles, kindCount:kindCount,
 note:'客观题库 '+(obj1.questions.length+obj2.questions.length)+' 题（试卷一 '+obj1.questions.length+'：真题回忆版 '+(obj1.realCount||0)+' + 示例题 '+(obj1.questions.length-(obj1.realCount||0))+'；试卷二 '+obj2.questions.length+'：真题回忆版 '+(obj2.realCount||0)+' + 示例题 '+(obj2.questions.length-(obj2.realCount||0))+'）+ 主观题题库 '+subjective.length+' 题（真题回忆版 '+subjRealN+' 题（'+subjRealYears+' 年）+ 示例题 '+subjExN+' 题）；真题回忆版为 2022–2025 年客观题、2018–2025 年主观题考生回忆版（独角兽教育 / 233网校 / 厚大法考 / 老蔡 / 济南市中法院 / 网易号法考别老师 / 法考锦鲤 / 头条个人整理 / iget100 午后书转载 GitHub 开源题库），带 kind=真题回忆版 / year / paper / src / answerStatus 字段，整卷抽题优先抽真题；另有 '+((pendingReal.items||[]).length)+' 道未达入库标准的回忆版题目放在 真题待核.json；电子法条 '+lawsFull.length+' 部 '+lawArticles+' 条（北大法宝，国际公约 2 条摘录待人工核实）'};
const data={meta:meta,papers:papers,laws:laws,docs:docs};

const p1=rd('src/part1.html'), p2=rd('src/part2.html'), p3=rd('src/part3a.js')+'\n'+rd('src/part3b.js');
const mk=(embed)=>p1+p2+'\n<script>window.EXAM_DATA='+JSON.stringify(data)+';<\/script>\n'+(embed?'<script>window.EXAM_LAW_FULL='+JSON.stringify(lawsFull)+';<\/script>\n':'')+'<script>'+p3+'<\/script>\n</body>\n</html>\n';
const htmlDesktop=mk(false);   // 桌面版：法条全文走 laws/ 目录（preload loadLaws）
const htmlWeb=mk(true);        // 网页版：法条全文内嵌

/* 桌面版 index.html 写到 build/electron-app（发布时复制到 resources/app） */
fs.writeFileSync(path.join(root,'build','electron-app','index.html'), htmlDesktop, 'utf8');
/* 网页版写到 release 与根目录 */
const relDir=path.join(root,'release','法考全真机考模拟器');
const outHtml=path.join(relDir,'app','index.html');
fs.mkdirSync(path.dirname(outHtml),{recursive:true});
fs.writeFileSync(outHtml,htmlWeb,'utf8');
const qdir=path.join(relDir,'题库');
fs.mkdirSync(qdir,{recursive:true});
fs.writeFileSync(path.join(qdir,'questions.json'),JSON.stringify(data,null,1),'utf8');
const flat=[].concat(obj1.questions,obj2.questions,subjective);
fs.writeFileSync(path.join(qdir,'questions-importable.json'),JSON.stringify(flat,null,1),'utf8');
/* v2.5.0 真题待核：抓到但未达到入库标准的回忆版题目（不混入正式题库） */
fs.writeFileSync(path.join(qdir,'真题待核.json'),JSON.stringify(pendingReal,null,1),'utf8');
fs.writeFileSync(path.join(root,'法考全真机考模拟器.html'),htmlWeb,'utf8');
/* 法条全文 JSON 也复制到 release 的 laws/（供用户查阅/二次利用；桌面版运行时读取的是发布目录根的 laws/） */
const relLaws=path.join(relDir,'laws');
fs.mkdirSync(relLaws,{recursive:true});
['manifest.json'].concat(lawFiles).forEach(function(f){ fs.copyFileSync(path.join(lawsDir,f), path.join(relLaws,f)); });

const bySubject={};
flat.forEach(function(q){ bySubject[q.subject]=(bySubject[q.subject]||0)+1; });
const realByYear={}; [].concat(obj1.questions,obj2.questions).filter(function(q){return q.kind==='真题回忆版';}).forEach(function(q){ realByYear[q.year]=(realByYear[q.year]||0)+1; });
console.log(JSON.stringify({
 version:VERSION, obj1:obj1.questions.length, obj2:obj2.questions.length, subj:subjective.length, subjReal:subjRealN, subjRealYears:subjRealYears,
 objectiveTotal: obj1.questions.length+obj2.questions.length, total:flat.length,
 points: obj1.questions.reduce((s,q)=>s+q.points,0), laws:laws.length,
 lawsFull:lawsFull.length, lawArticles:lawArticles, kindCount:kindCount, realByYear:realByYear, bySubject:bySubject,
 htmlDesktopKB:+(Buffer.byteLength(htmlDesktop)/1024).toFixed(1), htmlWebKB:+(Buffer.byteLength(htmlWeb)/1024).toFixed(1)
},null,1));
