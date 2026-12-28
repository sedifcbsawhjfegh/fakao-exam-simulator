
const {spawn}=require('child_process'), fs=require('fs'), path=require('path');
const base=path.resolve(__dirname,'..');
const exeDir=path.join(base,'release','法考全真机考模拟器','程序','法考全真机考模拟器-win32-x64');
const exe=path.join(exeDir,'法考全真机考模拟器.exe');
const shots=path.join(base,'shots','打包版');
for(const f of fs.readdirSync(shots)) { try{fs.unlinkSync(path.join(shots,f));}catch(e){} }
const p=spawn(exe,['--selftest',shots],{cwd:exeDir});
let log=''; p.stdout.on('data',d=>log+=d.toString()); p.stderr.on('data',d=>log+=d.toString());
setTimeout(()=>{
  console.log('log:', log.slice(0,1200));
  const files=fs.readdirSync(shots).map(f=>f+' '+fs.statSync(path.join(shots,f)).size);
  console.log('shots('+files.length+'):'); console.log(files.join('\n'));
  try{p.kill();}catch(e){}
  process.exit(0);
}, 40000);
