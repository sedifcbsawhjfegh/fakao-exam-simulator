
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..','release','法考全真机考模拟器');
const types={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.txt':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);
  if(p==='/') p='/app/index.html';
  const f=path.join(root,p);
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end('404'); }
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});
  res.end(fs.readFileSync(f));
}).listen(8730,'127.0.0.1',()=>console.log('listening 8730'));
