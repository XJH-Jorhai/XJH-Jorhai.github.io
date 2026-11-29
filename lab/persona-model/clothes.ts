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
export const knit=()=>pattern(128,(x,s)=>{
  x.fillStyle='#fff';x.fillRect(0,0,s,s);
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#e6e6e6':'#f8f8f8';x.fillRect(i*s/8,0,s/16,s);}
  x.strokeStyle='#d2d2d2';x.lineWidth=s/22;
  for(let k=0;k<2;k++){x.beginPath();for(let y=0;y<=s;y+=2){const px=s/2+Math.sin((y/s)*Math.PI*2+k*Math.PI)*s/10;y?x.lineTo(px,y):x.moveTo(px,y);}x.stroke();}
});
export const rib=()=>pattern(64,(x,s)=>{x.fillStyle='#fff';x.fillRect(0,0,s,s);for(let i=0;i<8;i++){x.fillStyle='#e4e4e4';x.fillRect(i*s/8,0,s/16,s);}});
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
export function cleanCut(g:THREE.BufferGeometry,f:(p:THREE.Vector3)=>number|null,onto?:(p:THREE.Vector3)=>void,remove=true){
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
export function bodyWeights(dst:THREE.SkinnedMesh,body:THREE.SkinnedMesh,w:(p:THREE.Vector3)=>number){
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

export function attach(src:THREE.SkinnedMesh,geo:THREE.BufferGeometry,mats:THREE.Material[]){
  const mesh=new THREE.SkinnedMesh(geo,mats);mesh.frustumCulled=false;mesh.bind(src.skeleton,src.bindMatrix);src.parent!.add(mesh);return mesh;
}

/** Midpoint subdivision (every triangle into four), skin weights merged, so a cut can follow a smooth line. */
export function subdivide(g:THREE.BufferGeometry){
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
  stiffness:[3,1.6,1.1], hitRadius:[.015,.026,.03], gravity:.45, drag:.5, // (gravity .35 and stiffer: the skirt stood out, not hanging, the user 2026-11-29)
  /** The thighs' colliders: radius (m), and how far down the thigh they reach (share of its length). */
  thigh:.074, thighLength:1,
};
function skirt(body:THREE.SkinnedMesh,vrm:VRM,mats:THREE.Material[]){
  const S=SKIRT,K=S.chains,J=S.joints;
  const seg=C.pleats*6,rings=18,P:number[]=[],U:number[]=[],SI:number[]=[],SW:number[]=[],I:number[]=[];
  // radii (x, z) and centre z at the waist, the hips and the hem, from the body's cross-sections
  const prof=(t:number)=>{
    const lerp=(a:number,b:number,k:number)=>a+(b-a)*k;
    if(t<.45){const k=t/.45;return {rx:lerp(.13,.168,k),rz:lerp(.106,.112,k),cz:lerp(.02,0,k)};}
    const k=(t-.45)/.55;return {rx:lerp(.168,.198,k),rz:lerp(.112,.145,k),cz:0}; // (a little less flared at the hem: it stood out)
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
export function tube(body:THREE.SkinnedMesh,from:THREE.Vector3,to:THREE.Vector3,bones:[number,number],elbowT:number,radius:(t:number)=>number,t0:number,t1:number,mats:THREE.Material[]){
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
  const boneIndex=(n:Bone)=>skel.bones.indexOf(vrm.humanoid.getRawBoneNode(n) as THREE.Bone);

  // (the upper body's clothes: garments.ts, each made on the body's own skin, layer by layer)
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
}
