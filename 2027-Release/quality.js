// Each tier changes only the draw range or instance count. Geometry stays resident.
const qualityLevels=[32768,65536,131072,262144,524288,1048576];
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
let level=mobile?1:3;
let count=qualityLevels[level];
let measureStart=performance.now(),frames=0,fastWindows=0,cooldown=0;
function selectLevel(n){
 level=n;
 count=qualityLevels[n];
 frames=fastWindows=0;
 measureStart=performance.now();
}
const quality=document.getElementById('quality');
quality.onchange=()=>selectLevel(({Auto:mobile?1:3,Low:0,Medium:2,High:4,Ultra:5})[quality.value]);
function estimate(now){
 frames++;
 const span=now-measureStart;
 if(span<1250)return;
 const fps=1000*frames/span;
 frames=0;measureStart=now;
 if(quality.value!=='Auto'||document.hidden)return;
 fastWindows=fps>=57?fastWindows+1:0;
 if(fps<50&&level>0){
   selectLevel(Math.max(0,level-(fps<31?2:1)));
   cooldown=now+12000;
 }else if(fastWindows>=2&&level<(mobile?3:5)&&now>cooldown)selectLevel(level+1);
}
document.addEventListener('visibilitychange',()=>{
 measureStart=performance.now();frames=fastWindows=0;
});
