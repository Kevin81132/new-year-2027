const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 color;
layout(location=2) in float group;
uniform vec2 size,rotation;
uniform vec3 angles;
uniform vec4 field,other,shock;
uniform float time,scale,brightness,zoom,ratio,age,transfer;
uniform int mode,variant,lambPass;
uniform sampler2D atlas,gestures;
out vec4 tint;
const float tau=6.28318530718;
const vec3 gold=vec3(1,.57,.17),blue=vec3(.17,.65,1),pearl=vec3(1,.85,.58);
float hash(float n){
 uint x=uint(n);
 x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16;
 return float(x>>8)/16777216.;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 glyph(int row,vec3 r){
 vec3 p=texelFetch(atlas,ivec2(int(r.x*4095.),row*4+int(r.z*3.999)),0).xyz;
 return vec3(p.xy+(r.yz-.5)*.24,(r.z-.5)*(.9+p.z*1.4));
}
// Follow the lamb's path from a three-quarter view and settle at twelve.
float orbit(float moment){return .49*clamp(-moment*.1,0.,1.);}
const float lambSize=1.48;
vec3 dialScale(vec3 p,float lay){
 return (p+vec3(0.,10.,0.))*(1.+.146*lay)-vec3(0.,10.-1.4*lay,0.);
}
vec3 clockPoint(vec3 r,inout vec3 col){
 bool laid=mode==2||mode==3;
 vec3 p=position+(r-.5)*.12;
 if(group>0.5&&group<3.5){
   float a=group<1.5?angles.x:group<2.5?angles.y:angles.z;

   if(group>2.5&&r.x<.49&&!laid){
     p=vec3(0.,14.6+r.y*.32,3.);
     a-=r.z*.69;
     col*=1.-r.z;
   }
   if(laid&&group>2.5){
     col=vec3(1.,.23,.08);
     p.x*=1.35;
     p.z-=.73*smoothstep(7.,11.8,p.y);
     p.y=min(p.y,11.8);
   }
   p.xy=rot(-a)*p.xy;
 }else if(group>=4.){
   vec2 pivot=group<4.5?vec2(-5.7,-3.2):group<5.5?vec2(.6,-4.5):group<6.5?vec2(5.38,-1.7):vec2(.1,5.12);
   p.xy=pivot+rot(time*(group==5.?-.23:.18))*(p.xy-pivot);
 }
 if(r.z<.09){
   float a=r.x*tau+time*.29;
   float radius=21.+r.y*.26;
   p=vec3(radius*cos(a),radius*sin(a),0.);
   p.yz=rot(r.z<.045?.59:-.74)*p.yz;
   p.xy=rot(time*.23)*p.xy;
   col=mix(blue,gold,step(.045,r.z))*(.45+.4*cos(a*3.));
 }
 float lay=laid?1.:mode==1&&age<0.?smoothstep(-11.4,-10.,age):0.;
 p.xy=rot(-lay*orbit(age))*p.xy;
 p.xz=rot((rotation.x+.23+.14*sin(time*.45))*(1.-lay))*p.xz;
 p.yz=rot(mix(rotation.y+.19,-.97,lay))*p.yz;
 p.y-=lay*10.;
 if(laid&&r.z<.09)col*=.24;
 p=dialScale(p,lay);
 if(mode==3){
   float ease=smoothstep(.5,5.,age);
   p.y+=8.6;
   p.yz=rot(-.26*ease)*p.yz;
   p.y-=8.6+3.6*ease;
 }
 return p;
}
vec3 title(vec3 r,inout vec3 col){
 if(r.y<.72){
   bool sub=r.y>.56;
   vec3 p=glyph(sub?11:0,r);
   p.y+=sub?-8.1:2.4;
   p.z*=1.6;
   col=sub?vec3(.55,.88,1):mix(vec3(1,.42,.13),pearl,clamp(.45+p.y*.055+r.z*.26,0.,1.));
   return p;
 }
 float a=r.x*tau+time*.18;
 vec3 p=vec3(cos(a)*(27.+r.z),sin(a)*(13.+r.z),sin(a*2.)*5.);
 p.xy=rot(r.y>.86?.26:-.26)*p.xy;
 col=(r.y>.86?gold:blue)*(.4+.37*sin(4.*a+time));
 return p;
}
vec2 push(vec2 p,vec4 hand){
 vec2 d=p-hand.xy;
 float rad=length(d);
 float force=max(0.,1.-rad/9.);
 return p+rot(.28)*d*force*force*hand.z*hand.w;
}
const vec3 palette[11]=vec3[11](
 vec3(1),vec3(.83,.94,1),vec3(1,.54,.08),vec3(.98,.19,.56),
 vec3(.4,.99,1),vec3(1,.25,.13),vec3(.43,.34,1),vec3(.14,1,.59),
 vec3(.93,.22,1),vec3(.12,.58,1),vec3(1,.68,.17));
uniform sampler2D lamb;
float releaseTime(float id){
 int i=int(hash(id+814572.)*65535.);
 float x=texelFetch(lamb,ivec2(i%256,i/256),0).x;
 return .18-.29*x+.46*hash(id+13245.);
}
vec3 sheep(vec3 r,float id,float moment,inout vec3 col){
 int i=int(hash(id+814572.)*65535.);
 ivec2 uv=ivec2(i%256,i/256);
 vec4 fleece=texelFetch(lamb,uv,0);
 vec4 shade=texelFetch(lamb,uv+ivec2(0,256),0);
 vec3 body=fleece.xyz;
 float phase=moment*.93;
 float bob=sin(phase*tau*2.);
 if(fleece.w>.5&&fleece.w<4.5){
   // During stance the hoof sweeps back exactly as fast as the dial advances.
   float cycle=fract(phase+dot(vec4(.0,.5,.75,.25),vec4(equal(ivec4(int(fleece.w)),ivec4(1,2,3,4)))));
   float swing=clamp((cycle-.6)/.4,0.,1.);
   float reach=clamp((1.17-body.y)/.83,0.,1.);
   body.x+=(.3-cycle+smoothstep(0.,1.,swing))*reach*11.8*tau/(60.*lambSize*.93);
   body.y+=.23*reach*sin(3.14159*swing);
 }else{
   body.xy=vec2(0.,1.615)+rot(.024*bob)*(body.xy-vec2(0.,1.615));
   body.z+=.059*sin(phase*tau)*min(1.,abs(body.x));
   if(fleece.w>4.5)body.y+=.11*sin(phase*tau*2.);
 }
 body.z+=(fleece.x+.11)*.18;
 float a=moment*tau/60.+orbit(moment)+body.x*lambSize/11.8;
 vec3 p=vec3(sin(a),cos(a),0.)*(11.8-body.z*lambSize);
 p.z=body.y*lambSize;
 p.yz=rot(-.97)*p.yz;
 p.y-=10.;
 col=shade.rgb;
 return dialScale(p,1.);
}
vec3 lastSeconds(float id,vec3 r,vec3 dial,inout vec3 col){
 int n=clamp(int(ceil(-age)),1,10);
 float beat=age+float(n);
 if(r.y<.56){
   vec2 under=rot(age*tau/60.+orbit(age)+.25)*vec2(dial.x,(dial.y+8.6)*.565-dial.z*.825);
   float shadow=length((under-vec2(0.,12.8))/vec2(3.4,1.85));
   if(group!=3.&&age<=1.8)col*=.13+.87*smoothstep(.35,1.3,shadow);
   return dial;
 }
 if(r.y<.76)return vec3(5000.,5000.,0.);
 vec3 target=glyph(n,r)*.58;
 float a=tau*r.x;
 float spread=sin(3.14159*clamp(beat/.34,0.,1.));
 float settle=smoothstep(.02,.34,beat-r.z*.025);
 vec3 ray=vec3(cos(a),sin(a),r.z-.5)*(3.+6.*r.z);
 vec3 p=target*settle+ray*spread;
 p.y+=12.;
 float fade=1.-smoothstep(.85,1.,beat);
 p+=ray*(1.-fade)*.37;
 col=mix(palette[n],pearl,.4+.5*r.z)*fade;
 return p;
}
uniform sampler2D tree;
vec3 celebration(float id,vec3 r,vec3 dial,inout vec3 col){
 float settle=smoothstep(.5,5.,age);
 vec3 hub=vec3(0.,-8.6-3.6*settle,0.);
 // Leave every original dial particle in place under the roots.
 if(lambPass==0&&r.y<.56){
   vec3 base=lastSeconds(id,r,dial,col);
   float rear=smoothstep(-1.,8.,base.y-hub.y);
   col*=mix(1.39,(.98-.76*rear)*(1.-.83*smoothstep(-10.,-7.5,base.y)),settle);
   return base;
 }
 // Reuse the countdown numeral particles for the foreground lettering.
 if(lambPass==0&&r.y>=.76){
   bool words=r.y<.85;
   vec3 text=glyph(words?11:0,r)*(words?.71:.42);
   text.y+=words?1.8:-4.3;
   text.z+=10.;
   float delay=2.3+1.6*hash(id+18.);
   float f=smoothstep(delay,delay+1.9,age);
   vec3 curl=vec3((r.x-.5)*5.,2.+r.z*4.,r.z*4.);
   vec3 ink=words?vec3(.69,.94,1.)*1.85:mix(gold,pearl,.8+r.z*.2)*1.45;
   col=ink*smoothstep(.16,.98,f);
   return mix(hub,text,f)+curl*sin(f*3.14159);
 }
 bool wool=lambPass==0;
 float delay=wool?releaseTime(id):.76;
 vec3 origin=hub;
 col=vec3(0.);
 if(wool&&age<3.2){
   origin=sheep(r,id,0.,col);
   col*=.47*smoothstep(delay,delay+.32,age);
 }
 float travel=smoothstep(delay,delay+1.25,age);
 vec3 spark=vec3(cos(r.x*tau),sin(r.x*tau),r.z-.5);
 vec3 seed=hub+spark*(.26+.9*hash(id+141.));
 vec3 path=mix(origin,seed,travel)+sin(travel*3.14159)*vec3(1.7*spark.x,1.8+spark.y,1.);
 col=mix(col,gold*(wool?.042:0.),travel);
 if(age<1.24)return path;
 int i=int(hash(id+331.)*262144.);
 vec4 leaf=texelFetch(tree,ivec2(i%512,i/512),0);
 float born=mod(leaf.w,10.);
 float start=max(delay+1.12,1.24+.65*born);
 float growth=smoothstep(start,start+.86,age);
 vec3 p=leaf.xyz+(r-.5)*.11;
 float hue=hash(id+87.);
 vec3 pigment=mix(vec3(.58,.14,.026),pearl,hue)*1.23;
 if(leaf.w>10.){
   p.x+=sin(time*1.6+p.y*.53)*.25;
   pigment=mix(vec3(.94,.046,.16),vec3(1.,.71,.36),hue)*1.12;
   if(leaf.w>30.){
     p.x+=.21*sin(time*1.7+born*2.);
     pigment=mix(gold,pearl,hue)*(.5+.47*sin(time*2.7+born*12.));
   }else if(leaf.w>20.){
     float drop=fract(.113*max(0.,age-start-1.)+r.z)*smoothstep(7.,10.,age);
     p.y*=1.-drop;
     p.x+=sin(drop*9.+r.x*7.)*1.83;
     pigment*=sin(drop*3.14159);
   }
 }
 p.xz=rot(rotation.x+.19*sin(time*.27))*p.xz;
 if(leaf.w<1.1){
   p.yz=rot(.34)*p.yz;
   pigment*=1.33;
 }else{
   p.yz=rot(clamp(rotation.y,-.32,.32))*p.yz;
   p.xz*=vec2(1.18,1.27); p.y*=1.015;
 }
 vec3 tip=mix(path,hub+p,growth);
 float behind=1.-.92*smoothstep(-9.,-7.5,tip.y)*(1.-smoothstep(2.9,4.7,tip.y))*smoothstep(2.8,5.,age);
 behind+=.55*(1.-smoothstep(.2,1.6,abs(tip.y)))*settle;
 if(leaf.w<1.1)behind=.95;
 col=mix(col,pigment*behind,smoothstep(.03,.93,growth));
 return tip;
}

void main(){
 float id=float(gl_VertexID)+float(gl_InstanceID)*131072.;
 vec3 r=vec3(hash(id+9.),hash(id*1.7+43.),hash(id*3.13+172.));
 if(lambPass==2){id+=2097152.;r=vec3(hash(id+9.),hash(id+43.),hash(id+172.));}
 if(lambPass==1){
   vec3 shade;
   if(age>releaseTime(id)){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
   vec3 body=sheep(r,id,min(age,0.),shade);
   float lens=80./(80.-body.z);
   gl_Position=vec4(body.xy*scale*zoom*lens*2./size,-body.z/45.,1.);
   gl_PointSize=ratio*(1.16+r.x*1.07)*clamp(scale/12.,.81,1.8);
   tint=vec4(shade,-1.);
   return;
 }
 vec3 col=color;
 vec3 p=lambPass==2?vec3(0.):clockPoint(r,col);
 float sz=1.35+1.42*r.x;
 if(mode==0){
   p=title(r,col);
   p.xz=rot(rotation.x+.06*sin(time*.5))*p.xz;
   p.yz=rot(rotation.y)*p.yz;
 }
 if(mode==1&&variant!=1){
   vec3 q;
   vec3 before=col;
   if(variant==0)q=title(r,col);
   else{
     int i=int(r.x*16384.);
     ivec2 uv=ivec2(i%256,(variant-2)*128+i/256);
     q=texelFetch(gestures,uv,0).xyz+(r-.5)*.23;
     col=texelFetch(gestures,uv+ivec2(0,64),0).xyz;
   }
   q.xz=rot(.19*sin(time)+rotation.x)*q.xz;
   q*=.72;
   col=mix(before,col,transfer);
   p=mix(p,q,transfer)+sin(transfer*3.14159)*(r-.5)*40.;
 }
 if(mode==2){
    p=lastSeconds(id,r,p,col);
    if(r.y<.56)col*=1.39;

 }
 if(mode==3)p=celebration(id,r,p,col);
 float lens=80./max(32.,80.-p.z);
 vec2 screen=p.xy*scale*zoom*lens;
 if(r.y>.958&&lambPass==0){
   screen=(r.xz-.5)*size;
   screen.y+=sin(time*.35+r.x*23.)*3.;
   col=mix(blue,pearl,r.y*22.-21.)*.46;
   sz=1.+r.z*2.;
   if(mode!=0&&r.y>.977){
     // Aurora curtains made of fine motes. Slow waves travel in opposite directions.
     float x=r.x;
     float layer=step(.989,r.y);
     float wave=sin(x*6.4+time*.13+layer*2.)*.13+sin(x*13.-time*.24)*.043;
     float h=pow(r.z,2.)*.25;
     screen.y=size.y*(.14+wave+h-.23*layer);
     float fade=smoothstep(.11,.45,abs(x-.5));
     col=mix(vec3(.09,.86,.92),vec3(.75,.26,1.),x)*(.09+.4*fade)*(1.-r.z);
     sz=2.+r.z*9.;
     if(r.y>.997){
       float period=fract(time*.108+.32);
       float tail=r.z*.18;
       screen=size*vec2(-.61+period*1.7-tail,.48-period*.41+tail*.24);
       col=vec3(.64,.83,1.)*pow(1.-r.z,6.)*smoothstep(.0,.25,period)*(1.-smoothstep(.58,.8,period));
       sz=1.6+1.3*r.x;
     }
   }
 }else{
   vec2 local=screen/scale;
   local=push(push(local,field),other);
   vec2 d=local-shock.xy;
   float edge=(length(d)-shock.z*32.)*.42;
   local+=normalize(d+.001)*exp(-edge*edge)*shock.w*5.;
   screen=local*scale;
 }
 gl_Position=vec4(screen*2./size,0.,1.);
 gl_PointSize=sz*ratio;
 float light=brightness*(.8+.26*sin(time*(1.+r.x*3.)+r.y*82.));
 if(mode==3&&lambPass==2&&r.z>.97)gl_PointSize*=1.8;
 tint=vec4(col,light);
}`;
const fragment=`#version 300 es
precision highp float;
in vec4 tint;
out vec4 pixel;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 if(tint.a<0.){
   if(dot(d,d)>.91)discard;
   pixel=vec4(tint.rgb*(1.-.19*dot(d,d)),1.);
   return;
 }
 float a=min(.94,exp(-4.6*dot(d,d))*tint.a);
 pixel=vec4(tint.rgb*a,max(tint.r,max(tint.g,tint.b))*a);
}`;

function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:true,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL2 is required. Enable hardware acceleration.');
 function compile(vs,fs){
   const p=gl.createProgram();
   for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
     const sh=gl.createShader(type);
     gl.shaderSource(sh,src);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     gl.attachShader(p,sh);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   return p;
 }
 const program=compile(vertex,fragment);
 const skyLayer=createSky(gl,compile);
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const uniforms=Object.fromEntries('size rotation angles field other shock time scale brightness zoom ratio age transfer mode variant lambPass'.split(' ').map(k=>[k,loc(k)]));
 const capacity=131072;
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,clockBuffer(capacity),gl.STATIC_DRAW);
 for(const [i,n,start] of [[0,3,0],[1,3,12],[2,1,24]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,start);
 }
 function texture(unit,name,w,h,data){
   gl.activeTexture(gl.TEXTURE0+unit);
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,data);
   for(const opt of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,opt,gl.NEAREST);
   gl.uniform1i(loc(name),unit);
 }
 texture(0,'atlas',4096,48,typeAtlas());
 texture(3,'lamb',256,512,sheepAtlas());
 texture(1,'tree',512,512,treeAtlas());
 texture(2,'gestures',256,512,gestureAtlas());
 gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 let ratio;
 function resize(){
   ratio=Math.min(devicePixelRatio,1.65);
   canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
   gl.viewport(0,0,canvas.width,canvas.height);
 }
 resize();addEventListener('resize',resize);
 function draw(o){
   gl.useProgram(program);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   skyLayer(o,ratio);
   gl.useProgram(program);
   gl.uniform2f(uniforms.size,innerWidth,innerHeight);
   gl.uniform1f(uniforms.ratio,ratio);
   gl.uniform1f(uniforms.brightness,Math.min(1.18,.48*(150000/o.count)**.85)*Math.min(1.4,Math.max(.7,o.scale/10)));
   for(const k of ['age','time','zoom','scale','transfer'])gl.uniform1f(uniforms[k],o[k]||0);
   for(const k of ['mode','variant'])gl.uniform1i(uniforms[k],o[k]||0);
   gl.uniform2fv(uniforms.rotation,o.rotation);
   gl.uniform3fv(uniforms.angles,o.angles||[0,0,0]);
   for(const k of ['field','other','shock'])gl.uniform4fv(uniforms[k],o[k]||[0,0,0,0]);
   gl.drawArraysInstanced(gl.POINTS,0,Math.min(capacity,o.count),Math.max(1,o.count/capacity));
   // Additional GPU instances for the canopy, independent of dial density.
   if(o.mode===3&&o.age>1.24){
     gl.uniform1i(uniforms.lambPass,2);
     const extra=Math.max(65536,o.count/2);
     gl.drawArraysInstanced(gl.POINTS,0,Math.min(capacity,extra),Math.max(1,extra/capacity));
     gl.uniform1i(uniforms.lambPass,0);
   }
   // Resolve nearer curls, face and legs before the additive fireworks pass.
   if(o.mode===2||(o.mode===3&&o.age<1.77)){
     gl.enable(gl.DEPTH_TEST);
     gl.disable(gl.BLEND);
     gl.uniform1i(uniforms.lambPass,1);
     gl.drawArrays(gl.POINTS,0,Math.min(65536,Math.max(24000,o.count/4)));
     gl.uniform1i(uniforms.lambPass,0);
     gl.enable(gl.BLEND);
     gl.disable(gl.DEPTH_TEST);
   }
 }
 return {draw,gl,compile};
}
