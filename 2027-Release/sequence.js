// Each tuple defines the explosion time relative to the beat, center and shell type.
const patterns=[0,1,9,3,7,4,8,10,2,1,0];
const colors=[[1,.7,.25],[.8,.94,1],[1,.62,.1],[1,.23,.54],[.38,1,1],[1,.27,.12],[.4,.31,1],[.18,1,.57],[1,.25,.85],[.1,.64,1],[1,.78,.28]];
function score(age,unit){
  for(let n=10;n>=1;n--){
    const beat=age+n;
    if(beat<0||beat>1.3)continue;
    const hue=colors[n];
    const y=unit*12;
    drawShell(0,y,beat,unit*12,patterns[n],hue);
    for(const side of [-1,1]){
      const t=beat-.16;
      if(t>=0)drawShell(side*unit*16,y+Math.sin(n)*unit*4,t,unit*5.6,(n+3)%9,hue);
    }
  }
}

// Absolute times in seconds from midnight. Pattern IDs match the GPU shell shader.
const show=[];
function shell(at,x,y,radius,pattern,palette){
 show.push({at,x,y,radius,pattern,palette});
}
// Fan the opening volley out from the sheep's final contact point.
for(let i=0;i<11;i++){
 const a=i*Math.PI/10;
 shell(5.2+i*.085,24*Math.cos(a),16*Math.sin(a)+4,6+i%4,[0,2,4,5,6,7][i%6],i%10+1);
}
for(let i=0;i<14;i++){
 shell(1.55+i*.395,(i%2?1:-1)*(19+i%4*1.6),7+i%3*5,9+i%3,i%2?0:4,i%10+1);
}
for(let i=0;i<30;i++){
 const kind=[3,5,0,7,6,2][Math.floor(i/2)%6];
 shell(7+i*.49,(i%2?1:-1)*(12+i%5*2),4+i%4*4,9+i%4,kind,(i*3)%10+1);
}
for(let i=0;i<48;i++){
 shell(22+i*.153,Math.sin(i*2.399)*22,Math.cos(i*.83)*8+9,7+i%7,[3,7,2,5,4,0][i%6],i%10+1);
}
let lastAge=-100;
function midnight(age,unit){
 const crossed=t=>lastAge<t&&age>=t&&age-t<.25;
 if(crossed(0)){sound.burst(1.3);sound.cue(9);}
 if(age<32){
   for(const s of show){
     const t=age-s.at;
     if(t<-.71||t>2.36)continue;
     if(crossed(s.at-.7))sound.launch();
     if(crossed(s.at))sound.burst(s.radius*.063);
     drawShell(s.x*unit,s.y*unit,t,unit*s.radius,s.pattern,colors[s.palette],.7);
   }
 }else if(age>39){
   const beat=Math.floor((age-39)/1.64);
   for(let j=Math.max(0,beat-1);j<=beat;j++){
     const at=39+j*1.64;
     if(crossed(at))sound.burst(.35);
     drawShell(Math.sin(j*13.9)*11*unit,(11+Math.cos(j*2.3)*4)*unit,age-at,unit*2.65,j%2?0:1,colors[j%10+1]);
   }
 }
 lastAge=age;
}
