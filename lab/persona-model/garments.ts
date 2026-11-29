/**
 * The upper body's clothes, made again layer by layer on her own body (the user, 2026-11-29: the old ones were the base
 * model's T-shirt reshaped and patched, and every motion showed it): first the shirt, then the ribbon at its collar,
 * then (next) the cardigan.
 *
 *   shirt   grown out of the body's own skin (subdivided, smooth normals, a few millimetres out), so it fits her and
 *           bends exactly as her skin does (the same bone weights); long sleeves; cut cleanly (clothes.ts cleanCut)
 *           round the neck, at the wrists, and at the waist where it is tucked into the skirt. A stand-and-fall collar
 *           rises from its neckline, a placket and buttons run down the front.
 *   ribbon  a small pink bow at the collar's front, its two tails lying down the shirt.
 */
import * as THREE from 'three';
import {MToonMaterial, type VRM} from '@pixiv/three-vrm';
import {CLOTHES as C, attach, bodyWeights, cleanCut, dress, grow, subdivide} from './clothes';
import {bow as ribbonBow} from './headwear';

type Bone=Parameters<VRM['humanoid']['getRawBoneNode']>[0];

export const SHIRT = {
  /** How far out from the skin (m): body, sleeves. */
  ease: .007,
  /** The sleeve's extra fullness at its fullest (m), and the radius round the arm's axis that counts as arm (m). */
  sleeveFull: .012, armRadius: .075,
  /** Under the arm, at the shoulder, the sleeve takes skin this far from the arm's axis (m), so it reaches the body's edge
   *  all round (with .075 everywhere, the armpit was left open). */
  armRadiusTop: .115,
  /** The shirt hangs from this height down (m), drawing in by this share towards the waist, and is drawn into the
   *  waistband over the last few cm (m). */
  drapeFrom: 1.2, drapeTaper: .05, tuckBlend: .04,
  /** Under the arm the body reaches this far past the seam, inside the sleeve (m). */
  underArm: .05,
  /** How much of the body's bone weights come from the nearest skin where it is not wrapped onto it (0…1). */
  skinBones: 0, // (1 tried: the chest took the shoulders' weights and tore at the collarbones)
  /** The body shrink-wraps onto the skin where the skin is nearer than wrapNear (m), not at all beyond wrapFar. */
  wrapNear: .02, wrapFar: .09, // (to .055 the wrap ended in a step down her side under the arm)
  /** …and only out from the middle by this much (m, starting, full). */
  wrapFrom: [.075,.12] as [number,number],
  /** The shoulder seam, this far out from the shoulder joint (m); the sleeve reaches this far in under the body's edge. */
  seam: .03, overlap: .012,
  /** Tucked into the skirt: cut this far above the skirt's waistband (m; the skirt covers the edge). */
  tuck: .025,
  /** The sleeve ends this far up the forearm from the wrist joint (m). */
  cuffBack: .012,
  /** The collar: the stand's height (m), the fall's width out from the stand (m), and how far down its points reach (m). */
  stand: .026, fall: .02, points: .045,
  /** The buttons down the front: heights (m), radius (m). */
  buttons: [1.21,1.15,1.09,1.03] as number[], buttonR: .0045,
};

/** Normals averaged over every vertex at the same place (the skin's UV seams split them; offset along split normals, a
 *  garment would crack along every seam). */
function smoothNormals(g:THREE.BufferGeometry){
  const pos=g.attributes.position as THREE.BufferAttribute;g.computeVertexNormals();const nor=g.attributes.normal as THREE.BufferAttribute;
  const key=(i:number)=>`${Math.round(pos.getX(i)*1e4)},${Math.round(pos.getY(i)*1e4)},${Math.round(pos.getZ(i)*1e4)}`,sum=new Map<string,THREE.Vector3>();
  for(let i=0;i<pos.count;i++){const k=key(i),v=sum.get(k)??sum.set(k,new THREE.Vector3()).get(k)!;v.x+=nor.getX(i);v.y+=nor.getY(i);v.z+=nor.getZ(i);}
  for(let i=0;i<pos.count;i++){const v=sum.get(key(i))!.clone().normalize();nor.setXYZ(i,v.x,v.y,v.z);}
  nor.needsUpdate=true;
}

export function garments(vrm:VRM){
  const meshes:THREE.SkinnedMesh[]=[];vrm.scene.traverse(o=>{if((o as THREE.SkinnedMesh).isSkinnedMesh)meshes.push(o as THREE.SkinnedMesh);});
  const body=meshes.find(m=>(m.material as MToonMaterial[])[0]?.name==='Body_00_SKIN')!,tops=meshes.find(m=>(m.material as MToonMaterial[])[0]?.name==='Tops_01_CLOTH')!;
  const [baseMat,baseOutline]=tops.material as MToonMaterial[];
  vrm.scene.updateMatrixWorld(true);
  const rest=(n:Bone)=>body.worldToLocal(vrm.humanoid.getRawBoneNode(n)!.getWorldPosition(new THREE.Vector3()));
  const smooth=(a:number,b:number,x:number)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  const S=SHIRT,cz=C.neckZ;

  // ---- the shirt
  // This body has no skin under the T-shirt's chest (the base model's maker removed what the T-shirt covered): only the
  // shoulders, the arms and the waist are there. So the shirt is made of two parts:
  //   the body   the T-shirt's torso shrink-wrapped onto her: where her skin is near, it lies on the skin (a few
  //              millimetres out) and moves with the skin's bones; only over the chest, where there is no skin, it keeps
  //              the T-shirt's own shape and bones (blended between, by the distance to the skin)
  //   the sleeves grown out of her arms' skin, by the same ease
  // Both are cut at the same plane at each shoulder, so they meet on one surface, with no step.
  const skin=subdivide(body.geometry);smoothNormals(skin);
  const skinPos=skin.attributes.position as THREE.BufferAttribute,skinNor=skin.attributes.normal as THREE.BufferAttribute,skinSI=skin.attributes.skinIndex as THREE.BufferAttribute,skinSW=skin.attributes.skinWeight as THREE.BufferAttribute;
  const skinPts:number[]=[];{const ix=skin.index!,u=new Set<number>();for(let t=0;t<ix.count;t++)u.add(ix.getX(t));for(const i of u)if(skinPos.getY(i)>C.waist-.1&&skinPos.getY(i)<1.45)skinPts.push(i);}
  // (the torso's skin only, not the arm's: a vertex at her side was pulled onto the arm hanging beside it, and her side's
  // skin came through)
  const nearestSkin=(p:THREE.Vector3)=>{let best=-1,bd=Infinity;for(const j of skinPts){if(Math.abs(skinPos.getX(j))>seamXof()+.015)continue;const d=(skinPos.getX(j)-p.x)**2+(skinPos.getY(j)-p.y)**2+(skinPos.getZ(j)-p.z)**2;if(d<bd){bd=d;best=j;}}return {j:best,d:Math.sqrt(bd)};};
  const seamX=Math.abs(rest('leftUpperArm').x)+S.seam,seamXof=()=>seamX;
  const arms=(['left','right'] as const).map(side=>{const el=rest(`${side}LowerArm`),wr=rest(`${side}Hand`);return {sign:Math.sign(wr.x),wr,dir:wr.clone().sub(el).normalize()};});
  const onArm=(p:THREE.Vector3)=>Math.abs(p.x)>.16;
  const mats=dress(baseMat!,baseOutline,C.shirt,C.shirtShade,null);
  // the body: the T-shirt's torso, up to the shoulder seams
  const tee=subdivide(tops.geometry);smoothNormals(tee);
  const torso=grow(tops,tee,(_,p)=>p.y>C.waist-.06&&Math.abs(p.x)<seamX+.03,()=>0,p=>[p.x,p.y],mats);torso.name='shirt';
  {const g=torso.geometry,pos=g.attributes.position as THREE.BufferAttribute,si=g.attributes.skinIndex as THREE.BufferAttribute,sw=g.attributes.skinWeight as THREE.BufferAttribute,p=new THREE.Vector3();
   const map=new Map<number,number>();body.skeleton.bones.forEach((b,i)=>map.set(i,torso.skeleton.bones.indexOf(b)));
   for(let i=0;i<pos.count;i++){
     // only out at the shoulders, where the sleeves join (over the front and back it keeps the T-shirt's own smooth shape:
     // wrapped there too, it creased where the skin under the chest gives out)
     // Its bones come from the skin everywhere (the T-shirt's own weights, made for a T-shirt, folded the sides into
     // creases when an arm came up, 2026-11-29): from the nearest point of her torso's skin.
     p.fromBufferAttribute(pos,i);const side=smooth(S.wrapFrom[0],S.wrapFrom[1],Math.abs(p.x));
     const {j,d}=nearestSkin(p),atSeam=smooth(seamX-.04,seamX-.015,Math.abs(p.x)),k=Math.max(side*(1-smooth(S.wrapNear,S.wrapFar,d)),atSeam*(d<.07?1:0));if(j<0)continue; // at the seam always on the skin, where the sleeve meets it
     const target=new THREE.Vector3(skinPos.getX(j)+skinNor.getX(j)*S.ease,skinPos.getY(j)+skinNor.getY(j)*S.ease,skinPos.getZ(j)+skinNor.getZ(j)*S.ease);
     p.lerp(target,k);pos.setXYZ(i,p.x,p.y,p.z);
     const kw=Math.max(k,S.skinBones),wts=new Map<number,number>();
     for(let c=0;c<4;c++){const x=sw.getComponent(i,c)*(1-kw);if(x>0){const b=si.getComponent(i,c);wts.set(b,(wts.get(b)??0)+x);}}
     for(let c=0;c<4;c++){const x=skinSW.getComponent(j,c)*kw,b=map.get(skinSI.getComponent(j,c))!;if(x>0&&b>=0)wts.set(b,(wts.get(b)??0)+x);}
     const top=[...wts].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((a,[,x])=>a+x,0)||1;
     for(let c=0;c<4;c++){si.setComponent(i,c,top[c]?.[0]??0);sw.setComponent(i,c,(top[c]?.[1]??0)/sum);}
   }
   pos.needsUpdate=true;si.needsUpdate=true;sw.needsUpdate=true;
   // Hanging (the user, 2026-11-29: the shirt hugged her waist like a skin; cloth falls from the chest): below the
   // chest, at each angle round her, the shirt stands no further in than the furthest it reaches above (down to that
   // height), so it falls straight from the bust and the shoulder blades; just above the skirt it is drawn in to the
   // waistband, as it is tucked in.
   {const NB=64,cz0=-.01,yTop=S.drapeFrom,yTuck=C.waist-S.tuck,ang=(x:number,z:number)=>((Math.atan2(x,z-cz0)/(Math.PI*2)+1)%1)*NB,HB=40;
    const reach=new Float32Array(NB*HB),hb=(y:number)=>Math.max(0,Math.min(HB-1,Math.floor((yTop-y)/(yTop-yTuck)*HB)));
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);if(y>yTop+.02||y<yTuck||Math.abs(x)>seamX)continue;const b=Math.floor(ang(x,z))%NB,h=y>yTop?0:hb(y);reach[b*HB+h]=Math.max(reach[b*HB+h]!,Math.hypot(x,z-cz0));}
    for(let b=0;b<NB;b++)for(let h=1;h<HB;h++)reach[b*HB+h]=Math.max(reach[b*HB+h]!,reach[b*HB+h-1]!); // the furthest above, carried down
    const sm=(b:number,h:number)=>{let s2=0,w=0;for(let d=-2;d<=2;d++){const ww=3-Math.abs(d);s2+=reach[(((b+d)%NB+NB)%NB)*HB+h]!*ww;w+=ww;}return s2/w;};
    const p=new THREE.Vector3();
    for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);if(p.y>yTop||p.y<yTuck-.02||Math.abs(p.x)>seamX-.02)continue;
      const r=Math.hypot(p.x,p.z-cz0);if(r<1e-4)continue;
      const fall=smooth(yTop,yTop-.05,p.y),tuck=smooth(yTuck+S.tuckBlend,yTuck,p.y),side=1-smooth(seamX-.06,seamX-.02,Math.abs(p.x));
      const want=Math.max(r,sm(Math.floor(ang(p.x,p.z))%NB,hb(p.y))*(1-S.drapeTaper*(yTop-p.y)/(yTop-yTuck))),r2=r+(want-r)*fall*(1-tuck)*side;
      pos.setXYZ(i,p.x*r2/r,p.y,cz0+(p.z-cz0)*r2/r);}
    // tucked in: from just above the skirt's waistband down, inside the skirt's own outline (clothes.ts skirt(): an
    // ellipse round z 0.02, 0.122 × 0.1 m at the band, widening below), so the band lies over it
    for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);const k=smooth(C.waist+.035,C.waist+.005,p.y);if(k<=0)continue;
      const t=Math.max(0,(C.waist-p.y)/(C.waist-C.skirtHem)),q=Math.min(1,t/.45),rx=.13+(.168-.13)*q,rz=.106+(.112-.106)*q,zc=.02-.02*q;
      const dx=p.x,dz=p.z-zc,e=Math.hypot(dx/rx,dz/rz),lim=1-.006/Math.min(rx,rz);if(e<=lim)continue;
      const f=1+(lim/e-1)*k;pos.setXYZ(i,dx*f,p.y,zc+dz*f);}
    pos.needsUpdate=true;}
   // where it is tucked in it moves with the hips, as the skirt's band does (on the spine's weights, it turned against
   // the skirt when she walked and came out at her side)
   {const hipsBone=torso.skeleton.bones.indexOf(vrm.humanoid.getRawBoneNode('hips') as THREE.Bone);
    for(let i=0;i<pos.count;i++){const k=smooth(C.waist+.05,C.waist,pos.getY(i));if(k<=0)continue;
      const wts=new Map<number,number>();for(let c=0;c<4;c++){const x=sw.getComponent(i,c)*(1-k);if(x>0){const b=si.getComponent(i,c);wts.set(b,(wts.get(b)??0)+x);}}
      wts.set(hipsBone,(wts.get(hipsBone)??0)+k);const top=[...wts].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((a,[,x])=>a+x,0)||1;
      for(let c=0;c<4;c++){si.setComponent(i,c,top[c]?.[0]??0);sw.setComponent(i,c,(top[c]?.[1]??0)/sum);}}
    si.needsUpdate=true;sw.needsUpdate=true;}
   // the shoulder seams; under the arm the body runs on into the sleeve a little (it is inside it there), so the
   // sleeve's opening under the arm is closed by the body (cut at the seam all round, one looked into the sleeve
   // from the armpit, the user 2026-11-29)
   {const axisY=rest('leftUpperArm').y;cleanCut(g,p=>seamX+S.underArm*smooth(axisY+.015,axisY-.015,p.y)-Math.abs(p.x));}
   cleanCut(g,p=>p.y<1.2?null:Math.max(Math.hypot(p.x/C.shirtNeck[0],(p.z-cz)/C.shirtNeck[1])-1,10*(C.shirtNeckY-p.y))); // round the neck
   cleanCut(g,p=>p.y-(C.waist-S.tuck)); // the waist, under the skirt's band
   g.computeVertexNormals();}
  // the sleeves: the arms' skin, from just inside the seam (under the body's edge) to the wrists
  // The arm's skin only: within a cylinder round the arm's axis (shoulder joint to wrist, at rest, the T pose), beyond the
  // seam (chosen by x alone, the skin down her sides under the arm came with it, and lay over the shirt's body as a
  // second layer with an edge). Looser than the body: a blouse sleeve, fullest over the forearm, eased in at the cuff.
  const armAxis=(['left','right'] as const).map(side=>({a:rest(`${side}UpperArm`),b:rest(`${side}Hand`)}));
  const armT=(p:THREE.Vector3)=>{const {a,b}=armAxis[p.x>0?0:1]!,d=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(d)/d.lengthSq()));return {t,dist:p.distanceTo(a.clone().addScaledVector(d,t))};};
  const sleeveEase=(p:THREE.Vector3)=>{const {t}=armT(p);return S.ease+.0012+S.sleeveFull*Math.sin(Math.PI*Math.min(1,t/.92))**1.3;};
  const sleeves=grow(body,skin,(_,p)=>Math.abs(p.x)>seamX-S.overlap&&armT(p).dist<S.armRadius+(S.armRadiusTop-S.armRadius)*(1-smooth(.08,.22,armT(p).t)),(_,p)=>sleeveEase(p),p=>[p.x,p.y],mats); // (at the seam a hair over the body's edge, which it covers)
  sleeves.name='shirt-sleeves';
  {const g=sleeves.geometry;
   cleanCut(g,p=>Math.abs(p.x)-(seamX-S.overlap));
   for(const a of arms)cleanCut(g,p=>Math.sign(p.x)!==a.sign||!onArm(p)?null:-(p.clone().sub(a.wr).dot(a.dir)+S.cuffBack));
   g.computeVertexNormals();}
  const shirt=torso;
  // its cut neckline, measured: radius and height at each angle about the neck, smoothed (the collar rises from it)
  const NB=72,bin=(a:number)=>Math.floor((((a/(Math.PI*2))%1+1)%1)*NB)%NB;
  const neck=(()=>{const pos=shirt.geometry.attributes.position as THREE.BufferAttribute,acc=Array.from({length:NB},()=>[0,0,0] as [number,number,number]);
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);if(y<1.25)continue;const f=Math.max(Math.hypot(x/C.shirtNeck[0],(z-cz)/C.shirtNeck[1])-1,10*(C.shirtNeckY-y));if(Math.abs(f)>1e-4)continue;
      const c=acc[bin(Math.atan2(x,z-cz))]!;c[0]+=Math.hypot(x,z-cz);c[1]+=y;c[2]+=1;}
    const has=acc.map(c=>c[2]>0),raw=acc.map(c=>c[2]?[c[0]/c[2],c[1]/c[2]]:[0,0]);
    const get=(a:number,j:0|1)=>{const f=((a/(Math.PI*2))%1+1)%1*NB-.5;let s2=0,w=0;for(let d=-5;d<=6;d++){const b=Math.floor(f)+d,bb=((b%NB)+NB)%NB;if(!has[bb])continue;const ww=Math.max(0,6-Math.abs(f-b));s2+=raw[bb]![j]!*ww;w+=ww;}return w?s2/w:(j?C.shirtNeckY:.05);};
    return {r:(a:number)=>get(a,0),y:(a:number)=>get(a,1)};})();

  // ---- the collar: a stand from the neckline up, and a fall turned down over it, open at the front in two points
  {
    const N=96,V=12,P:number[]=[],I:number[]=[],open=THREE.MathUtils.degToRad(14);
    const ring=(a:number,r:number,y:number)=>new THREE.Vector3(Math.sin(a)*r,y,cz+Math.cos(a)*r);
    for(let i=0;i<=N;i++){
      const a=open+(Math.PI*2-2*open)*i/N,front=Math.max(0,1-Math.min(a,Math.PI*2-a)/1.1),r0=neck.r(a)-.001,y0=neck.y(a),top=y0+S.stand;
      for(let k=0;k<=V;k++){
        const v=k/V;let q:THREE.Vector3;
        if(v<.45){const t=v/.45;q=ring(a,r0-.003*Math.sin(t*Math.PI/2),y0+(top-y0)*t);}  // the stand: up, a little in
        else{const t=(v-.45)/.55,e=Math.sin(t*Math.PI/2);                                   // the fall: over and down, out a little
          q=ring(a,r0-.003+(S.fall+.012*front)*e+.003*Math.sin(Math.PI*t),top+.002-(S.stand-.004+S.points*front*front)*Math.sin(t*Math.PI/2)**.9);}
        P.push(q.x,q.y,q.z);
        if(i&&k)I.push((i-1)*(V+1)+k-1,i*(V+1)+k-1,(i-1)*(V+1)+k,i*(V+1)+k-1,i*(V+1)+k,(i-1)*(V+1)+k);
      }
    }
    const g=new THREE.BufferGeometry(),n=P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Array(n*4).fill(0),4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:1),4));
    const mats=dress(baseMat!,baseOutline,C.shirt,C.shirtShade,null);mats.forEach((_,k)=>g.addGroup(0,I.length,k));
    const collar=attach(body,g,mats);collar.name='collar';bodyWeights(collar,body,()=>1); // bends with the neck and shoulders as the shirt does
  }

  // the front of the shirt at a height (its surface on the middle line), for the placket, buttons and ribbon tails
  const sp=shirt.geometry.attributes.position as THREE.BufferAttribute;
  // (exactly on its surface: the line through (x, y) along z met with each front-facing triangle; the nearest vertex
  // within a centimetre, as before, came out in steps, and the placket and the ribbon's tails zigzagged)
  const six=shirt.geometry.index!;
  const frontAt=(y:number,x=0)=>{let z=-Infinity;
    for(let t=0;t<six.count;t+=3){const a=six.getX(t),b=six.getX(t+1),c=six.getX(t+2);
      const ax=sp.getX(a),ay=sp.getY(a),bx=sp.getX(b),by=sp.getY(b),cx=sp.getX(c),cy=sp.getY(c);
      if(Math.min(sp.getZ(a),sp.getZ(b),sp.getZ(c))<0)continue;
      const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-12)continue;
      const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;
      z=Math.max(z,u*sp.getZ(a)+v*sp.getZ(b)+w*sp.getZ(c));}
    return Number.isFinite(z)?z:.06;};
  const strip=(pts:THREE.Vector3[],w:number,lift:number,mats:THREE.Material[],name:string)=>{
    const P:number[]=[],I:number[]=[];pts.forEach((p,k)=>{P.push(p.x-w/2,p.y,p.z+lift,p.x+w/2,p.y,p.z+lift);if(k)I.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k);});
    const g=new THREE.BufferGeometry(),n=P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Array(n*4).fill(0),4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:1),4));
    mats.forEach((_,k)=>g.addGroup(0,I.length,k));const m=attach(body,g,mats);m.name=name;bodyWeights(m,body,()=>1);return m;};
  // ---- the placket: a band down the middle of the front, a shade darker, and buttons on it
  {const ys:number[]=[];for(let y=C.shirtNeckY-.02;y>C.waist+.004;y-=.01)ys.push(y);
   const pm=dress(baseMat!,undefined,C.shirt,C.shirtShade,null)[0]!;pm.color.set('#ECE8E2');pm.side=THREE.DoubleSide;
   strip(ys.map(y=>new THREE.Vector3(0,y,frontAt(y))),.016,.0012,[pm],'placket');
   const bm=dress(baseMat!,undefined,'#F2EEE8','#B9B3BF',null)[0]!;
   for(const y of S.buttons){const geo=new THREE.CylinderGeometry(S.buttonR,S.buttonR,.0018,14);geo.rotateX(Math.PI/2);geo.translate(0,y,frontAt(y)+.0025);
     const n=geo.attributes.position!.count;geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Array(n*4).fill(0),4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:1),4));
     const m=attach(body,geo,[bm]);m.name='button';bodyWeights(m,body,()=>1);}}

  // ---- the ribbon: a bow at the collar's front, and its two tails down the shirt
  {const rm=dress(baseMat!,undefined,C.ribbon,C.ribbonShade,null)[0]!;rm.side=THREE.DoubleSide;
   const knotY=neck.y(0)+.004,knotZ=frontAt(knotY)+.006;
   // the bow (the same full-looped bow as in her hair, smaller), carried by the upper chest
   const bow=ribbonBow(rm);bow.children.filter(c=>c.position.y<-.003).forEach(c=>bow.remove(c));bow.scale.setScalar(.6);
   const chest=vrm.humanoid.getRawBoneNode('upperChest')!;const w=body.localToWorld(new THREE.Vector3(0,knotY,knotZ));chest.add(bow);bow.position.copy(chest.worldToLocal(w));
   bow.quaternion.copy(chest.getWorldQuaternion(new THREE.Quaternion()).invert());bow.userData.rigid=true;bow.name='ribbon-bow';
   // the tails: from under the knot down and a little apart, lying on the shirt
   for(const side of [-1,1]){const pts:THREE.Vector3[]=[];for(let k=0;k<=14;k++){const t=k/14,y=knotY-.006-t*.085,x=side*(.004+.012*t);pts.push(new THREE.Vector3(x,y,frontAt(y,x)));}
     strip(pts,.007,.003,[rm],'ribbon-tail');}}
}
