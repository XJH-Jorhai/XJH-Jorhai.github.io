/**
 * Her clothes, built so they are right from every angle and move with her: each garment is either grown
 * out of a surface of the base model (copied with its skin weights and pushed out along its normals) or
 * built as a real 3D shape around her and skinned to her bones. Nothing is fitted to one picture.
 *
 *   cardigan  the base model's oversized T-shirt, lavender knit, longer, a V opening at the front;
 *             balloon sleeves grown from her arms, gathered into ribbed cuffs at the wrists
 *   shirt     the T-shirt again, a hair smaller, white: it shows in the V
 *   skirt     a pleated cone from the waist to the hem, plaid, skinned to the hips and the thighs
 *   socks     grown from her shins, white and ribbed, up to where the sheet has them
 *   loafers   the base model's shoes, recoloured brown
 *
 * Heights are in the base model's rest pose (metres); the sheet's measurements (in units of the chin's
 * height C, see shape.ts) were converted with C = 1.352 and the shins' 0.875.
 */
import * as THREE from 'three';
import {MToonMaterial, VRMSpringBoneCollider, VRMSpringBoneColliderShapeCapsule, VRMSpringBoneJoint, type VRMSpringBoneColliderGroup, type VRM} from '@pixiv/three-vrm';
import {bow as ribbonBow} from './headwear';

export const CLOTHES = {
  // grey with a little lavender, as on the no-hat sheet (the palette's coat colour read too purple in 3D)
  // colours taken off the no-hat sheet (2026-11-28): a warm pinkish grey (203,193,200), its shaded side only a little
  // darker (187,176,184), the ribbed bands (placket, hem, cuffs, pocket tops) that darker grey; was a cool lavender
  // with a dark shade that turned the back navy
  coat: '#CBC1C8', coatShade: '#B2A7B0', cuff: '#B9AEB6', coatInside: '#8E8490', coatInsideFace: '#B8ADB6',
  /** How far the clothes' shade leans to the site's navy (main.ts teisu; default .42): the sheet's cloth is lit almost flat. */
  clothNavy: .15,
  shirt: '#F7F4EE', shirtShade: '#C9C3CF',
  // the sheet's plaid, by colour clusters: grey (138,124,132), wide darker bands (116,105,114) crossing darker still,
  // a light stripe (192,173,181), thin white (236,215,220) and dark red lines; was a coarse blue-purple check
  plaidBase: '#8A7C84', plaidLight: '#C0ADB5', plaidWhite: '#ECD7DC', plaidRed: '#8C2F3F', plaidDark: '#5E5258',
  /** Plaid repeats round the skirt and down it (the sheet: about ten round, three down). */
  plaidRound: 10, plaidDown: 3.2,
  sock: '#F5F2EC', sockShade: '#C8C3CC',
  loafer: '#6E4A3A', loaferSole: '#3A2620', strap: '#4E3328',
  /** Sole: below this (m). Saddle strap across the instep at this depth (m, forward). */
  soleTop: .022, strapZ: .055,
  /** Mesh parts with fewer vertices than this are lace loops. */
  laceParts: 24,
  /** The strap runs where the shoe is higher than this (m), i.e. across the top of the instep. */
  strapFrom: .06,
  ribbon: '#E39AA0', ribbonShade: '#B86F7C',
  /** Cardigan hem (sheet: 0.627 C above the soles). */
  hem: .871,
  /** V opening: from the collar down to here (sheet: 0.778 C), and its half-width at the collar. */
  vBottom: 1.06, vTop: 1.3, vWidth: .066,
  /** Skirt: waist and hem heights (hem 0.50 C on the sheet), pleat count and depth. */
  waist: .985, skirtHem: .708, pleats: 30, pleatDepth: .1,
  /** Sock tops above the soles, measured as 0.44 of the knee's height. */
  sockTop: .226,
  /** The sleeve: its radius at the shoulder (m), how much fuller at its fullest (m), and how far down that is
   *  (a power: higher, lower; 3.2 puts it about three quarters down the arm). */
  sleeve: [.043,.033,3.2] as [number,number,number], // (.046 at the shoulder stood the cap out from the shoulder)
  /** The cardigan's own sleeve is cut off here (0…1 down the arm from the seam); the tube is the rest. */
  sleeveCut: .08,
  /** The armhole seam's width, along the arm (0…1 of its length) before the ring. */
  armSeam: .02,
  /** The ribbed cuff, from here down the arm (0…1 from the seam to the wrist; the sheet's is a tall one). */
  cuffFrom: .84,
  /** Where the sleeves meet the cardigan: this far out from the shoulder joint (m). */
  seam: .035,
  /** Ribbing: the hem band's height, the placket's width, the pockets (|x| range, height range) and their ribbed tops (m). */
  ribHem: .03, ribPlacket: .022, pocketX: [.045,.115] as [number,number], pocketY: [.893,.955] as [number,number], ribPocket: .012,
  /** Everything of the T-shirt within this distance of the arm's axis, beyond the seam, is sleeve (m). */
  armhole: .088,
  /** The shirt collar's fall: how far out (m) and down (m) it turns over at the back and sides (more at the front points). */
  collarOut: .024, collarDrop: .026,
  /** The collar's fall: its edge this far outside (m) and below (m) the foot of its stand. */
  collarTuck: [.016,.004] as [number,number],
  /** The necklines, cut round the neck on ellipses (radius across, front to back; m): the cardigan's, out on the shoulders
   *  round the collar; the shirt's, where the collar's stand rises from it. */
  /** The neck's centre (z, m; measured off the body at 1.32 m), and the necklines round it: ellipses (across, front to
   *  back; m) and the height of the level part behind the neck (m). The cardigan's lies out on the shoulders, round the
   *  collar; the shirt's close in, where the collar's stand rises from it. */
  /** The shirt reaches this far out from the middle (m); beyond, the cardigan covers it. */
  shirtHalf: .095,
  neckZ: -.027, /** In front, the cardigan's level neckline reaches this far from the neck's centre (m). */ frontR: .102, /** The neck band's width, in the neckline cut's measure (10 per m, so about 2 cm). */ neckRib: .2, coatNeck: [.095,.07] as [number,number], coatNeckY: 1.3, shirtNeck: [.06,.052] as [number,number], shirtNeckY: 1.298,
  /** The T-shirt's neckline is cut here (m); the collar covers from here up. */
  neckline: 1.306,
};
const C=CLOTHES;

type Bone=Parameters<VRM['humanoid']['getRawBoneNode']>[0];

/** A canvas texture made by a draw function, repeating. */
function pattern(size:number,draw:(x:CanvasRenderingContext2D,s:number)=>void){
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d')!;draw(x,size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
/** Cable knit: ribs with a twisted cable down the middle (greyscale; the material colour tints it). */
const knit=()=>pattern(128,(x,s)=>{
  x.fillStyle='#fff';x.fillRect(0,0,s,s);
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#e6e6e6':'#f8f8f8';x.fillRect(i*s/8,0,s/16,s);}
  x.strokeStyle='#d2d2d2';x.lineWidth=s/22;
  for(let k=0;k<2;k++){x.beginPath();for(let y=0;y<=s;y+=2){const px=s/2+Math.sin((y/s)*Math.PI*2+k*Math.PI)*s/10;y?x.lineTo(px,y):x.moveTo(px,y);}x.stroke();}
});
const rib=()=>pattern(64,(x,s)=>{x.fillStyle='#fff';x.fillRect(0,0,s,s);for(let i=0;i<8;i++){x.fillStyle='#e4e4e4';x.fillRect(i*s/8,0,s/16,s);}});
const plaid=()=>pattern(256,(x,s)=>{
  x.fillStyle=C.plaidBase;x.fillRect(0,0,s,s);
  const band=(pos:number,w:number,color:string,alpha:number)=>{x.globalAlpha=alpha;x.fillStyle=color;x.fillRect(pos*s,0,w*s,s);x.fillRect(0,pos*s,s,w*s);x.globalAlpha=1;};
  // a wide dark band (darker where it crosses itself), a light stripe each side of it, then the thin lines: a white
  // pair with a dark red line between
  band(.04,.3,C.plaidDark,.42);band(.38,.06,C.plaidLight,.55);band(.62,.05,C.plaidLight,.4);
  band(.72,.014,C.plaidWhite,.95);band(.755,.016,C.plaidRed,.9);band(.79,.014,C.plaidWhite,.95);band(.22,.01,C.plaidRed,.55);
});

/** A copy of an MToon material (and its outline twin) with a new colour, shade and texture. */
export function dress(base:MToonMaterial,outline:MToonMaterial|undefined,color:string,shade:string,map:THREE.Texture|null){
  const m=base.clone() as MToonMaterial,o=outline?.clone() as MToonMaterial|undefined;
  for(const x of [m,o]){if(!x)continue;x.color.set(color);x.shadeColorFactor.set(shade);x.map=map;x.shadeMultiplyTexture=map;x.side=THREE.DoubleSide;x.needsUpdate=true;}
  if(o)o.side=THREE.BackSide;
  m.userData.navy=CLOTHES.clothNavy;
  return [m,o].filter(Boolean) as MToonMaterial[];
}

/**
 * Grows a garment out of part of a mesh: the vertices `keep` selects (triangles wholly inside), pushed out
 * along their normals by `thickness`, with new UVs; skin weights copied, so it moves exactly like the body.
 */
export function grow(src:THREE.SkinnedMesh,g:THREE.BufferGeometry,keep:(i:number,p:THREE.Vector3)=>boolean,thickness:(i:number,p:THREE.Vector3,n:THREE.Vector3)=>number,uv:(p:THREE.Vector3)=>[number,number],mats:THREE.Material[],
  /** With `snap`, a triangle stays if any of its vertices is kept, and the others are moved onto the edge by it (a clean cut line). */
  snap?:(p:THREE.Vector3)=>void,
  /** Vertices whose triangles go entirely, kept or not. */
  drop?:(i:number,p:THREE.Vector3)=>boolean){
  const pos=g.attributes.position!,nor=g.attributes.normal!,idx=g.index!;
  const p=new THREE.Vector3(),n=new THREE.Vector3(),take=new Int32Array(pos.count).fill(-1),inside=new Uint8Array(pos.count);
  for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);inside[i]=drop?.(i,p)?2:keep(i,p)?1:0;}
  const count=(g.groups[0]?.count)??idx.count,out:number[]=[],P:number[]=[],N:number[]=[],U:number[]=[],SI:number[]=[],SW:number[]=[];
  const si=g.attributes.skinIndex!,sw=g.attributes.skinWeight!;
  for(let t=0;t<count;t+=3){
    const tri=[idx.getX(t),idx.getX(t+1),idx.getX(t+2)];if(tri.some(i=>inside[i]===2))continue;if(snap?!tri.some(i=>inside[i]===1):!tri.every(i=>inside[i]===1))continue;
    for(const i of tri){
      if(take[i]!<0){
        take[i]=P.length/3;p.fromBufferAttribute(pos,i);if(snap&&inside[i]!==1)snap(p);n.fromBufferAttribute(nor,i).normalize();
        const d=thickness(i,p,n);P.push(p.x+n.x*d,p.y+n.y*d,p.z+n.z*d);N.push(n.x,n.y,n.z);U.push(...uv(p));
        for(let k=0;k<4;k++){SI.push(si.getComponent(i,k));SW.push(sw.getComponent(i,k));}
      }
      out.push(take[i]!);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));
  geo.setIndex(out);mats.forEach((_,k)=>geo.addGroup(0,out.length,k));
  return attach(src,geo,mats);
}
/**
 * Cuts a garment cleanly along a line on it (f = 0; f < 0 is cut away): every vertex next to the line, nearer it than
 * its neighbour across, is moved onto it (`onto`), and the triangles with a vertex on the far side go. The edge is then
 * a row of triangle edges along the line: smooth, where cutting whole triangles left a staircase. Vertices at one place
 * (split at UV seams) move together, so no crack opens. f returns null where the cut does not apply.
 */
function cleanCut(g:THREE.BufferGeometry,f:(p:THREE.Vector3)=>number|null,onto?:(p:THREE.Vector3)=>void,remove=true){
  const pos=g.attributes.position as THREE.BufferAttribute,idx=g.index!,n=pos.count,p=new THREE.Vector3();
  const key=(i:number)=>`${Math.round(pos.getX(i)*1e4)},${Math.round(pos.getY(i)*1e4)},${Math.round(pos.getZ(i)*1e4)}`,rep=new Int32Array(n),first=new Map<string,number>(),members=new Map<number,number[]>();
  for(let i=0;i<n;i++){const k=key(i),r=first.get(k)??i;if(r===i)first.set(k,i);rep[i]=r;(members.get(r)??members.set(r,[]).get(r)!).push(i);}
  const fv=new Map<number,number>();for(const r of members.keys()){const v=f(p.fromBufferAttribute(pos,r));if(v!==null)fv.set(r,v);}
  const nb=new Map<number,Set<number>>();for(let t=0;t<idx.count;t+=3)for(let e=0;e<3;e++){const a=rep[idx.getX(t+e)]!,b=rep[idx.getX(t+(e+1)%3)]!;if(a===b)continue;(nb.get(a)??nb.set(a,new Set()).get(a)!).add(b);(nb.get(b)??nb.set(b,new Set()).get(b)!).add(a);}
  // each moves to where the line crosses its edge to that neighbour (so it stays on the surface), the nearest crossing
  const snap:[number,THREE.Vector3][]=[],q=new THREE.Vector3();
  for(const [r,fr] of fv){let best:THREE.Vector3|null=null,bd=Infinity;
    for(const j of nb.get(r)??[]){const fj=fv.get(j);if(fj===undefined||Math.sign(fj)===Math.sign(fr)||fr===0||Math.abs(fr)>Math.abs(fj))continue;
      p.fromBufferAttribute(pos,r);q.fromBufferAttribute(pos,j);const at=p.clone().lerp(q,fr/(fr-fj)),d=at.distanceTo(p);if(d<bd){bd=d;best=at;}}
    if(best){onto?.(best);snap.push([r,best]);}}
  for(const [r,at] of snap){for(const i of members.get(r)!)pos.setXYZ(i,at.x,at.y,at.z);fv.set(r,0);}
  pos.needsUpdate=true;
  if(!remove)return; // (only lines a row of triangle edges up along the line: a band's edge)
  const away=(i:number)=>(fv.get(rep[i]!)??1)< -1e-6,keep:number[]=[];
  for(let t=0;t<idx.count;t+=3){const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);if(away(a)||away(b)||away(c))continue;keep.push(a,b,c);}
  const groups=g.groups.length||1;g.setIndex(keep);g.clearGroups();for(let k=0;k<groups;k++)g.addGroup(0,keep.length,k);
}
/**
 * Bone weights from the body's own skin (the user, 2026-11-29: raising the arms tore the cardigan open at the shoulders):
 * a garment grown from the T-shirt kept its weights, made for a short-sleeved shirt and never for a raised arm, and the
 * sleeve tubes moved with the arm bones alone. Each garment vertex takes the weights of the nearest point of the body's
 * skin (which does not tear), by `w(p)` (0 keeps its own, 1 takes the body's), so cloth and skin bend alike.
 */
function bodyWeights(dst:THREE.SkinnedMesh,body:THREE.SkinnedMesh,w:(p:THREE.Vector3)=>number){
  const bp=body.geometry.attributes.position as THREE.BufferAttribute,bsi=body.geometry.attributes.skinIndex as THREE.BufferAttribute,bsw=body.geometry.attributes.skinWeight as THREE.BufferAttribute;
  const used=new Set<number>();{const ix=body.geometry.index!;for(let t=0;t<ix.count;t++)used.add(ix.getX(t));}
  const pts:number[]=[];for(const i of used)if(bp.getY(i)>.8)pts.push(i);
  const g=dst.geometry,pos=g.attributes.position as THREE.BufferAttribute,si=g.attributes.skinIndex as THREE.BufferAttribute,sw=g.attributes.skinWeight as THREE.BufferAttribute;
  const map=new Map<number,number>();body.skeleton.bones.forEach((b,i)=>map.set(i,dst.skeleton.bones.indexOf(b)));
  const p=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);const k=w(p);if(k<=0)continue;
    let best=-1,bd=Infinity;for(const j of pts){const d=(bp.getX(j)-p.x)**2+(bp.getY(j)-p.y)**2+(bp.getZ(j)-p.z)**2;if(d<bd){bd=d;best=j;}}
    if(best<0)continue;
    const wts=new Map<number,number>();
    for(let c=0;c<4;c++){const x=sw.getComponent(i,c)*(1-k);if(x>0){const b=si.getComponent(i,c);wts.set(b,(wts.get(b)??0)+x);}}
    for(let c=0;c<4;c++){const x=bsw.getComponent(best,c)*k,b=map.get(bsi.getComponent(best,c))!;if(x>0&&b>=0)wts.set(b,(wts.get(b)??0)+x);}
    const top=[...wts].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((a,[,x])=>a+x,0)||1;
    for(let c=0;c<4;c++){si.setComponent(i,c,top[c]?.[0]??0);sw.setComponent(i,c,(top[c]?.[1]??0)/sum);}
  }
  si.needsUpdate=true;sw.needsUpdate=true;
}

function attach(src:THREE.SkinnedMesh,geo:THREE.BufferGeometry,mats:THREE.Material[]){
  const mesh=new THREE.SkinnedMesh(geo,mats);mesh.frustumCulled=false;mesh.bind(src.skeleton,src.bindMatrix);src.parent!.add(mesh);return mesh;
}

/** Midpoint subdivision (every triangle into four), skin weights merged, so a cut can follow a smooth line. */
function subdivide(g:THREE.BufferGeometry){
  const idx=g.index!,A=g.attributes,mid=new Map<string,number>();
  const arrays:Record<string,number[]>={};for(const k of Object.keys(A))arrays[k]=Array.from((A[k] as THREE.BufferAttribute).array as ArrayLike<number>);
  const size=(k:string)=>(A[k] as THREE.BufferAttribute).itemSize;let n=(A.position as THREE.BufferAttribute).count;
  const midpoint=(a:number,b:number)=>{
    const key=a<b?`${a}_${b}`:`${b}_${a}`;let m=mid.get(key);if(m!==undefined)return m;m=n++;mid.set(key,m);
    for(const k of Object.keys(arrays)){
      const s=size(k),arr=arrays[k]!;
      if(k==='skinIndex'||k==='skinWeight')continue;
      for(let c=0;c<s;c++)arr.push((arr[a*s+c]!+arr[b*s+c]!)/2);
    }
    // weights: both vertices' bones summed, the four strongest kept
    const w=new Map<number,number>();for(const v of [a,b])for(let c=0;c<4;c++){const bi=arrays.skinIndex![v*4+c]!,bw=arrays.skinWeight![v*4+c]!;if(bw>0)w.set(bi,(w.get(bi)??0)+bw/2);}
    const top=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=top.reduce((s,[,v])=>s+v,0)||1;
    for(let c=0;c<4;c++){arrays.skinIndex!.push(top[c]?.[0]??0);arrays.skinWeight!.push((top[c]?.[1]??0)/sum);}
    return m;
  };
  const count=(g.groups[0]?.count)??idx.count,out:number[]=[];
  for(let t=0;t<count;t+=3){
    const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
    out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  }
  const geo=new THREE.BufferGeometry();
  for(const k of Object.keys(arrays)){
    const s=size(k);geo.setAttribute(k,k==='skinIndex'?new THREE.Uint16BufferAttribute(arrays[k]!,s):new THREE.Float32BufferAttribute(arrays[k]!,s));
  }
  geo.setIndex(out);return geo;
}

/**
 * The pleated skirt: rings from the waist to the hem, knife pleats deepening towards the hem. A garment of its own with
 * its own bones (the user, 2026-11-29: skinned to the hips and the thighs, a knee raised went through it): `SKIRT.chains`
 * chains of bones hang from the waist round her, each in `SKIRT.joints` segments down to the hem, and swing as spring
 * bones (as the hair does: gravity, inertia, drag), kept off her thighs by capsule colliders on them. Each vertex moves
 * with the two chains beside it and the two joints above and below it.
 */
// (24 chains, about 5 cm apart at the hem, each joint as wide as half that gap: with 16 and small radii a raised thigh
// slipped between two chains)
export const SKIRT = {chains:24, joints:3,
  /** Per segment from the waist down: how stiffly it keeps its shape, and its radius for collisions (m). */
  stiffness:[3.2,1.8,1.2], hitRadius:[.015,.026,.03], gravity:.35, drag:.5,
  /** The thighs' colliders: radius (m), and how far down the thigh they reach (share of its length). */
  thigh:.08, thighLength:1,
};
function skirt(body:THREE.SkinnedMesh,vrm:VRM,mats:THREE.Material[]){
  const S=SKIRT,K=S.chains,J=S.joints;
  const seg=C.pleats*6,rings=18,P:number[]=[],U:number[]=[],SI:number[]=[],SW:number[]=[],I:number[]=[];
  // radii (x, z) and centre z at the waist, the hips and the hem, from the body's cross-sections
  const prof=(t:number)=>{
    const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
    if(t<.45){const k=t/.45;return {rx:lerp(.122,.168,k),rz:lerp(.1,.112,k),cz:lerp(.02,0,k)};}
    const k=(t-.45)/.55;return {rx:lerp(.168,.215,k),rz:lerp(.112,.16,k),cz:0};
  };
  const yAt=(t:number)=>C.waist+(C.skirtHem-C.waist)*t,at=(a:number,t:number)=>{const {rx,rz,cz}=prof(t);return new THREE.Vector3(Math.sin(a)*rx,yAt(t),cz+Math.cos(a)*rz);};
  // the bones: chain k at angle 2πk/K, joint j at t = j/J (0 at the waist, its pivot), its tip at the hem
  vrm.scene.updateMatrixWorld(true);
  const hips=vrm.humanoid.getRawBoneNode('hips')!,chains:THREE.Bone[][]=[];
  for(let k=0;k<K;k++){
    const a=k/K*Math.PI*2,chain:THREE.Bone[]=[];let parent:THREE.Object3D=hips;
    for(let j=0;j<=J;j++){
      const bone=new THREE.Bone();bone.name=`skirt_${k}_${j}`;const w=body.localToWorld(at(a,j/J));
      parent.add(bone);bone.position.copy(parent.worldToLocal(w.clone()));
      bone.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert()); // no rotation of its own in the world
      bone.updateMatrixWorld(true);chain.push(bone);parent=bone;
    }
    chains.push(chain);
  }
  const bones=chains.flat(),index=(k:number,j:number)=>((k%K)+K)%K*(J+1)+j;
  for(let r=0;r<=rings;r++){
    const t=r/rings,{rx,rz,cz}=prof(t),depth=C.pleatDepth*Math.min(1,t*1.6);
    for(let s2=0;s2<=seg;s2++){
      const a=s2/seg*Math.PI*2,saw=((s2/seg*C.pleats)%1),bump=1+depth*(saw-.5)*.5;
      P.push(Math.sin(a)*rx*bump,yAt(t),cz+Math.cos(a)*rz*bump);U.push(s2/seg*C.plaidRound,t*C.plaidDown);
      // between two chains (by angle) and two joints (by height)
      const fa=a/(Math.PI*2)*K,k0=Math.floor(fa),u=fa-k0,fj=Math.min(J-1e-6,t*J),j0=Math.floor(fj),v=fj-j0;
      SI.push(index(k0,j0),index(k0,j0+1),index(k0+1,j0),index(k0+1,j0+1));SW.push((1-u)*(1-v),(1-u)*v,u*(1-v),u*v);
    }
  }
  for(let r=0;r<rings;r++)for(let s2=0;s2<seg;s2++){const a=r*(seg+1)+s2,b=a+seg+1;I.push(a,b,a+1,a+1,b,b+1);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));
  geo.setIndex(I);geo.computeVertexNormals();mats.forEach((_,k)=>geo.addGroup(0,I.length,k));
  const mesh=new THREE.SkinnedMesh(geo,mats);mesh.frustumCulled=false;body.parent!.add(mesh);mesh.matrix.copy(body.matrix);mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
  mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones),mesh.matrixWorld.clone());
  // colliders on the thighs (capsules from the hip joint down the thigh), and the spring joints
  const groups:VRMSpringBoneColliderGroup[]=[];
  for(const side of ['left','right'] as const){
    const thigh=vrm.humanoid.getRawBoneNode(`${side}UpperLeg`)!,knee=vrm.humanoid.getRawBoneNode(`${side}LowerLeg`)!;
    const tail=thigh.worldToLocal(knee.getWorldPosition(new THREE.Vector3())).multiplyScalar(S.thighLength);
    const collider=new VRMSpringBoneCollider(new VRMSpringBoneColliderShapeCapsule({radius:S.thigh,offset:new THREE.Vector3(),tail}));thigh.add(collider);
    groups.push({colliders:[collider],name:`skirt-${side}-thigh`});
  }
  const manager=vrm.springBoneManager;
  if(manager)for(const chain of chains)for(let j=0;j<J;j++)
    manager.addJoint(new VRMSpringBoneJoint(chain[j]!,chain[j+1]!,{hitRadius:S.hitRadius[j],stiffness:S.stiffness[j],gravityPower:S.gravity,gravityDir:new THREE.Vector3(0,-1,0),dragForce:S.drag},groups));
  manager?.setInitState();
  return mesh;
}

/** A tube along a line (from → to), radius by position t (0…1), skinned to two bones blended at the elbow. */
function tube(body:THREE.SkinnedMesh,from:THREE.Vector3,to:THREE.Vector3,bones:[number,number],elbowT:number,radius:(t:number)=>number,t0:number,t1:number,mats:THREE.Material[]){
  const d=to.clone().sub(from).normalize(),u=new THREE.Vector3(0,1,0).projectOnPlane(d).normalize(),v=d.clone().cross(u);
  const rings=28,seg=40,P:number[]=[],U:number[]=[],SI:number[]=[],SW:number[]=[],I:number[]=[];
  for(let r=0;r<=rings;r++){
    const t=t0+(t1-t0)*r/rings,c=from.clone().lerp(to,t),rad=radius(t),k=Math.min(1,Math.max(0,(t-elbowT+.07)/.14)),wl=k*k*(3-2*k);
    for(let s=0;s<=seg;s++){const a=s/seg*Math.PI*2,q=c.clone().addScaledVector(u,Math.cos(a)*rad).addScaledVector(v,Math.sin(a)*rad);
      P.push(q.x,q.y,q.z);U.push(s/seg*5,t*6);SI.push(bones[0],bones[1],0,0);SW.push(1-wl,wl,0,0);}
  }
  for(let r=0;r<rings;r++)for(let s=0;s<seg;s++){const a=r*(seg+1)+s,b=a+seg+1;I.push(a,a+1,b,a+1,b+1,b);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));
  geo.setIndex(I);geo.computeVertexNormals();mats.forEach((_,k)=>geo.addGroup(0,I.length,k));
  return attach(body,geo,mats);
}

export function clothes(vrm:VRM){
  const meshes:THREE.SkinnedMesh[]=[];vrm.scene.traverse(o=>{if((o as THREE.SkinnedMesh).isSkinnedMesh)meshes.push(o as THREE.SkinnedMesh);});
  const by=(name:string)=>meshes.find(m=>(m.material as MToonMaterial[])[0]?.name===name)!;
  const body=by('Body_00_SKIN'),tops=by('Tops_01_CLOTH'),bottoms=by('Bottoms_01_CLOTH'),shoes=by('Shoes_01_CLOTH');
  const [baseMat,baseOutline]=tops.material as MToonMaterial[];
  const skel=body.skeleton;

  const boneSet=(...names:string[])=>new Set(skel.bones.map((b,i)=>names.some(n=>b.name.includes(n))?i:-1).filter(i=>i>=0));
  const dominant=(g:THREE.BufferGeometry,i:number)=>{const si=g.attributes.skinIndex!,sw=g.attributes.skinWeight!;let b=0,w=0;for(let k=0;k<4;k++)if(sw.getComponent(i,k)>w){w=sw.getComponent(i,k);b=si.getComponent(i,k);}return b;};
  vrm.scene.updateMatrixWorld(true);
  const rest=(n:Bone)=>body.worldToLocal(vrm.humanoid.getRawBoneNode(n)!.getWorldPosition(new THREE.Vector3()));
  const boneIndex=(n:Bone)=>skel.bones.indexOf(vrm.humanoid.getRawBoneNode(n) as THREE.Bone);

  // --- shirt and cardigan body, from the T-shirt (subdivided, so the V follows a straight line). The
  // T-shirt's short sleeves are cut off both: the arms get whole sleeves of their own (below), so nothing
  // lies in layers over the arm.
  const tee=subdivide(tops.geometry),centreZ=.03,seam=Math.abs(rest('leftUpperArm').x)+C.seam;
  // a T-shirt vertex is sleeve if it moves with the arm and lies beyond the seam
  const shL=rest('leftUpperArm');
  // by shape, not by bone (some of the sleeve moves with the chest): beyond the seam and within the armhole's circle round the arm
  const sleeve=(_:number,p:THREE.Vector3)=>Math.abs(p.x)>seam&&Math.hypot(p.y-shL.y,p.z-shL.z)<C.armhole;
  const offArm=(i:number,p:THREE.Vector3)=>!sleeve(i,p);
  // each arm's axis, from the seam to the wrist, and the sleeve's radius along it (0…1): a balloon over
  // the forearm. The cardigan keeps the T-shirt's own sleeve and draws it in, step by step, onto this
  // shape; where it ends the tube carries on with the same radius. So the shoulder has no join at all,
  // and the one join there is (sleeve hem to tube) is two equal circles.
  const smooth=(a:number,b:number,x:number)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  const arms=(['left','right'] as const).map(side=>{
    const sh=rest(`${side}UpperArm` as Bone),sign=Math.sign(sh.x),wr=rest(`${side}Hand` as Bone);
    const from=new THREE.Vector3(sign*seam,sh.y-.006,sh.z),to=wr.clone().add(new THREE.Vector3(sign*.004,0,0));
    // a balloon, as on the sheet: slim at the shoulder, fullest over the forearm (three quarters down), then gathered
    // into the cuff (was fullest at the elbow, a plain tube)
    const radius=(t:number)=>C.sleeve[0]+C.sleeve[1]*Math.sin(Math.PI*Math.min(1,Math.max(0,t/.86))**C.sleeve[2])**.85;
    return {side,sh,sign,from,to,radius};
  });
  // the T-shirt's crew neck (its band turns inside, above 1.306 m) goes from both: the shirt's collar
  // (below) closes the neck instead; cut into a V, the band folded into dark flaps
  const neckBand=(_:number,p:THREE.Vector3)=>p.y>C.neckline&&Math.hypot(p.x/.075,(p.z+.022)/.07)<1; // only round the neck, not the shoulders
  // the shirt: a hair inside the T-shirt, tucked into the skirt
  const shirt=grow(tops,tee,(i,p)=>p.y>C.waist-.01&&offArm(i,p),()=>-.004,p=>[p.x,p.y],dress(baseMat!,undefined,C.shirt,C.shirtShade,null)); // (its neck: cut cleanly below)
  const inV=(p:THREE.Vector3)=>p.z>centreZ&&p.y>C.vBottom&&Math.abs(p.x)<C.vWidth*(p.y-C.vBottom)/(C.vTop-C.vBottom);
  const vHalf=(y:number)=>C.vWidth*(y-C.vBottom)/(C.vTop-C.vBottom);
  const coatMats=dress(baseMat!,baseOutline,C.coat,C.coatShade,knit());coatMats[0]!.side=THREE.FrontSide; // its inside never shows through the V
  // its outline is a darker lavender, not the site's navy: seen through the V it is the inside of the knit
  coatMats[1]!.userData.outline=C.coatInside;
  let coatNeckF:(p:THREE.Vector3)=>number|null=()=>null,shirtNeckF:(p:THREE.Vector3)=>number|null=()=>null;
  const coat=grow(tops,tee,(_,p)=>!inV(p),(_,p)=>.009+(p.y<1.0?.006*Math.min(1,(1-p.y)/.13):0),
    p=>[Math.atan2(p.x,p.z-centreZ)/(Math.PI*2)*9,p.y*7],coatMats,
    // the V's edges are straight: a vertex inside the opening goes to the edge on its side
    p=>{p.x=(p.x<0?-1:1)*Math.max(.002,vHalf(p.y));},neckBand);
  // the hem: from the T-shirt's down to the sheet's (only the part below 0.95 m is stretched)
  {const cp=coat.geometry.attributes.position as THREE.BufferAttribute;let low=Infinity;for(let i=0;i<cp.count;i++)low=Math.min(low,cp.getY(i));
   for(let i=0;i<cp.count;i++){const y=cp.getY(i);if(y<.95)cp.setY(i,.95-(.95-y)*(.95-C.hem)/(.95-low));}cp.needsUpdate=true;}
  // Clean necklines (the user, 2026-11-29: the neck was in fragments, and a larger collar only covered them): the T-shirt's
  // crew neck, cut out triangle by triangle, left both the cardigan's and the shirt's tops as staircases. Each is cut
  // along a smooth line round the neck instead: the cardigan's further out (its neckline lies on the shoulders, round
  // the collar), the shirt's close in, where the collar's stand rises from it.
  // Both are designed round her neck, not taken from the T-shirt (whose neck is a few coarse triangles): an upright
  // ellipse round the neck's centre (measured off the body: z −0.027 m), and, where a garment stands up close behind
  // the neck (an upright surface runs along an upright cut, not across it), a level line at the back of the neck. Kept:
  // outside the ellipse, or below the level line.
  // In front the cardigan's neckline is level with the top of the V (the V's corners and the shoulders' fronts meet
  // in one line there; skipped, the old ragged top stood at the V's corners as flaps): there the ellipse gives way to
  // the level line.
  {const cz=C.neckZ,ang=(p:THREE.Vector3)=>{const a=Math.atan2(p.x,p.z-cz);return a<0?a+Math.PI*2:a;};
   const sm=(a:number,b:number,x:number)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
   const back=(a:number)=>sm(.25,.75,-Math.cos(a)),front=(a:number)=>sm(Math.cos(THREE.MathUtils.degToRad(60)),Math.cos(THREE.MathUtils.degToRad(30)),Math.cos(a));
   // two cuts, blended by angle: round the neck (outside the ellipse, or below the level line behind), and in front
   // (beyond frontR of the neck's centre, or below the V's top); f < 0 is cut away
   const cut=(rx:number,rz:number,yBack:number,ySide:number,yFront:number|null)=>(p:THREE.Vector3)=>{const a=ang(p),h=ySide+(yBack-ySide)*back(a),r=Math.hypot(p.x,p.z-cz);
     const round=Math.max(Math.hypot(p.x/rx,(p.z-cz)/rz)-1,10*(h-p.y));if(yFront===null)return round;
     const fr=front(a),ahead=Math.max(10*(r-C.frontR),10*(yFront-p.y));return round*(1-fr)+ahead*fr;};
   const fc=cut(C.coatNeck[0],C.coatNeck[1],C.coatNeckY,1.22,C.vTop+.002);
   coatNeckF=p=>p.y<1.2?null:fc(p);
   cleanCut(coat.geometry,coatNeckF);
   const fs=cut(C.shirtNeck[0],C.shirtNeck[1],C.shirtNeckY,C.shirtNeckY,null);
   shirtNeckF=p=>p.y<1.2?null:fs(p);
   cleanCut(shirt.geometry,shirtNeckF);
   // and only where it can be seen (the V, round the neck under the collar): out towards the shoulders, under the
   // cardigan, it went (its arm-cut edge came out through the cardigan when she raised her arms)
   cleanCut(shirt.geometry,p=>C.shirtHalf-Math.abs(p.x));
   shirt.geometry.computeVertexNormals();}

  // --- sleeves. The cardigan's own sleeve (the T-shirt's) is cut off just past the shoulder, in a clean ring (the
  // user, 2026-11-29: the sleeve was in two parts, the T-shirt sleeve's ragged hem lying over the tube half way down
  // the upper arm, with a gap at the armpit); up to the ring it is drawn onto the sleeve's shape, and the tube, from
  // just inside the ring to the ribbed cuff, is the whole sleeve. The one join is that ring at the shoulder, where a
  // cardigan has its armhole seam.
  const knitMats=dress(baseMat!,baseOutline,C.coat,C.coatShade,knit()),cuffMats=dress(baseMat!,baseOutline,C.cuff,C.coatShade,rib());
  const csi=coat.geometry.attributes.skinIndex as THREE.BufferAttribute,csw=coat.geometry.attributes.skinWeight as THREE.BufferAttribute,cp=coat.geometry.attributes.position as THREE.BufferAttribute,cu=coat.geometry.attributes.uv as THREE.BufferAttribute,q=new THREE.Vector3(),drawn:[number,number,THREE.Vector3][]=[],beyond=new Set<number>(),seamVert=new Set<number>();
  const coatNb=new Map<number,Set<number>>();{const ix=coat.geometry.index!;for(let t=0;t<ix.count;t+=3)for(let e=0;e<3;e++){const a=ix.getX(t+e),b=ix.getX(t+(e+1)%3);(coatNb.get(a)??coatNb.set(a,new Set()).get(a)!).add(b);(coatNb.get(b)??coatNb.set(b,new Set()).get(b)!).add(a);}}
  for(const {side,sign,from,to,radius} of arms){
    const axis=to.clone().sub(from),len=axis.length(),dir=axis.clone().normalize();
    const onSleeve=(v:THREE.Vector3)=>Math.sign(v.x)===sign&&Math.abs(v.x)>seam-.03&&Math.hypot(v.y-from.y,v.z-from.z)<C.armhole+.02;
    // the seam band's upper edge, straight: a vertex next to it is moved onto it (as the bands' edges, below)
    const seamAt=C.sleeveCut-C.armSeam,tOf=new Map<number,number>();
    for(let i=0;i<cp.count;i++){q.fromBufferAttribute(cp,i);if(onSleeve(q))tOf.set(i,q.clone().sub(from).dot(dir)/len-seamAt);}
    const seamSnap=new Set<number>();
    for(const [i,f] of tOf){for(const j of coatNb.get(i)??[]){const g2=tOf.get(j);if(g2===undefined||Math.sign(g2)===Math.sign(f))continue;if(Math.abs(f)<=Math.abs(g2)&&Math.abs(f)<.03){seamSnap.add(i);break;}}}
    const cutT=C.sleeveCut,armBone=coat.skeleton.bones.indexOf(vrm.humanoid.getRawBoneNode(`${side}UpperArm` as Bone) as THREE.Bone);
    for(let i=0;i<cp.count;i++){
      q.fromBufferAttribute(cp,i);if(!onSleeve(q))continue;
      const tp=q.clone().sub(from).dot(dir)/len,t0=seamSnap.has(i)?seamAt:tp,t=Math.min(t0,cutT),c=from.clone().addScaledVector(dir,t*len),off=q.clone().sub(from.clone().addScaledVector(dir,tp*len)),d=off.length()||1;
      if(t0>seamAt-1e-6)seamVert.add(i);
      if(t0>cutT)beyond.add(i); // past the ring: moved onto it (and dropped where a whole triangle is past it, below)
      const w=t0>cutT?1:smooth(-.04,cutT,t),r=d+(radius(t)+.002*(1-smooth(cutT*.4,cutT,t))-d)*w; // drawn onto the sleeve's shape: at the ring exactly on it (the tube's top, inside, meets it there)
      q.copy(c).addScaledVector(off,r/d);cp.setXYZ(i,q.x,q.y,q.z);drawn.push([i,w,off.clone().normalize()]);
      // Stitched (the user, 2026-11-29: the ring still showed as a lip with dark notches): towards the ring the cardigan
      // moves with the upper arm alone, as the tube does, so posed they stay together (with the T-shirt's own weights,
      // part chest and shoulder, the ring stood off the tube once the arms came down)
      // (not under the arm: there the cardigan's side runs on into the sleeve, and moving with the arm alone it tore open)
      {const k=smooth(-.03,cutT,t0)*smooth(-.35,.15,off.x*sign/d+off.y/d*.5),wts=new Map<number,number>();
       for(let j=0;j<4;j++){const b=csi.getComponent(i,j),x=csw.getComponent(i,j)*(1-k);if(x>0)wts.set(b,(wts.get(b)??0)+x);}
       wts.set(armBone,(wts.get(armBone)??0)+k);
       const top=[...wts].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((a,[,x])=>a+x,0);
       for(let j=0;j<4;j++){csi.setComponent(i,j,top[j]?.[0]??0);csw.setComponent(i,j,(top[j]?.[1]??0)/sum);}}
      // (the cardigan keeps its own knit mapping up to the ring: mapped along the arm from part way up the
      // shoulder, it met the body's mapping in a zigzag, the user's "discontinuous, misaligned" knit, 2026-11-29)
    }
    const el=rest(`${side}LowerArm` as Bone);
    const elbowT=from.distanceTo(el)/len,bones:[number,number]=[boneIndex(`${side}UpperArm` as Bone),boneIndex(`${side}LowerArm` as Bone)];
    // from just inside the ring: up to it a little narrower, so its top is hidden under the cardigan; at it, the same circle
    const sleeveTube=tube(body,from,to,bones,elbowT,t=>radius(t)-.004*smooth(cutT,cutT-.03,t),C.sleeveCut-.09,C.cuffFrom+.01,knitMats); // (from further up: under the arm, starting just inside the ring, a slit opened onto the skin)
    // the sleeve's top bends with the shoulder's skin, as the cardigan does at the ring (on the arm bones alone, it swung
    // away from the cardigan when the arm was raised); further down, the arm's bones
    bodyWeights(sleeveTube,body,p=>{const t=p.clone().sub(from).dot(dir)/len;return 1-smooth(cutT+.02,cutT+.14,t);});
    tube(body,from,to,bones,elbowT,()=>.037,C.cuffFrom,1,cuffMats);
  }
  // the cardigan's sleeve past the ring goes
  {const g=coat.geometry,idx=g.index!,keep:number[]=[];
   for(let t=0;t<g.groups[0]!.count;t+=3){const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);if(beyond.has(a)&&beyond.has(b)&&beyond.has(c))continue;keep.push(a,b,c);}
   const n=g.groups.length;g.setIndex(keep);g.clearGroups();for(let k=0;k<n;k++)g.addGroup(0,keep.length,k);}
  cp.needsUpdate=true;cu.needsUpdate=true;csi.needsUpdate=true;csw.needsUpdate=true;coat.geometry.computeVertexNormals();
  // the cardigan and the shirt above the waist bend with the body's skin (below, round the hips, they keep the
  // T-shirt's weights: the body's there follow the thighs, and the hem would walk with the legs)
  for(const m of [coat,shirt])bodyWeights(m,body,p=>smooth(1.02,1.12,p.y));
  // where the sleeve lies on the tube it is shaded like the tube (normals straight out from the arm), so the two read as one
  {const cn=coat.geometry.attributes.normal as THREE.BufferAttribute,n=new THREE.Vector3();
   for(const [i,w,radial] of drawn){n.fromBufferAttribute(cn,i).lerp(radial,w).normalize();cn.setXYZ(i,n.x,n.y,n.z);}cn.needsUpdate=true;}

  // --- the cardigan's ribbing (as on the no-hat sheet): a ribbed band round the hem, a ribbed placket up
  // the front and round the V, and two pockets on the front with ribbed tops, raised a little off the knit
  {
    const g=coat.geometry,pos=g.attributes.position as THREE.BufferAttribute,nor=g.attributes.normal as THREE.BufferAttribute,idx=g.index!;
    const inPocket=(x:number,y:number,z:number)=>z>centreZ&&Math.abs(x)>C.pocketX[0]&&Math.abs(x)<C.pocketX[1]&&y>C.pocketY[0]&&y<C.pocketY[1];
    for(let i=0;i<pos.count;i++)if(inPocket(pos.getX(i),pos.getY(i),pos.getZ(i)))pos.setXYZ(i,pos.getX(i)+nor.getX(i)*.0025,pos.getY(i)+nor.getY(i)*.0025,pos.getZ(i)+nor.getZ(i)*.0025);
    pos.needsUpdate=true;
    // Clean band edges (the user, 2026-11-29: "broken edges"): the bands are made of whole triangles, so their edges
    // went in steps along the knit's triangles. Each edge is a line; a vertex next to it (with a neighbour on the
    // other side, and nearer the line than that neighbour) is moved onto it, so a row of triangle edges runs along
    // the line and the band's edge is straight.
    {
      const lines:[(x:number,y:number,z:number)=>number|null,(i:number,f:number)=>void][]=[
        [(x,y,z)=>z>centreZ&&y<C.vTop+.004?(y>C.vBottom?Math.abs(x)-vHalf(y):Math.abs(x))-C.ribPlacket:null,(i,f)=>pos.setX(i,pos.getX(i)-Math.sign(pos.getX(i))*f)], // placket
        [(_x,y)=>y-(C.hem+C.ribHem),(i,f)=>pos.setY(i,pos.getY(i)-f)],                                                    // hem band
      ];
      const nb=new Map<number,Set<number>>();for(let t=0;t<idx.count;t+=3)for(let e=0;e<3;e++){const a=idx.getX(t+e),b=idx.getX(t+(e+1)%3);(nb.get(a)??nb.set(a,new Set()).get(a)!).add(b);(nb.get(b)??nb.set(b,new Set()).get(b)!).add(a);}
      for(const [fn,move] of lines){
        const f=new Map<number,number>();for(const i of nb.keys()){const v=fn(pos.getX(i),pos.getY(i),pos.getZ(i));if(v!==null)f.set(i,v);}
        const snap:[number,number][]=[];
        for(const [i,fi] of f){for(const j of nb.get(i)!){const fj=f.get(j);if(fj===undefined||Math.sign(fj)===Math.sign(fi)||fi===0)continue;if(Math.abs(fi)<=Math.abs(fj)&&Math.abs(fi)<.008){snap.push([i,fi]);break;}}}
        for(const [i,fi] of snap)move(i,fi);
      }
      pos.needsUpdate=true;
      // the neck band's lower edge: the line a band's width from the neckline's cut, by the same measure
      cleanCut(g,p=>{const v=coatNeckF(p);return v===null||Math.abs(p.x)>.13?null:C.neckRib-v;},undefined,false);
    }
    const ribbed=(x:number,y:number,z:number)=>{
      if(y<C.hem+C.ribHem+1e-4)return true;                                              // hem band
      {const v=coatNeckF(new THREE.Vector3(x,y,z));if(v!==null&&v<C.neckRib+1e-3&&Math.abs(x)<.13)return true;} // round the neck: along the neckline's cut
      if(z>centreZ){
        const edge=y>C.vBottom?Math.abs(x)-vHalf(y):Math.abs(x);                          // placket: along the V's edge, then down the front
        if(edge>-.001&&edge<C.ribPlacket+1e-4&&y<C.vTop+.004)return true;
        if(Math.abs(x)>C.pocketX[0]&&Math.abs(x)<C.pocketX[1]&&y>C.pocketY[1]-C.ribPocket&&y<C.pocketY[1])return true; // pocket tops
      }
      return false;
    };
    const count=g.groups[0]!.count,plain:number[]=[],banded:number[]=[];
    for(let t=0;t<count;t+=3){
      const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);
      const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
      // the armhole seam: a narrow band round the ring where the sleeve is set in (the knit turns from the body's
      // direction to the arm's there; with the band it reads as the seam the sheet draws, not as a misprint)
      (ribbed(x,y,z)||(seamVert.has(a)&&seamVert.has(b)&&seamVert.has(c))?banded:plain).push(a,b,c);
    }
    g.setIndex([...plain,...banded]);g.clearGroups();
    g.addGroup(0,plain.length,0);g.addGroup(plain.length,banded.length,2);g.addGroup(0,plain.length+banded.length,1);
    const ribMat=dress(baseMat!,undefined,C.cuff,C.coatShade,rib())[0]!;ribMat.side=THREE.FrontSide;
    coat.material=[...(coat.material as THREE.Material[]),ribMat];
  }
  // The knit's height on the surface, not in space (the user, 2026-11-29: from above the knit on the shoulders looked
  // broken): mapped by height, it stretched to long wedges across the shoulders' near-flat tops. Now it is the distance
  // up the cardigan from the hem along its surface (shortest paths over the mesh): the same as the height where the
  // cardigan hangs straight, and over the shoulders the true length, so the knit keeps its size. Front and back meet
  // at the top of the shoulder, where a cardigan has its shoulder seam.
  {
    const g=coat.geometry,idx=g.index!,pos=g.attributes.position as THREE.BufferAttribute,uv=g.attributes.uv as THREE.BufferAttribute,n=pos.count;
    // vertices at one place (the T-shirt's own UV seams split them) are joined for the walk
    const key=(i:number)=>`${Math.round(pos.getX(i)*1e4)},${Math.round(pos.getY(i)*1e4)},${Math.round(pos.getZ(i)*1e4)}`,rep=new Int32Array(n),first=new Map<string,number>();
    for(let i=0;i<n;i++){const k=key(i);const f=first.get(k);rep[i]=f??i;if(f===undefined)first.set(k,i);}
    const adj=new Map<number,Map<number,number>>(),pa=new THREE.Vector3(),pb=new THREE.Vector3();
    for(let t=0;t<idx.count;t+=3)for(let e=0;e<3;e++){const a2=rep[idx.getX(t+e)]!,b2=rep[idx.getX(t+(e+1)%3)]!;if(a2===b2)continue;pa.fromBufferAttribute(pos,a2);pb.fromBufferAttribute(pos,b2);const d=pa.distanceTo(pb);
      (adj.get(a2)??adj.set(a2,new Map()).get(a2)!).set(b2,d);(adj.get(b2)??adj.set(b2,new Map()).get(b2)!).set(a2,d);}
    let low=Infinity;for(const i of adj.keys())low=Math.min(low,pos.getY(i));
    const dist=new Float64Array(n).fill(Infinity),done=new Uint8Array(n),heap:[number,number][]=[];
    const push=(d:number,i:number)=>{heap.push([d,i]);let c=heap.length-1;while(c){const p2=(c-1)>>1;if(heap[p2]![0]<=heap[c]![0])break;[heap[p2],heap[c]]=[heap[c]!,heap[p2]!];c=p2;}};
    const pop=()=>{const top=heap[0]!,last=heap.pop()!;if(heap.length){heap[0]=last;let c=0;for(;;){const l=2*c+1,r=l+1;let m=c;if(l<heap.length&&heap[l]![0]<heap[m]![0])m=l;if(r<heap.length&&heap[r]![0]<heap[m]![0])m=r;if(m===c)break;[heap[m],heap[c]]=[heap[c]!,heap[m]!];c=m;}}return top;};
    for(const i of adj.keys()){const y=pos.getY(i);if(y<low+.004){dist[i]=y-low;push(dist[i]!,i);}}
    while(heap.length){const [d,i]=pop();if(done[i])continue;done[i]=1;for(const [j,w] of adj.get(i)!){if(d+w<dist[j]!){dist[j]=d+w;push(d+w,j);}}}
    for(let i=0;i<n;i++){const d=dist[rep[i]!]!;if(Number.isFinite(d))uv.setY(i,(low+d)*7);}
    uv.needsUpdate=true;
  }
  // The knit's wrap-round seam, down the middle of the back: the mapping goes round the body once (u from −4.5 to 4.5),
  // and a triangle across the seam had its texture squeezed back across the whole width, a smeared stripe. Its
  // vertices on the one side get twins on the other (u + 9), so the knit runs on across it.
  {
    const g=coat.geometry,idx=g.index!,A=g.attributes,uv=A.uv as THREE.BufferAttribute,n=uv.count,period=9;
    const extra:number[]=[],twin=new Map<number,number>();
    const arr=Array.from(idx.array as ArrayLike<number>);
    for(let t=0;t<arr.length;t+=3){
      const us=[0,1,2].map(e=>uv.getX(arr[t+e]!));if(Math.max(...us)-Math.min(...us)<period/2)continue;
      for(let e=0;e<3;e++){const i=arr[t+e]!;if(uv.getX(i)>0)continue;let j=twin.get(i);if(j===undefined){j=n+extra.length;extra.push(i);twin.set(i,j);}arr[t+e]=j;}
    }
    if(extra.length){
      for(const [k,a] of Object.entries(A)){const at=a as THREE.BufferAttribute,s2=at.itemSize,src=at.array as ArrayLike<number>,Ctor=(at.array as Float32Array).constructor as Float32ArrayConstructor;
        const out=new Ctor((n+extra.length)*s2);out.set(src as Float32Array);extra.forEach((i,q)=>{for(let c=0;c<s2;c++)out[(n+q)*s2+c]=src[i*s2+c]!;if(k==='uv')out[(n+q)*s2]=src[i*s2]!+period;});
        g.setAttribute(k,new THREE.BufferAttribute(out,s2,at.normalized));}
      const groups=g.groups.map(x=>({...x}));g.setIndex(arr);g.clearGroups();for(const x of groups)g.addGroup(x.start,x.count,x.materialIndex);
    }
  }
  // Its inside, seen at the top of the V and round the neck: its own back faces, a shade darker (without, only the dark
  // outline hull showed there, as dark flaps at the V's top corners)
  {
    const hide=new THREE.MeshBasicMaterial({visible:false}),inMat=dress(baseMat!,undefined,C.coatInsideFace,C.coatShade,knit())[0]!;inMat.side=THREE.BackSide;
    const inside=new THREE.SkinnedMesh(coat.geometry,[hide,inMat,hide]);inside.frustumCulled=false;inside.bind(coat.skeleton,coat.bindMatrix);coat.parent!.add(inside);
  }

  // --- skirt
  skirt(body,vrm,dress(baseMat!,baseOutline,'#ffffff','#D3C7CD',plaid()));

  // --- socks, from the shins and ankles
  // inside the shoe: a brown lining over the foot, so the gaps between the shoe's panels show shoe, not sock
  {const feet=boneSet('Bip_L_Foot','Bip_R_Foot','ToeBase');
   grow(body,body.geometry,(i,p)=>feet.has(dominant(body.geometry,i))&&p.y<.095,()=>.0006,()=>[0,0],dress(baseMat!,undefined,C.loaferSole,'#22140f',null));}
  // the shins and the ankle (foot-weighted skin above the toes): down into the shoe, so no skin shows between
  const legBones=boneSet('LowerLeg','Bip_L_Foot','Bip_R_Foot'),footBones=boneSet('Bip_L_Foot','Bip_R_Foot');
  grow(body,body.geometry,(i,p)=>legBones.has(dominant(body.geometry,i))&&p.y<C.sockTop&&p.y>(footBones.has(dominant(body.geometry,i))?(p.z>.015?.09:.05):.045)&&p.z<.06, // on the foot, only above the shoe's collar: high over the instep (where the tongue has gaps), low at the heel and the sides
    (i,p)=>p.y>C.sockTop-.035?.009:footBones.has(dominant(body.geometry,i))?.0008:.005, // thin where the shoe covers it, or it shows through
    p=>[Math.atan2(p.x-Math.sign(p.x)*.077,p.z)/(Math.PI*2)*4,p.y*8],dress(baseMat!,baseOutline,C.sock,C.sockShade,rib()));

  // --- loafers: the shoes, brown
  // loafers from the base model's sneakers: the laces (small separate parts of the mesh) go, the upper
  // is one flat brown and the sole (the lowest 2 cm) a darker one; a saddle strap crosses the instep
  {
    const g=shoes.geometry,pos=g.attributes.position as THREE.BufferAttribute,idx=g.index!,parent=new Int32Array(pos.count).map((_,i)=>i);
    const find=(i:number):number=>{while(parent[i]!==i){parent[i]=parent[parent[i]!]!;i=parent[i]!;}return i;};
    const count=g.groups[0]?.count??idx.count;
    for(let t=0;t<count;t+=3){const a=find(idx.getX(t)),b=find(idx.getX(t+1)),c=find(idx.getX(t+2));parent[b]=a;parent[c]=a;}
    const size=new Map<number,number>();for(let i=0;i<pos.count;i++){const r=find(i);size.set(r,(size.get(r)??0)+1);}
    const upper:number[]=[],sole:number[]=[];
    for(let t=0;t<count;t+=3){
      const tri=[idx.getX(t),idx.getX(t+1),idx.getX(t+2)];if(size.get(find(tri[0]!))!<C.laceParts)continue; // the laces: thin loose loops (the tongue and eyelet panels stay, or the shoe has holes)
      (tri.every(i=>pos.getY(i)<C.soleTop)?sole:upper).push(...tri);
    }
    g.setIndex([...upper,...sole]);g.clearGroups();g.addGroup(0,upper.length,0);g.addGroup(upper.length,sole.length,2);g.addGroup(0,upper.length+sole.length,1);
    const [m0,o0]=shoes.material as MToonMaterial[];
    const flatShoe=(c:string,sh:string)=>{const m=m0!.clone() as MToonMaterial;m.color.set(c);m.shadeColorFactor.set(sh);m.map=null;m.shadeMultiplyTexture=null;m.needsUpdate=true;return m;};
    shoes.material=[flatShoe(C.loafer,'#45291f'),o0!,flatShoe(C.loaferSole,'#22140f')];
    // the strap: a band over the instep, following the shoe's surface (the highest point across it)
    const strapMat=flatShoe(C.strap,'#2c1a13');
    for(const sign of [-1,1]){
      const P:number[]=[],I:number[]=[],xs:number[]=[];
      for(let i=0;i<pos.count;i++)if(Math.sign(pos.getX(i))===sign)xs.push(pos.getX(i));
      const xmin=Math.min(...xs),xmax=Math.max(...xs),zc=C.strapZ,N=16,tops:[number,number][]=[];
      for(let k=0;k<=N;k++){
        const x=xmin+(xmax-xmin)*k/N;let top=0;
        for(let i=0;i<pos.count;i++)if(Math.abs(pos.getX(i)-x)<.008&&Math.abs(pos.getZ(i)-zc)<.012&&size.get(find(i))!>=60)top=Math.max(top,pos.getY(i));
        if(top>C.strapFrom)tops.push([x,top]); // over the instep only: not down the shoe's sides
      }
      // a smooth arch over the instep (the raw tops step where the eyelet panels are)
      tops.splice(0,2);tops.splice(-2,2); // its ends tuck under the sides, not out past them
      for(let k=0;k<tops.length;k++){const w=tops.slice(Math.max(0,k-3),k+4),y=Math.max(...w.map(v=>v[1]));P.push(tops[k]![0],y+.003,zc-.009,tops[k]![0],y+.003,zc+.009);}
      for(let k=1;k<P.length/6;k++)I.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k);
      // skinned to the foot, like the shoe itself
      const sg=new THREE.BufferGeometry(),n=P.length/3,fb=boneIndex(sign>0?'leftFoot':'rightFoot');
      sg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));sg.setIndex(I);sg.computeVertexNormals();
      sg.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:fb),4));
      sg.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:1),4));
      const m=strapMat.clone() as MToonMaterial;m.side=THREE.DoubleSide;sg.addGroup(0,I.length,0);
      attach(shoes,sg,[m]);
    }
  }


  // the base model's T-shirt and shorts are replaced
  tops.visible=false;bottoms.visible=false;
  // --- buttons down the front below the V, and the pink ribbon tie at the collar: small rigid pieces
  // carried by the chest bones, placed on the cardigan's surface
  const coatPos=coat.geometry.attributes.position as THREE.BufferAttribute;
  // the front of a surface at height y (centre line, front half only)
  const frontOf=(pos:THREE.BufferAttribute)=>(y:number)=>{let z=-Infinity;for(let i=0;i<pos.count;i++)if(pos.getZ(i)>centreZ&&Math.abs(pos.getX(i))<.012&&Math.abs(pos.getY(i)-y)<.012)z=Math.max(z,pos.getZ(i));return z;};
  const frontAt=frontOf(coatPos),shirtFront=frontOf(shirt.geometry.attributes.position as THREE.BufferAttribute);
  // placed in the body's rest space, carried by a bone; the bone's own rest rotation is undone, so a piece
  // keeps the orientation it was built in (without this the ribbon's tails stood off the chest)
  const carry=(bone:Bone,obj:THREE.Object3D,at:THREE.Vector3)=>{const node=vrm.humanoid.getRawBoneNode(bone)!;vrm.scene.updateMatrixWorld(true);
    const w=body.localToWorld(at.clone());node.add(obj);obj.position.copy(node.worldToLocal(w));
    obj.quaternion.premultiply(node.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(body.getWorldQuaternion(new THREE.Quaternion())));};
  const flat=(color:string,shade:string)=>{const m=dress(baseMat!,undefined,color,shade,null)[0]!;m.side=THREE.FrontSide;return m;};
  const buttonMat=flat('#4C4658','#2a2534');
  for(const [k,y] of [C.vBottom-.004,C.vBottom-.058,C.vBottom-.112].entries()){
    const b=new THREE.Mesh(new THREE.SphereGeometry(.0085,14,10),buttonMat);b.scale.z=.45;
    b.userData.rigid=true;b.userData.snapTo=coat;b.userData.snapGap=.002; // keeps its shape, and sits on the cardigan, when the body's proportions change (shape.ts proportions())
    carry(k?'spine':'chest',b,new THREE.Vector3(.004,y,frontAt(y)+.002));
  }
  const ribbonMat=flat(C.ribbon,C.ribbonShade),bow=new THREE.Group();
  // the same full-looped bow as in her hair, smaller, and without its own tails (the long ones follow)
  const knot=ribbonBow(ribbonMat);knot.children.filter(c=>c.position.y<-.003).forEach(c=>knot.remove(c));knot.scale.setScalar(.62);bow.add(knot);
  const knotY=C.vTop-.03;
  bow.userData.rigid=true;carry('upperChest',bow,new THREE.Vector3(0,knotY,shirtFront(knotY)+.006));
  // the tails: one continuous strip each, lying along the shirt from the knot down over the chest
  for(const side of [-1,1]){
    const steps=12,pts:THREE.Vector3[]=[];
    for(let k=0;k<=steps;k++){const t=k/steps,y=knotY-.004-t*.1;pts.push(new THREE.Vector3(side*(.005+t*.014),y,Math.max(shirtFront(y),shirtFront(y+.012),shirtFront(y-.012))+.006));}
    const origin=pts[0]!.clone(),P:number[]=[],I:number[]=[],w=.0034;
    pts.forEach((q,k)=>{const d=q.clone().sub(origin);P.push(d.x-w,d.y,d.z,d.x+w,d.y,d.z);if(k)I.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    const m=ribbonMat.clone() as MToonMaterial;m.side=THREE.DoubleSide;
    carry('upperChest',new THREE.Mesh(g,m),origin);
  }
  // the shirt's collar, all round the neck: a stand, and a fall turned down over the cardigan's neckline,
  // open at the front and coming to a point on each side of the bow (as on the head turnaround)
  {
    const N=72,V=10,P:number[]=[],I:number[]=[],cz=C.neckZ,open=THREE.MathUtils.degToRad(12);
    const ring=(a:number,rx:number,rz:number,y:number)=>new THREE.Vector3(Math.sin(a)*rx,y,cz+Math.cos(a)*rz);
    // The two cut edges, measured from the vertices on them: the shirt's (the collar's stand rises from it) and the
    // cardigan's (the collar's fall ends just inside and above it, so the collar and the cardigan's neckline meet in
    // one line). Radius and height at each angle about the neck, smoothed round.
    const NB=72,bin=(a:number)=>Math.floor((((a/(Math.PI*2))%1+1)%1)*NB)%NB;
    const edgeOf=(g:THREE.BufferGeometry,f:(p:THREE.Vector3)=>number|null,fallbackR:number,fallbackY:number)=>{
      const pos=g.attributes.position as THREE.BufferAttribute,acc:[number,number,number][]=Array.from({length:NB},()=>[0,0,0] as [number,number,number]),p=new THREE.Vector3();
      for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);const v=f(p);if(v===null||Math.abs(v)>1e-4)continue;const b=bin(Math.atan2(p.x,p.z-cz)),c=acc[b]!;c[0]+=Math.hypot(p.x,p.z-cz);c[1]+=p.y;c[2]+=1;}
      const has=acc.map(c=>c[2]!>0),raw=acc.map(c=>c[2]?[c[0]!/c[2]!,c[1]!/c[2]!]:[fallbackR,fallbackY]);
      const get=(a:number,j:0|1)=>{const fpos=((a/(Math.PI*2))%1+1)%1*NB-.5;let s2=0,w=0;for(let d=-3;d<=4;d++){const b=Math.floor(fpos)+d,bb=((b%NB)+NB)%NB;if(!has[bb])continue;const ww=Math.max(0,4-Math.abs(fpos-b));s2+=raw[bb]![j]!*ww;w+=ww;}return w?s2/w:(j?fallbackY:fallbackR);};
      return {r:(a:number)=>get(a,0),y:(a:number)=>get(a,1)};
    };
    // (the shirt's edge is the ellipse at the level: measured, the few vertices on it behind the neck made the collar's
    // edge a polygon; the stand rises from the designed line itself, as the shirt is cut along it)
    const ell=(a:number)=>1/Math.hypot(Math.sin(a)/C.shirtNeck[0],Math.cos(a)/C.shirtNeck[1]),base={r:ell,y:(_:number)=>C.shirtNeckY};void edgeOf;
    const top=C.neckline+.032;
    for(let i=0;i<=N;i++){
      const a=open+(Math.PI*2-2*open)*i/N,front=Math.max(0,1-Math.min(a,Math.PI*2-a)/1.0); // 1 at the opening, 0 from about 57° round
      for(let k=0;k<=V;k++){
        const v=k/V;let q:THREE.Vector3;
        // the stand: from the shirt's cut edge (wide) in to the neck and up
        if(v<.4){const t=v/.4,r0=base.r(a)-.0005,y0=base.y(a);q=ring(a,r0+(.0525-r0)*t,r0+(.0525-r0)*t,y0+(top-y0)*t);} // from the shirt's cut edge exactly
        // the fall: turned down and out over the cardigan's neckline; at the front it runs into a point
        // (shorter and closer at the back and sides, its edge lying on the cardigan's neckline: wider and longer, it went into
        // the cardigan and its edge showed as a jagged white line round the neck, 2026-11-29)
        else{const t=(v-.4)/.6,e=Math.sin(t*Math.PI/2);
          // at the front, the points (as on the head turnaround); elsewhere from the stand's top out and down onto the
          // cardigan's neckline, bowing out a little on the way (a turned-down collar, not a cone)
          const pt=ring(a,.052+(C.collarOut+.03*front)*e,.053+(C.collarOut-.004+.03*front)*e,C.neckline+.032-(C.collarDrop+.045*front*front)*e);
          // elsewhere turned down over the stand all round, a fixed width, its edge a little outside and below the
          // stand's foot (on the shirt; the cardigan's neckline lies further out on the shoulders, and behind)
          const rE=base.r(a)+C.collarTuck[0],yE=base.y(a)-C.collarTuck[1],rr=.0525+(rE-.0525)*e+.004*Math.sin(Math.PI*t),yy=top+(yE-top)*Math.sin(t*Math.PI/2)**.9,on=ring(a,rr,rr,yy);
          const w=Math.min(1,front*1.6);q=on.lerp(pt,w*w*(3-2*w));}
        P.push(q.x,q.y,q.z);
        if(i&&k)I.push((i-1)*(V+1)+k-1,i*(V+1)+k-1,(i-1)*(V+1)+k,i*(V+1)+k-1,i*(V+1)+k,(i-1)*(V+1)+k);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    const m=flat(C.shirt,C.shirtShade);m.side=THREE.DoubleSide;
    const collar=new THREE.Mesh(g,m);carry('upperChest',collar,new THREE.Vector3());
  }
  void shirt;
}
