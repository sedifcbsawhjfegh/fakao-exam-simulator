
const fs=require('fs'),path=require('path');
const out=process.argv[2];
const S=64;
function px(x,y){return y*S+x;}
const buf=Buffer.alloc(S*S*4);
function set(x,y,r,g,b,a){
  if(x<0||y<0||x>=S||y>=S)return;
  const i=px(x,y)*4;buf[i]=r;buf[i+1]=g;buf[i+2]=b;buf[i+3]=a;
}
function line(x0,y0,x1,y1,thick,r,g,b,a){
  const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*3+1;
  for(let i=0;i<=steps;i++){
    const t=i/steps,x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);
    for(let dy=-thick;dy<=thick;dy++)for(let dx=-thick;dx<=thick;dx++) if(dx*dx+dy*dy<=thick*thick) set(x+dx,y+dy,r,g,b,a);
  }
}
function circle(cx,cy,rad,thick,r,g,b,a){
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const d=Math.hypot(x-cx,y-cy);
    if(Math.abs(d-rad)<=thick) set(x,y,r,g,b,a);
  }
}
function rect(x0,y0,x1,y1,r,g,b,a){
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++) set(x,y,r,g,b,a);
}
// 圆角浅蓝底 + 深蓝边框
for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const cx=x-S/2, cy=y-S/2, rr=Math.hypot(Math.max(Math.abs(cx)-22,0),Math.max(Math.abs(cy)-22,0));
  if(rr<=10){ set(x,y,25,58,110,255); }
  else if(rr<=8.5){ set(x,y,238,244,252,255); }
}
// 天平立柱与底座（深蓝）
line(32,16,32,50,1.6,25,58,110,255);
rect(20,50,44,53,25,58,110,255);
rect(16,54,48,57,25,58,110,255);
// 横梁
line(13,22,51,22,1.4,25,58,110,255);
circle(32,22,2.5,1.2,178,132,32,255);
// 左右秤盘吊绳与托盘
for(const cx of [16,48]){
  line(cx,22,cx-6,37,0.9,25,58,110,255);
  line(cx,22,cx+6,37,0.9,25,58,110,255);
  line(cx-8,37,cx+8,37,1.2,25,58,110,255);
  line(cx-6,37,cx-3,41,0.9,25,58,110,255);
  line(cx+6,37,cx+3,41,0.9,25,58,110,255);
  line(cx-3,41,cx+3,41,1.0,178,132,32,255);
}
// 顶部小圆点（法徽意象）
circle(32,11,3,1.2,178,132,32,255);
// 构造 ICO：PNG 内嵌（Vista+ 支持）
function pngChunk(type,data){
  const len=Buffer.alloc(4);len.writeUInt32BE(data.length,0);
  const t=Buffer.from(type,'ascii');
  const crcT=Buffer.concat([t,data]);
  let c=0xffffffff;
  for(const b of crcT){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^(0xedb88320&-(c&1));}
  const crc=Buffer.alloc(4);crc.writeUInt32BE((c^0xffffffff)>>>0,0);
  return Buffer.concat([len,t,data,crc]);
}
function zlibStore(raw){
  // 手写 zlib：无压缩 stored block，简单可靠
  const out=[0x78,0x01];
  let off=0;
  while(off<raw.length){
    const len=Math.min(65535,raw.length-off);
    const n=Buffer.alloc(2);n.writeUInt16LE(len,0);const nn=Buffer.alloc(2);nn.writeUInt16LE(~len&0xffff,0);
    out.push(0,len&0xff,(len>>8)&0xff,(~len)&0xff,((~len)>>8)&0xff);
    for(let i=0;i<len;i++)out.push(raw[off+i]);
    off+=len;
  }
  let ad=0;for(const b of out)ad=(ad+b)&0xffffffff;
  const f=Buffer.alloc(4);f.writeUInt32BE(ad,0);
  return Buffer.from(out.concat([f[0],f[1],f[2],f[3]]));
}
// BMP 行：BGRA + filter 0
const scan=Buffer.alloc((S*4+1)*S);
for(let y=0;y<S;y++){
  scan[y*(S*4+1)]=0;
  for(let x=0;x<S;x++){
    const si=px(x,y)*4, di=y*(S*4+1)+1+x*4;
    scan[di]=buf[si+2];scan[di+1]=buf[si+1];scan[di+2]=buf[si];scan[di+3]=buf[si+3];
  }
}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(S,0);ihdr.writeUInt32BE(S,4);ihdr[8]=8;ihdr[9]=6;ihdr[10]=0;ihdr[11]=0;ihdr[12]=0;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlibStore(scan)),pngChunk('IEND',Buffer.alloc(0))]);
// ICO 用 BMP DIB（兼容性最好，含 AND 掩码）
const dibHeader=Buffer.alloc(40);
dibHeader.writeUInt32LE(40,0);dibHeader.writeInt32LE(S,4);dibHeader.writeInt32LE(S*2,8);
dibHeader.writeUInt16LE(1,12);dibHeader.writeUInt16LE(32,14);dibHeader.writeUInt32LE(0,16);
dibHeader.writeUInt32LE(S*S*4,20);
const andMask=Buffer.alloc(S*4*S);
const dib=Buffer.concat([dibHeader,scan,andMask]);
const icoHeader=Buffer.alloc(6);icoHeader.writeUInt16LE(0,0);icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(1,4);
const entry=Buffer.alloc(16);entry[0]=S;entry[1]=S;entry[2]=0;entry[3]=0;
entry.writeUInt16LE(1,4);entry.writeUInt16LE(32,6);entry.writeUInt32LE(dib.length,8);entry.writeUInt32LE(22,12);
fs.writeFileSync(out,Buffer.concat([icoHeader,entry,dib]));
fs.writeFileSync(out.replace(/\.ico$/,'.png'),png);
console.log('ICO',fs.statSync(out).size,'PNG',fs.statSync(out.replace(/\.ico$/,'.png')).size);
