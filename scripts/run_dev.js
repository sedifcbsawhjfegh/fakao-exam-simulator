
const {spawn}=require('child_process'), fs=require('fs'), path=require('path');
const base=path.resolve(__dirname,'..');
const appDir=path.join(base,'build','electron-app');
const shots=path.join(base,'shots');
if(!fs.existsSync(shots)) fs.mkdirSync(shots,{recursive:true});
for(const f of fs.readdirSync(shots)) { try{fs.unlinkSync(path.join(shots,f));}catch(e){} }
fs.copyFileSync(path.join(base,'release','法考全真机考模拟器','app','index.html'), path.join(appDir,'index.html'));
const exe=path.join(appDir,'node_modules','electron','dist','electron.exe');
const p=spawn(exe,[appDir,'--selftest',shots],{cwd:appDir});
let log='';
p.stdout.on('data',d=>log+=d.toString());
p.stderr.on('data',d=>log+=d.toString());
setTimeout(()=>{
  console.log('--- log ---'); console.log(log.slice(0,2500));
  const files=fs.readdirSync(shots).map(f=>f+' '+fs.statSync(path.join(shots,f)).size);
  console.log('--- shots('+files.length+') ---'); console.log(files.join('\n'));
  try{p.kill();}catch(e){}
  process.exit(0);
}, 45000);
