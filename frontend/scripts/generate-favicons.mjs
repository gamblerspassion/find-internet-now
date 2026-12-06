// Deterministic raster companions to public/favicon.svg; no added dependencies.
import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../public/',import.meta.url));
const colors=[[11,25,43,255],[168,241,212,255],[0,0,0,0]];
// Same circle/tangent pin and round-ended Wi-Fi arcs as favicon.svg.
const pinR=10,pinY=12.5,tipY=29,joinY=pinY+pinR*pinR/(tipY-pinY),joinX=Math.sqrt(pinR*pinR-(joinY-pinY)**2);
function arc(x,y,r){
 const dx=x-17,dy=y-18.5,d=Math.hypot(dx,dy),end=r/Math.sqrt(2);
 return (dy<0&&Math.abs(dx)<=-dy&&Math.abs(d-r)<=1.2)||Math.hypot(dx-end,dy+end)<=1.2||Math.hypot(dx+end,dy+end)<=1.2;
}
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([head,name,data,tail]);}
function color(x,y){
 const dx=x-17,dy=y-17;
 if(Math.hypot(Math.max(Math.abs(dx)-10,0),Math.max(Math.abs(dy)-10,0))>7)return colors[2];
 const inside=dx*dx+(y-pinY)**2<=pinR*pinR||(y>=joinY&&y<=tipY&&Math.abs(dx)<=joinX*(tipY-y)/(tipY-joinY));
 if(!inside)return colors[0];
 return arc(x,y,7.8)||arc(x,y,4.5)||Math.hypot(dx,y-18.5)<=1.6?colors[0]:colors[1];
}
function png(n){
 const raw=Buffer.alloc(n*(1+4*n)),h=Buffer.alloc(13);
 h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=6;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const sum=[0,0,0,0];for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){const c=color((x+(sx+.5)/4)*34/n,(y+(sy+.5)/4)*34/n);for(let k=0;k<4;k++)sum[k]+=c[k];}const offset=y*(1+4*n)+1+x*4;for(let k=0;k<4;k++)raw[offset+k]=Math.round(sum[k]/16);}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const sizes=[16,32,48,180,192,512],images=new Map(sizes.map(n=>[n,png(n)]));
for(const [n,name] of [[16,'favicon-16x16.png'],[32,'favicon-32x32.png'],[48,'favicon-48x48.png'],[180,'apple-touch-icon.png'],[192,'android-chrome-192x192.png'],[512,'android-chrome-512x512.png']])fs.writeFileSync(dir+name,images.get(n));
const icoSizes=[16,32,48],header=Buffer.alloc(6+16*icoSizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(icoSizes.length,4);let offset=header.length;
for(const [i,n] of icoSizes.entries()){const p=6+16*i,img=images.get(n);header[p]=n;header[p+1]=n;header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);header.writeUInt32LE(img.length,p+8);header.writeUInt32LE(offset,p+12);offset+=img.length;}
fs.writeFileSync(dir+'favicon.ico',Buffer.concat([header,...icoSizes.map(n=>images.get(n))]));
console.log('Generated FIN raster favicon set.');
