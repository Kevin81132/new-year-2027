const el=id=>document.getElementById(id);
const canvas=el('sky');
const renderer=createRenderer(canvas);
const drawShell=makeFireworks(renderer);
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.5,420);
const sound=createClockSound();
const audio={playTransferChime:()=>sound.cue(8)};
// Use the local calendar, including changes to the device zone while the page is open.
function localMidnight(){return new Date(2027,0,1,0,0,0,0).getTime();}
let target=localMidnight();
const opened=Date.now();
let showStart=opened>target+42000?opened:target;
let replayAt=null;
const rotation=[0,0],cursor=[0,0,0,1.8];
const pointers=new Map();
let zoom=1,span=0,down,moved=false,hover=0;
function scale(){return Math.min(innerWidth/44,innerHeight/(innerWidth<680?80:63));}
function world(e){return [(e.clientX-innerWidth/2)/scale(),(innerHeight/2-e.clientY)/scale()];}
function distance(){
 const [a,b]=pointers.values();
 return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
}
function setZoom(next){zoom=Math.max(.56,Math.min(2,next));}
canvas.onpointerdown=e=>{
 pointers.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);
 if(pointers.size===2){span=distance();moved=true;}
 else{down=e;moved=false;}
};
canvas.onpointermove=e=>{
 const [x,y]=world(e);
 cursor[0]=x;cursor[1]=y;hover=performance.now();
 const old=pointers.get(e.pointerId);
 if(!old)return;
 pointers.set(e.pointerId,e);
 if(pointers.size===2){
   const next=distance();if(span)setZoom(zoom*next/span);span=next;
 }else{
   if(Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>5)moved=true;
   rotation[0]+=(e.clientX-old.clientX)*.006;
   rotation[1]+=(e.clientY-old.clientY)*.006;
 }
};
canvas.onpointerup=e=>{
 if(!moved&&pointers.has(e.pointerId))launch(...world(e));
 pointers.delete(e.pointerId);
};
canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.001));};
canvas.ondblclick=()=>{rotation.fill(0);zoom=1;};
const effects=[];
function detonateFirework(x,y,z,amount=1,type='peony'){
 effects.push({x,y,amount,type,at:state.time});sound.burst(amount);
}
function launch(x,y){
 effects.push({x,y,amount:1,type:'peony',rocket:true,at:state.time+.52});sound.launch();
}
function emitSparkler(x,y){effects.push({x,y,type:'spark',at:state.time,amount:.15});}
function triggerFinaleBarrage(){for(let i=-3;i<=3;i++)launch(i*6,7+Math.random()*9);}
function triggerTransfer(index){
 state.targetScene=index===0 ? (state.targetScene===1 ? 2 : 5) : (index>5 ? 1 : index);
 state.autoTimer=state.time;
 audio.playTransferChime();
}
state.targetScene=1;
function field(hand){
 return [hand.pos.x,hand.pos.y,hand.active?1:0,hand.gesture==='FIST'?-4:hand.gesture==='PINCH'?-2.6:2];
}
el('sound').onclick=async()=>{
 state.soundEnabled=await sound.toggle();
 el('sound').textContent=state.soundEnabled?'Sound on':'Sound off';
 if(state.soundEnabled)sound.cue(7);
};
try{
 if(sessionStorage.getItem('continueSound')){
   sessionStorage.removeItem('continueSound');
   el('sound').click();
 }
}catch{}
function hide(active){el('hud').hidden=active;el('restore').hidden=!active;}
el('hide').onclick=()=>hide(true);
el('restore').onclick=()=>hide(false);
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='h')hide(!el('hud').hidden);});
el('full').hidden=!document.fullscreenEnabled;
el('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
 catch(e){showToast(e.message);}
};
document.onfullscreenchange=()=>el('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
let lock;
async function awake(){
 if(!navigator.wakeLock||document.hidden||lock&&!lock.released)return;
 try{lock=await navigator.wakeLock.request('screen');}catch{}
}
awake();document.addEventListener('visibilitychange',awake);
addEventListener('pagehide',()=>{lock?.release();if(state.handTrackingActive)stopHandTracking();});
el('replay').onclick=()=>{
 if(Date.now()<localMidnight())return;
 sound.stop();
 effects.length=0;
 replayAt=Date.now()+10000;
 lastAge=-100;
};
let lastBeat=0,lastClock=-1;
function tick(ms){
 estimate(ms);
 const wall=Date.now();
 const midnightHere=localMidnight();
 if(target!==midnightHere){
   target=midnightHere;
   showStart=target;
   replayAt=null;
   lastAge=-100;
 }
 const age=(wall-(replayAt??showStart))/1000;
 const date=replayAt?new Date(target+age*1000):new Date(wall);
 const sec=date.getSeconds()+date.getMilliseconds()/1000;
 const min=date.getMinutes()+sec/60;
 const hour=date.getHours()%12+min/60;
 const left=Math.max(0,Math.ceil(-age));
 const values=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
 if(lastClock!==left)el('timer').textContent=values.map((v,i)=>String(v).padStart(2,'0')+(i===0?'d ':i===3?'':':')).join('');
 lastClock=left;
 state.time=ms/1000;
 camera.position.z=innerHeight/(2*scale()*Math.tan(camera.fov*Math.PI/360));
 const spring=Math.max(0,ms-hover-60)*.006;
 cursor[2]=Math.exp(-spring)*Math.cos(spring*1.3);
 const shockAge=state.time-state.shockwaveTime;
 if(state.targetScene!==1&&state.time-state.autoTimer>5)state.targetScene=1;
 const options={age,time:state.time,mode:1,variant:state.targetScene,transfer:Math.max(0,Math.min(1,(state.time-state.autoTimer)/.8,(5-state.time+state.autoTimer)/.8)),
   angles:[hour*Math.PI/6,min*Math.PI/30,sec*Math.PI/30],rotation,scale:scale(),zoom,count,
   field:state.hands[0].active?field(state.hands[0]):cursor,other:field(state.hands[1]),
   shock:[state.shockwaveOrigin.x,state.shockwaveOrigin.y,shockAge,Math.max(0,1-shockAge)]};
 const final=age>=-10&&age<0;
 sound.setPhase(final?'countdown':(age>=0&&age<42?'midnight':'idle'));
 const sceneScale=Math.min(innerWidth/48,innerHeight/55);
 const lay=Math.min(1,Math.max(0,(age+11.4)/1.4));
 if(age>=-11.4&&age<0){
   const f=lay*lay*(3-2*lay);
   options.scale=scale()+(sceneScale-scale())*f;
   options.zoom=zoom+(1-zoom)*f;
   options.variant=1;
   options.field=options.other=[0,0,0,0];
 }
 if(final){
   options.mode=2;options.scale=sceneScale;options.zoom=1;
   if(lastBeat!==left){sound.cue(left);sound.burst(.49);}
 }
 lastBeat=final?left:0;
 el('readout').hidden=age>=-11.4;
 el('replay').hidden=age<39;
 if(age>=0){
   options.mode=3;
   options.scale=Math.min(innerWidth/49,innerHeight/55);
   options.zoom=age>=32?zoom:1;
   if(age>40&&state.targetScene!==1){
     options.mode=1;
     options.scale=scale();
   }
   if(age<7.){
     options.scale=sceneScale+(options.scale-sceneScale)*(.5-.5*Math.cos(Math.PI*age/7.));
     options.shock=[0,-8.6,age,.14*Math.max(0,1-age)];
     options.field=options.other=[0,0,0,0];
   }
 }

 renderer.draw(options);
 for(let i=effects.length-1;i>=0;i--){
   const e=effects[i],t=state.time-e.at;
   if(t>2.4){effects.splice(i,1);continue;}
   if(t>=0&&e.rocket&&!e.played){sound.burst();e.played=true;}
   if(e.type==='spark'&&t>.36)continue;
   drawShell(e.x*scale(),e.y*scale(),t,e.amount*scale()*11,e.type==='spark'?2:i%8,[1,.51,.22]);
 }
 if(final)score(age,sceneScale);
 if(age>=0)midnight(age,options.scale*options.zoom);
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
