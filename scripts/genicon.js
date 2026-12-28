
const fs=require('fs'), zlib=require('zlib'), path=require('path');
const S=256;
const px=Buffer.alloc(S*S*4,0);
function set(x,y,r,g,b,a){ if(x<0||y<0||x>=S||y>=S) return; const i=(y*S+x)*4; px[i]=r;px[i+1]=g;px[i+2]=b;px[i+3]=a; }
const NAVY=[26,60,110,255], WHITE=[255,255,255,255], GOLD=[214,175,62,255];
// 圆角底
function rounded(x,y,r){
  const m=18;
  const cx=Math.min(Math.max(x,m),S-m), cy=Math.min(Math.max(y,m),S-m);
  return (x-m)*(x-m)+(y-m)*(y-m) > r*r && Math.abs(x-m)>0 && (x<m||x>S-m) && (y<m||y>S-m) ? false : true;
}
for(let y=0;y<S;y++) for(let x=0;x<S;x++){
  const inR = (()=>{ const m=18,r=40; const dx=x<m?m-x:(x>S-m?x-(S-m):0); const dy=y<m?m-y:(y>S-m?y-(S-m):0); return (dx*dx+dy*dy)<=r*r || (x>=m&&x<=S-m)||(y>=m&&y<=S-m); })();
  if(inR) set(x,y,NAVY[0],NAVY[1],NAVY[2],255);
}
// 天平：立柱
for(let y=76;y<196;y++) for(let x=124;x<132;x++) set(x,y,WHITE[0],WHITE[1],WHITE[2],255);
// 横梁
for(let y=96;y<104;y++) for(let x=52;x<204;x++) set(x,y,WHITE[0],WHITE[1],WHITE[2],255);
// 两侧吊盘（梯形/碗状）
function pan(cx){
  for(let y=104;y<126;y++){
    const w=Math.round(30-(y-104)*0.75);
    for(let x=cx-w;x<cx+w;x++) if(x>=0&&x<S) set(x,y,WHITE[0],WHITE[1],WHITE[2],255);
  }
}
pan(74); pan(182);
// 底座
for(let y=196;y<208;y++) for(let x=96;x<160;x++) set(x,y,GOLD[0],GOLD[1],GOLD[2],255);
// 顶部圆点
for(let y=56;y<76;y++) for(let x=116;x<140;x++){ const d=(x-128)*(x-128)+(y-66)*(y-66); if(d<=98) set(x,y,WHITE[0],WHITE[1],WHITE[2],255); }
// PNG 编码
function chunk(type,data){ const len=Buffer.alloc(4); len.writeUInt32BE(data.length); const t=Buffer.from(type,'ascii'); const crcT=require('zlib').crc32? null:null;
  let crc=0xffffffff; const buf=Buffer.concat([t,data]); for(const b of buf){ crc^=b; for(let k=0;k<8;k++) crc = (crc>>>1) ^ (0xEDB88320 & -(crc&1)); } crc=(crc^0xffffffff)>>>0;
  const c=Buffer.alloc(4); c.writeUInt32BE(crc>>>0); return Buffer.concat([len,t,data,c]); }
const raw=Buffer.alloc((S*4+1)*S);
for(let y=0;y<S;y++){ raw[y*(S*4+1)]=0; px.copy(raw,y*(S*4+1)+1,y*S*4,(y+1)*S*4); }
const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(S,0); ihdr.writeUInt32BE(S,4); ihdr[8]=8; ihdr[9]=6; 
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
const out=path.resolve(__dirname,'electron-app');
fs.mkdirSync(path.join(out,'build'),{recursive:true});
fs.writeFileSync(path.join(out,'icon.png'),png);
// ICO 容器（PNG 负载，256x256）
const ico=Buffer.alloc(6+16);
ico.writeUInt16LE(0,0); ico.writeUInt16LE(1,2); ico.writeUInt16LE(1,4);
ico[6]=0; ico[7]=0; ico[8]=0; ico[9]=0; ico.writeUInt16LE(1,10); ico.writeUInt16LE(32,12);
ico.writeUInt32LE(png.length,14); ico.writeUInt32LE(22,18);
fs.writeFileSync(path.join(out,'build','icon.ico'),Buffer.concat([ico,png]));
console.log('icon bytes', png.length);
