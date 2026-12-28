
const fs=require('fs'), path=require('path');
const base=path.resolve(__dirname,'..');
const rel=path.join(base,'release','法考全真机考模拟器');
const q=JSON.parse(fs.readFileSync(path.join(rel,'题库','questions.json'),'utf8'));
const stats={papers:q.papers.map(p=>({key:p.key,name:p.name,minutes:p.minutes,n:p.questions.length,
  single:p.questions.filter(x=>x.type==='single').length,multi:p.questions.filter(x=>x.type==='multi').length,
  indef:p.questions.filter(x=>x.type==='indef').length,subj:p.questions.filter(x=>['case','doc','essay'].indexOf(x.type)>=0).length})),
  laws:q.laws.length, docs:Object.keys(q.docs)};
const exe=path.join(rel,'程序','法考全真机考模拟器-win32-x64','法考全真机考模拟器.exe');
const html=path.join(rel,'app','index.html');
const shots=fs.readdirSync(path.join(base,'shots','打包版')).filter(f=>f.endsWith('.png'));
console.log(JSON.stringify({stats, exe:fs.existsSync(exe), exeMB:+(fs.statSync(exe).size/1048576).toFixed(1),
  htmlKB:+(fs.statSync(html).size/1024).toFixed(1), shots:shots.length, shotsList:shots}, null, 1));
