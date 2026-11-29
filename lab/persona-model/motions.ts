/**
 * Motions, to see the clothes and hair move with her (the user, 2026-11-29: "let her do other things and see whether
 * the clothes follow"). Each is a pose over time: rotations (x, y, z, radians, Euler XYZ) of the normalized humanoid
 * bones, on top of the rest (T pose; the model faces +z, her left is +x). Bones a motion leaves out keep the standing
 * pose. main.ts eases every bone towards the current target each frame, so changing motion blends.
 *
 * Conventions found on this rig: an arm hangs down by rotating its upper arm about z (left −, right +); the forearm
 * bends forward about y (left +, right −); a thigh swings forward about x (−), the knee bends back about x (+).
 */
export type Bone='hips'|'spine'|'chest'|'upperChest'|'leftShoulder'|'rightShoulder'|'leftUpperArm'|'rightUpperArm'|'leftLowerArm'|'rightLowerArm'|'leftHand'|'rightHand'|'leftUpperLeg'|'rightUpperLeg'|'leftLowerLeg'|'rightLowerLeg'|'leftFoot'|'rightFoot';
export type Pose=Partial<Record<Bone,[number,number,number]>>;
export const BONES:Bone[]=['hips','spine','chest','upperChest','leftShoulder','rightShoulder','leftUpperArm','rightUpperArm','leftLowerArm','rightLowerArm','leftHand','rightHand','leftUpperLeg','rightUpperLeg','leftLowerLeg','rightLowerLeg','leftFoot','rightFoot'];

/** The standing pose (A pose, elbows a little bent), with the shoulders sloped by `slope` (shape.ts SHAPE.body). */
export function stand(slope:number,t=0,breathe=true):Pose{
  const b=breathe?1:0;
  return {
    leftShoulder:[0,0,-slope],rightShoulder:[0,0,slope],
    leftUpperArm:[0,0,-1.18+slope],rightUpperArm:[0,0,1.18-slope],
    leftLowerArm:[0,.18,0],rightLowerArm:[0,-.18,0],
    leftHand:[0,0,-.12],rightHand:[0,0,.12],
    chest:[Math.sin(t*1.6)*.018*b,0,0],spine:[0,0,Math.sin(t*.55)*.012*b],hips:[0,0,Math.sin(t*.55)*-.01*b],
  };
}

const S=Math.sin,C=Math.cos;
export type Motion={id:string,label:string,at:(t:number,slope:number)=>Pose};
export const MOTIONS:Motion[]=[
  {id:'stand',label:'站立',at:(t,sl)=>stand(sl,t)},
  // her right hand up beside her head, the forearm swinging from the elbow
  {id:'wave',label:'挥手',at:(t,sl)=>({...stand(sl,t),
    rightUpperArm:[0,-.25,-.15],rightLowerArm:[0,-.35,-1.35+.32*S(t*7)],rightHand:[0,0,-.1+.15*S(t*7-.6)],
    spine:[0,.06,.03],chest:[0,.05,.02]})},
  // both arms straight up, stretching, rising onto the toes a little
  {id:'stretch',label:'伸懒腰',at:(t,sl)=>{const k=.5-.5*C(t*1.6);return {...stand(sl,t,false),
    leftUpperArm:[0,0,1.25+.15*k],rightUpperArm:[0,0,-1.25-.15*k],leftLowerArm:[0,.1,0],rightLowerArm:[0,-.1,0],
    leftHand:[0,0,0],rightHand:[0,0,0],chest:[-.08*k,0,0],spine:[-.05*k,0,0]};}},
  // both hands raised high in front, waving side to side
  {id:'cheer',label:'举手',at:(t,sl)=>({...stand(sl,t,false),
    leftUpperArm:[-.55,0,.95],rightUpperArm:[-.55,0,-.95],leftLowerArm:[0,.25,.2*S(t*6)],rightLowerArm:[0,-.25,.2*S(t*6+1)],
    spine:[0,0,.05*S(t*3)],chest:[0,0,.04*S(t*3)],hips:[0,0,-.03*S(t*3)]})},
  // hands on the hips, elbows out
  {id:'hips',label:'叉腰',at:(t,sl)=>({...stand(sl,t),
    // (found by search in the browser: the hand's root at the side of the waist, the elbow out to the side; mirrored
    // for her right by negating y and z)
    leftUpperArm:[-.85,.388,-.509],rightUpperArm:[-.85,-.388,.509],leftLowerArm:[-.8,1.52,.121],rightLowerArm:[-.8,-1.52,-.121],
    leftHand:[0,0,.25],rightHand:[0,0,-.25],spine:[0,0,.03*Math.sin(t*.8)],hips:[0,0,-.04]})},
  // a walk in place: legs swinging, knees bending on the way forward, arms swinging against them
  {id:'walk',label:'走路',at:(t,sl)=>{const w=t*5.2,s=S(w);return {...stand(sl,t,false),
    leftUpperLeg:[-.42*s,0,0],rightUpperLeg:[.42*s,0,0],
    leftLowerLeg:[.55*Math.max(0,C(w-.3))**1.5+.06,0,0],rightLowerLeg:[.55*Math.max(0,-C(w-.3))**1.5+.06,0,0],
    leftFoot:[.2*s,0,0],rightFoot:[-.2*s,0,0],
    leftUpperArm:[.35*s,0,-1.25+sl],rightUpperArm:[-.35*s,0,1.25-sl],leftLowerArm:[0,.3,0],rightLowerArm:[0,-.3,0],
    hips:[0,.12*s,0],spine:[.04,-.08*s,0],chest:[0,-.06*s,0]};}},
  // turning from the waist, side to side
  {id:'twist',label:'扭身',at:(t,sl)=>{const s=S(t*1.8);return {...stand(sl,t,false),
    spine:[0,.35*s,0],chest:[0,.3*s,0],upperChest:[0,.15*s,0],hips:[0,-.08*s,0],
    leftUpperArm:[.25*s,0,-1.1+sl],rightUpperArm:[.25*s,0,1.1-sl]};}},
  // bowing forward from the hips
  {id:'bow',label:'鞠躬',at:(t,sl)=>{const k=.5-.5*C(t*1.5);return {...stand(sl,t,false),
    // (the hips turn forward; the thighs back by as much, so the legs stay upright and she does not tip over)
    hips:[.25*k,0,0],leftUpperLeg:[-.25*k,0,0],rightUpperLeg:[-.25*k,0,0],spine:[.35*k,0,0],chest:[.2*k,0,0],
    leftUpperArm:[-.25*k,0,-1.25+sl],rightUpperArm:[-.25*k,0,1.25-sl]};}},
  // one knee raised, then the other
  {id:'knee',label:'抬腿',at:(t,sl)=>{const k=Math.max(0,S(t*1.6)),j=Math.max(0,-S(t*1.6));return {...stand(sl,t,false),
    // (the thigh up to about 50°: there the skirt's spring chains lie over it; higher, it parts two chains and comes
    // through between them, as the chains are not tied to each other)
    leftUpperLeg:[-.85*k,0,0],leftLowerLeg:[1.25*k,0,0],rightUpperLeg:[-.85*j,0,0],rightLowerLeg:[1.25*j,0,0],
    leftUpperArm:[0,0,-.9],rightUpperArm:[0,0,.9],spine:[-.05*(k+j),0,0]};}},
];
