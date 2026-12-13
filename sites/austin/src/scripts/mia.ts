import {Group,Vector3,BufferAttribute,CatmullRomCurve3,Quaternion} from "three/webgpu";
import {routeTo,canStand} from "./room-navigation";

type XYZ=[number,number,number];
type Spot={at:XYZ, approach:XYZ, via?:XYZ[], yaw:number};
const tree:Spot={at:[-2.37,1.639,3.29],approach:[-1.57,0,3.14],via:[[-2.15,.58,3.45],[-2.25,1,3.13]],yaw:1.22};
const sofa:Spot={at:[1.96,.536,.76],approach:[1.16,0,.42],yaw:-1.42};
const bed:Spot={at:[7.86,.61,.04],approach:[7.88,0,1.13],yaw:-.63};
const shelf:Spot={at:[-2.31,1.55,2.27],approach:[-1.6,0,2.27],via:[[-2.18,.87,2.27]],yaw:1.65};
const floor=(x:number,z:number,yaw=0):Spot=>({at:[x,0,z],approach:[x,0,z],yaw});
const spots:Record<string,Spot>={tree,sofa,bed,shelf,rug:floor(-.63,1.7),post:floor(-1.77,3.26,-1.57),kitchen:floor(4.28,-1.03),hall:floor(4.1,3.33),toy:floor(-1.49,2.55)};
type Act="loaf"|"side"|"cover"|"drape"|"sphinx"|"groom"|"scratch"|"greet"|"knock"|"explore"|"zoom"|"snack";
type Offer=[Act,string,number[]];
const offers:Offer[]=[
 ["loaf","tree",[1,0,.04,0,0]],["side","bed",[.95,0,.1,0,0]],
 ["cover","sofa",[.98,0,0,.1,0]],["drape","tree",[.92,0,.08,0,0]],
 ["sphinx","sofa",[.84,0,.1,.15,0]],["groom","rug",[.24,0,.26,0,.1]],
 ["snack","kitchen",[0,1,0,0,0]],["scratch","post",[0,0,.2,0,.63]],
 ["explore","hall",[0,0,.85,.06,0]],["greet","rug",[0,0,.08,.95,0]],
 ["knock","tree",[0,0,.26,0,.8]],["zoom","toy",[0,0,.25,0,.85]],
 ["sphinx","shelf",[.79,0,.24,0,0]]
];
const resting=(a:Act)=>["loaf","side","cover","drape","sphinx"].includes(a);
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x));
const key=(values:number[],f:number)=>{
 const t=(f%1)*(values.length-1),i=Math.floor(t);
 return values[i]+(values[i+1]-values[i])*smooth(t-i);
};
// Rest debt feeds back into the response curves. Transits count as activity.
export function choose(needs:number[],debt:number,twilight:number,near:boolean,mouse:boolean,random=Math.random){
 const ranked=offers.map(([act,place,w])=>{
   const reward=w.reduce((v,n,i)=>v+n*needs[i]**2,0);
   const bonus=resting(act)?Math.exp(debt*.022):(.72+twilight*1.65);
   const rare=act==="zoom"?(random()<.033*twilight?2:0):act==="greet"&&!near||act==="knock"&&!mouse?0:1;
   return {act,place,w,score:(.015+reward)*bonus*rare};
 }).sort((a,b)=>b.score-a.score).slice(0,4);
 let pick=random()*ranked.reduce((a,b)=>a+b.score,0);
 return ranked.find(o=>(pick-=o.score)<=0)??ranked[0];
}
type Step={a:Vector3,b:Vector3,duration:number,jump:boolean};
export function resident(root:Group,lounge:Group,host:HTMLElement){
 const model=root.children[0];
 if(!model)throw Error("Mia asset unavailable");
 function joint(name:string,x:number,y:number,z:number,parent=model){
   const ob=model.getObjectByName(name);
   if(!ob)throw Error("Missing part "+name);
   const j=new Group();
   model.add(j);j.position.set(x,y,z);j.attach(ob);
   if(parent!==model)parent.attach(j);
   return j;
 }
 const head=joint("Head",.039,.098,.122),body=joint("Torso",0,0,0);
 const ruff=joint("Ruff",.026,.101,.086);
 model.traverse((o:any)=>{
   if(!o.isMesh)return;
   if(/blue_|chin/.test(o.material.name)){
      if(o.material.sheenColor){o.material.sheen=.45;o.material.sheenColor.set(0x758090)}
      o.material.emissive.set(0x30323c);o.material.emissiveIntensity=.47;
   }
 });
 const legs:any[]=[],ears:any[]=[],eyes:any[]=[];
 for(const s of [-1,1]){
    const id=s<0?"L":"R";
    ears.push(joint("Ear"+id,.05*s+.039,.141,.122,head));
    eyes.push(joint("Eye"+id,.029*s+.039,.103,.179,head));
    for(const rear of [false,true]){
      const k=(rear?"Hind":"Fore")+id,z=rear?-.111:.078,x=.07*s;
      legs.push({rear,s,x,z,upper:joint(k+"Upper",x,.076,z),lower:joint(k+"Lower",x,.042,z+.016),paw:joint(k+"Paw",x,.021,z+.054)});
    }
 }
 const mouse=lounge?.getObjectByName("Mouse");
 const mouseBase=mouse?.position.clone();
 // Bind the existing curved tail vertices to seven stations in model space.
 const bindTail=[[-.014,.076,-.175],[-.095,.049,-.199],[-.146,.038,-.136],[-.149,.035,-.039],[-.132,.031,.068],[-.09,.032,.137],[-.038,.031,.159]].map(p=>new Vector3(...p));
 const chain=bindTail.map(p=>p.clone()),speed=bindTail.map(()=>new Vector3());
 const tail=model.getObjectByName("Tail"),tip=joint("Tip",...([-.038,.031,.159] as XYZ));
 tail.updateWorldMatrix(true,false);
 const geo=tail.geometry,attr=geo.attributes.position;
 const original=Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i).applyMatrix4(tail.matrixWorld));
 // Parallel transport each exported ring from the curled spine into the raised tail.
 const restCurve=new CatmullRomCurve3(bindTail),curve=new CatmullRomCurve3(chain);
 const axis=Array.from({length:121},(_,i)=>restCurve.getPoint(i/120));
 const directions=axis.map((_,i)=>restCurve.getTangent(i/120));
 const rings=original.map(p=>{
    let closest=0;
    for(let i=1;i<axis.length;i++)if(p.distanceToSquared(axis[i])<p.distanceToSquared(axis[closest]))closest=i;
    return closest;
 });
 const basis=axis.map(()=>new Quaternion()),centres=axis.map(()=>new Vector3());
 const q=new Vector3(),tangent=new Vector3();
 const coords=new BufferAttribute(new Float32Array(attr.count*3),3);
 geo.setAttribute("position",coords);tail.position.setScalar(0);tail.scale.setScalar(1);tail.quaternion.identity();tail.frustumCulled=false;
 let time=0,age=0,walk=0,place="tree",act:Act="loaf",restDebt=0,until=75,phase=0,nextTick=0,standing=0,fall=-1,blink=-10,attention=0;
 let needs=[.6,.18,.4,.19,.22],steps:Step[]=[],destination=tree,previous=tree;
 root.position.set(...tree.at);root.rotation.y=tree.yaw;
 const vec=(p:XYZ)=>new Vector3(...p);
 const plan=(next:Act,id:string,visitor:Vector3)=>{
   let goal=spots[id];
   if(next==="greet"){
     const d=previous.approach;
     const v=vec(d).sub(visitor);v.y=0;v.normalize().multiplyScalar(.64).add(visitor);
     if(canStand(v))goal=floor(v.x,v.z,Math.atan2(visitor.x-v.x,visitor.z-v.z));
   }
   const a=vec(previous.approach),b=vec(goal.approach);
   const path=routeTo(a,b);
   if(!path.length&&goal!==previous)return false;
   let pos=root.position.clone();steps=[];
   function leg(to:Vector3,jump=false){
     const len=pos.distanceTo(to);
     if(len>.002)steps.push({a:pos,b:to,jump,duration:jump?.3+len*.28:len/(next==="zoom"?1.9:.51)});
     pos=to;
   }
   if(previous!==goal){
     for(const p of [...(previous.via??[])].reverse())leg(vec(p),true);
     leg(a,true);for(const q of path)leg(new Vector3(q.x,0,q.z));
     for(const p of goal.via??[])leg(vec(p),true);
     leg(vec(goal.at),true);
   }
   destination=goal;place=id;act=next;age=0;phase=steps.length?-1.45:0;
   until=resting(next)?110+Math.random()*225:next==="groom"?35:next==="zoom"?3:12+Math.random()*18;
   return true;
 };
 if(import.meta.env.DEV)host.addEventListener("mia-cue",((e:CustomEvent)=>{
   if(e.detail==="blink"){blink=time+.95;attention=time+4;act="sphinx";age=3;until=40}
   else if(!steps.length)plan("loaf",e.detail,new Vector3());
 }) as EventListener);
 let lastEye=0;
 function update(dt:number,camera:Vector3,twilight:number,thermal:boolean){
   time+=dt;
   const travel=steps.length>0,rest=!travel&&resting(act);
   const near=camera.distanceTo(root.position)<2.55;
   restDebt=Math.max(-110,Math.min(155,restDebt+dt*(rest?-.3:.7)));
   if(time>=nextTick){
     const tick=thermal?2:.5;nextTick=time+tick;
     needs=needs.map((n,i)=>clamp(n+tick/([225,1300,330,700,530][i])-(i===0&&rest?tick/135:0)));
     if(!travel&&age>=until){
        const win=choose(needs,restDebt,twilight,near,fall<0);
        if(plan(win.act,win.place,camera))needs=needs.map((n,i)=>clamp(n-win.w[i]));
        else until+=2;
     }
     if(near&&!travel&&age>4&&time-lastEye>12&&Math.random()<.08){
        lastEye=time;attention=time+3;blink=time+1.15;
     }
   }
   const step=steps[0],motion=step&&phase>=0,hop=motion&&step.jump;
   if(step){
     const next=phase+dt,t=clamp(next/step.duration),p=step.a.clone().lerp(step.b,step.jump?smooth(t):t);
     if(step.jump)p.y+=4*t*(1-t)*.195;
     if(p.y>.52||Math.hypot(camera.x-p.x,camera.z-p.z)>.395){
        phase=next;root.position.copy(p);
        if(motion&&!step.jump)walk+=dt*(act==="zoom"?2.14:1.18);
        if(t>=1){steps.shift();phase=0;if(!steps.length)previous=destination}
     }
   }else age+=dt;
   const yaw=step?Math.atan2(step.b.x-step.a.x,step.b.z-step.a.z):destination.yaw;
   root.rotation.y+=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))*(1-Math.exp(-dt*5));
   const target=travel?smooth((phase+1.45)*1.35):rest?time<3?0:1-smooth((age-.65)/1.5):1;
   standing+=(target-standing)*(1-Math.exp(-dt*6));
   const up=standing,settle=1-up,breath=Math.sin(time*1.86)+.14*Math.sin(time*3.72);
   const sway=motion&&!hop?Math.sin(2*Math.PI*walk):0;
   const side=act==="side"?settle:0,drape=act==="drape"?settle:0;
   const lift=.118*up+.006*Math.abs(sway);
   body.position.set(.009*sway,lift+.005*sway,0);
   body.scale.set(1+.016*breath-.075*up,1+.031*breath,1+.15*up+.2*side);
   body.rotation.z=.05*sway+.47*side;
   const look=time<attention||act==="greet",awake=travel||!rest||act==="sphinx"||look||age<1.4&&time>3;
   const bow=act==="groom"&&!travel?.5+.39*Math.sin(time*5):act==="snack"&&!travel?.6:0;
   head.position.set(.039*settle+.008*sway,.096+lift*1.42+.004*breath-.068*drape-.1*bow,.122+.076*up+.144*drape+.08*side);
   ruff.position.copy(head.position).lerp(new Vector3(.026*settle,.107+lift,.08),.48);
   ruff.scale.set(.92,1+.11*up,1+.27*up+.56*drape);
   ruff.rotation.x=-.38*up;
   const toVisitor=Math.atan2(camera.x-root.position.x,camera.z-root.position.z)-root.rotation.y;
   head.rotation.y+=(Math.max(-.72,Math.min(.72,look?Math.atan2(Math.sin(toVisitor),Math.cos(toVisitor)):-.32*settle+.05*Math.sin(time*.65)))-head.rotation.y)*dt*4;
   head.rotation.x+=((awake?-.12:.19)+bow+.63*drape-(look?.14:0)-head.rotation.x)*dt*5;
   head.rotation.z=.14*settle+.49*side;
   const lid=smooth(Math.abs(time-blink-.62)/.56);
   for(let i=0;i<2;i++){
     const pulse=(time+1.37*i+3.6)%7.4;
     ears[i].rotation.y=(i?1:-1)*(.05*Math.sin(time*1.4)+.78*Math.sin(14*pulse)*Math.exp(-pulse*4));
     ears[i].rotation.z=(i?1:-1)*.36*Math.sin(11*pulse)*Math.exp(-pulse*3);
     const eye=eyes[i];eye.scale.y+=((awake?lid:0)-eye.scale.y)*Math.min(1,dt*9);eye.visible=eye.scale.y>.045;
   }
   // Stepping keys from video 2, 1.5–3.5 s. Long support, short paw recovery.
   for(const {rear,s,x,z,upper,lower,paw} of legs){
     const f=walk+(s>0?.5:0)+(rear?.18:0),stride=motion&&!hop?1:0;
     const reach=key([.088,.053,.007,-.035,-.082,-.054,.04,.088],f)*stride;
     const raise=key([0,0,0,0,.005,.047,.041,0],f)*stride;
     const pawAction=!travel&&!rear?(act==="cover"&&s<0?.104*settle:act==="scratch"?.08+.072*Math.sin(12*time+s*1.57):act==="knock"&&s>0?.052*Math.sin(Math.min(1,age/2)*Math.PI):age<2.8&&time>3?.013*(1+Math.sin(age*11+s*1.57)):0):0;
     const ankle=new Vector3(x*(.62+.38*up)+.022*side,.021+raise+pawAction+(hop?.05:0),z+.032*settle+reach+(rear?-.04: .07)*up+.13*drape*(rear?0:1)+.045*side);
     if(!travel&&act==="cover"&&!rear&&s<0)ankle.set(.035,.102,.194);
     const hip=new Vector3(x*(.73+.27*up)+.009*sway,.112+lift,z*1.18);
     const axis=ankle.clone().sub(hip),length=axis.length(),bend=Math.sqrt(Math.max(0,.111**2-length**2/4));
     const knee=hip.clone().lerp(ankle,.5).addScaledVector(new Vector3(0,-axis.z,axis.y).normalize(),(rear?1:-1)*bend*up);
     for(const [j,a,b,h] of [[upper,hip,knee,rear?.132:.132],[lower,knee,ankle,.096]]){
       j.position.lerpVectors(a,b,.5);j.scale.y=Math.max(.82,a.distanceTo(b)/h+.33);
       j.quaternion.setFromUnitVectors(new Vector3(0,1,0),a.clone().sub(b).normalize());
     }
     paw.position.copy(ankle);paw.rotation.x=hop?.68:0;
   }
   if(!travel&&act==="knock"&&age>1&&fall<0)fall=time;
   if(mouse&&fall>=0){
      const t=time-fall;mouse.position.copy(mouseBase);
      mouse.position.x+=Math.min(.46,t*.88);mouse.position.y-=Math.min(1.639,4.9*Math.max(0,t-.13)**2);
   }
   // Damped tail chain. Each station follows the previous one with a lag.
   const dt2=Math.min(dt,.04);
   for(let i=0;i<chain.length;i++){
      const goal=bindTail[i].clone().lerp(new Vector3(.032*Math.sin(time*2-i*.43),.23+.063*i-.07*Math.max(0,i-5),-.18-.022*i+.066*Math.max(0,i-4)),up);
      goal.x+=.008*Math.sin(time*1.28-i*.35)*i/6;
      if(i)goal.lerp(chain[i-1],.08*up);
      speed[i].addScaledVector(goal.sub(chain[i]),dt2*160).multiplyScalar(Math.exp(-dt2*14));
      chain[i].addScaledVector(speed[i],dt2);
   }
   for(let i=0;i<axis.length;i++){
     curve.getPoint(i/120,centres[i]);
     curve.getTangent(i/120,tangent);
     basis[i].setFromUnitVectors(directions[i],tangent);
   }
   original.forEach((v,i)=>{
     const j=rings[i];
     q.copy(v).sub(axis[j]).applyQuaternion(basis[j]).add(centres[j]);
     coords.setXYZ(i,q.x,q.y,q.z);
   });
   coords.needsUpdate=true;tip.position.copy(chain[6]);
   if(import.meta.env.DEV)host.dataset.cat=root.position.toArray().join(",");
   if(import.meta.env.DEV)host.dataset.mia=(step?(hop?"jump":motion?"walk":"wake"):act)+"@"+place;
 }
 return {update,airborne:()=>!!steps[0]?.jump,snapshot:()=>({time,act,age,until,place,needs,restDebt,fall,walk,phase,standing,position:root.position.toArray(),yaw:root.rotation.y,steps:steps.map(s=>({...s,a:s.a.toArray(),b:s.b.toArray()})),destination}),
 restore:(s:any)=>{
    if(!s||!spots[s.place])return;
    ({time,act,age,until,place,needs,restDebt,fall,walk,phase,standing,destination}=s);
    previous=destination;root.position.fromArray(s.position);root.rotation.y=s.yaw;
    steps=s.steps.map((r:any)=>({...r,a:vec(r.a),b:vec(r.b)}));
 }};
}
