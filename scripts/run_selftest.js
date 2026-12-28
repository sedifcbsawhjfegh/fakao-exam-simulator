
const {spawn}=require('child_process'), fs=require('fs'), path=require('path');
const base=path.resolve(__dirname,'..');
const exeDir=path.join(base,'release','法考全真机考模拟器','程序','法考全真机考模拟器-win32-x64');
const exe=path.join(exeDir,'法考全真机考模拟器.exe');
const shots=path.join(base,'shots');
if(!fs.existsSync(shots)) fs.mkdirSync(shots,{recursive:true});
const p=spawn(exe,['--selftest',shots],{cwd:exeDir});
let log='';
p.stdout.on('data',d=>log+=d.toString());
p.stderr.on('data',d=>log+=d.toString());
setTimeout(()=>{
  console.log('--- app log ---'); console.log(log.slice(0,3000));
  const files=fs.readdirSync(shots).map(f=>f+' '+fs.statSync(path.join(shots,f)).size);
  console.log('--- shots ('+files.length+') ---'); console.log(files.join('\n'));
  try{ p.kill(); }catch(e){}
  process.exit(0);
}, 40000);
