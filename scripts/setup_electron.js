
const fs=require('fs'), path=require('path'), cp=require('child_process');
const appDir=path.resolve(__dirname,'electron-app');
const zip=path.join(appDir,'electron.zip');
const dist=path.join(appDir,'node_modules','electron','dist');
if(!fs.existsSync(zip)) { console.error('zip missing'); process.exit(1); }
if(fs.existsSync(dist)) fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist,{recursive:true});
console.log('extracting...');
cp.spawnSync('powershell',['-NoProfile','-Command','Expand-Archive -LiteralPath "'+zip+'" -DestinationPath "'+dist+'" -Force'],{stdio:'inherit'});
// zip 内顶层目录为 electron-v33.4.11-win32-x64
const entries=fs.readdirSync(dist);
if(entries.length===1 && fs.statSync(path.join(dist,entries[0])).isDirectory()){
  const inner=path.join(dist,entries[0]);
  for(const f of fs.readdirSync(inner)) fs.renameSync(path.join(inner,f), path.join(dist,f));
  fs.rmdirSync(inner);
}
fs.writeFileSync(path.join(appDir,'node_modules','electron','path.txt'),'electron.exe','utf8');
console.log('electron.exe present:', fs.existsSync(path.join(dist,'electron.exe')));
// 打包缓存：把 zip 放进 @electron/get 缓存目录，避免运行时访问 GitHub
const cache=path.resolve(__dirname,'electron-cache');
fs.mkdirSync(cache,{recursive:true});
fs.copyFileSync(zip, path.join(cache,'electron-v33.4.11-win32-x64.zip'));
console.log('cache ready:', path.join(cache,'electron-v33.4.11-win32-x64.zip'));
