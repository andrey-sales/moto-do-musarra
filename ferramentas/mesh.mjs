import {load} from './blend.mjs';
export function catmull(m){const {v,f}=m;const fp=f.map(q=>[0,1,2].map(k=>q.reduce((s,i)=>s+v[i][k],0)/q.length));const E=new Map();
 const vf=v.map(()=>[]),ve=v.map(()=>[]);
 f.forEach((q,fi)=>q.forEach((a,i)=>{const c=q[(i+1)%q.length],k=a<c?a+'_'+c:c+'_'+a;let e=E.get(k);if(!e){e={a,c,f:[],k};E.set(k,e);ve[a].push(e);ve[c].push(e)}e.f.push(fi);vf[a].push(fi)}));
 const nv=[];v.forEach((p,i)=>{const n=vf[i].length;const bd=ve[i].filter(e=>e.f.length!==2);if(!n){nv.push(p);return}
  if(bd.length){if(bd.length===2){const o=bd.map(e=>v[e.a===i?e.c:e.a]);nv.push([0,1,2].map(k=>p[k]*.75+(o[0][k]+o[1][k])/8))}else nv.push(p);return}
  const m=ve[i].length;nv.push([0,1,2].map(k=>{const F=vf[i].reduce((s,x)=>s+fp[x][k],0)/n,R=ve[i].reduce((s,e)=>s+(v[e.a][k]+v[e.c][k])/2,0)/m;return(F+2*R+(m-3)*p[k])/m}))});
 const fo=nv.length;nv.push(...fp);for(const e of E.values()){e.i=nv.length;nv.push([0,1,2].map(k=>e.f.length===2?(v[e.a][k]+v[e.c][k]+fp[e.f[0]][k]+fp[e.f[1]][k])/4:(v[e.a][k]+v[e.c][k])/2))}
 const g=(a,c)=>E.get(a<c?a+'_'+c:c+'_'+a).i;const nf=[];f.forEach((q,fi)=>q.forEach((a,i)=>nf.push([a,g(a,q[(i+1)%q.length]),fo+fi,g(q[(i+q.length-1)%q.length],a)])));return{v:nv,f:nf}}
export function meshes(file,lv=1){const L=load(file),{get,map,structs,by}=L,out=[];
 for(const x of L.blocks.filter(x=>x.code==='OB')){const g=k=>get('Object',x.pos,k);if(g('type')!==1)continue;const d=map.get(g('data')),m=k=>get('Mesh',d.pos,k);
  const mv=map.get(m('mvert')),mp=map.get(m('mpoly')),ml=map.get(m('mloop'));let v=[],f=[];
  for(let i=0;i<m('totvert');i++)v.push(get('MVert',mv.pos+i*by.MVert.size,'co'));
  for(let i=0;i<m('totpoly');i++){const p=mp.pos+i*by.MPoly.size,s=get('MPoly',p,'loopstart'),n=get('MPoly',p,'totloop');f.push(Array.from({length:n},(_,j)=>get('MLoop',ml.pos+(s+j)*by.MLoop.size,'v')))}
  let md=map.get(g('modifiers.first')),sub=0;while(md){const st=structs[md.sdna].name;
   if(st==='MirrorModifierData'){const fl=get(st,md.pos,'flag'),tol=get(st,md.pos,'tolerance');for(let ax=0;ax<3;ax++)if(fl&(8<<ax)){const n=v.length,mpi=v.map((p,i)=>{if(Math.abs(p[ax])<=tol){p[ax]=0;return i}const q=[...p];q[ax]*=-1;v.push(q);return v.length-1});f=f.concat(f.map(q=>q.map(i=>mpi[i]).reverse()))}}
   if(st==='SubsurfModifierData')sub=1;md=map.get(get('ModifierData',md.pos,'next'))}
  let r={v,f};if(sub)for(let i=0;i<lv;i++)r=catmull(r);const M=g('obmat');
  r.v=r.v.map(q=>[0,1,2].map(k=>M[k]*q[0]+M[4+k]*q[1]+M[8+k]*q[2]+M[12+k]));out.push({name:g('id.name').slice(2),...r})}
 return out}
