import fs from 'fs';
export function load(file){
  const b=fs.readFileSync(file); const P=b[7]===0x5f?4:8;
  if(b[8]!==0x76) throw Error('big endian');
  const blocks=[]; let o=12, sd;
  const ptr=p=>P===4?b.readUInt32LE(p):Number(b.readBigUInt64LE(p));
  while(o<b.length){const code=b.toString('latin1',o,o+4).replace(/\0/g,'');const size=b.readUInt32LE(o+4),old=ptr(o+8),sdna=b.readUInt32LE(o+8+P),nr=b.readUInt32LE(o+12+P);
    const bl={code,size,old,sdna,nr,pos:o+16+P};blocks.push(bl);if(code==='DNA1')sd=bl;if(code==='ENDB')break;o=bl.pos+size;}
  let p=sd.pos+8; const al=()=>{p=sd.pos+((p-sd.pos+3)&~3)};
  const strs=()=>{const n=b.readUInt32LE(p);p+=4;const a=[];for(let i=0;i<n;i++){let e=b.indexOf(0,p);a.push(b.toString('latin1',p,e));p=e+1}al();p+=4;return a};
  const names=strs(),types=strs(); const tl=types.map((_,i)=>b.readUInt16LE(p+2*i)); p+=2*types.length; al(); p+=4;
  const ns=b.readUInt32LE(p);p+=4; const structs=[],by={};
  for(let i=0;i<ns;i++){const t=b.readUInt16LE(p),n=b.readUInt16LE(p+2);p+=4;let off=0;const f={};
    for(let j=0;j<n;j++){const ty=b.readUInt16LE(p),nm=names[b.readUInt16LE(p+2)];p+=4;const isP=/^\(?\*/.test(nm);const cnt=[...nm.matchAll(/\[(\d+)\]/g)].reduce((a,m)=>a*+m[1],1);
      f[nm.replace(/[*()]|\[\d+\]/g,'')]={off,type:types[ty],isP,cnt,len:tl[ty]};off+=(isP?P:tl[ty])*cnt}
    structs.push(by[types[t]]={name:types[t],size:tl[t],f});}
  const map=new Map(blocks.map(x=>[x.old,x]));
  map.delete(0);
  const get=(st,pos,path)=>{const [h,...r]=path.split('.');const f=by[st].f[h];if(!f)return undefined;const q=pos+f.off;
    if(r.length)return get(f.type,q,r.join('.'));
    if(f.isP){return f.cnt>1?Array.from({length:f.cnt},(_,i)=>ptr(q+i*P)):ptr(q)}
    if(f.type==='char'&&f.cnt>1){const s=b.toString('latin1',q,q+f.cnt);return s.split('\0')[0]}
    const rd={float:i=>b.readFloatLE(q+4*i),int:i=>b.readInt32LE(q+4*i),short:i=>b.readInt16LE(q+2*i),char:i=>b.readInt8(q+i)}[f.type]; if(!rd)return q;
    return f.cnt>1?Array.from({length:f.cnt},(_,i)=>rd(i)):rd(0)};
  return {b,P,blocks,structs,by,map,get,ptr};
}
