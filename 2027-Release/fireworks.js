// One draw per visible shell. Each vertex is a time sample along a ballistic arc.
function makeFireworks(renderer){
 const {gl,compile}=renderer;
 const shader=compile(`#version 300 es
 precision highp float;
 uniform vec4 shell;
 uniform vec2 size;
 uniform vec3 hue;
 uniform int kind;
 uniform float density,flight;
 out vec4 tint;
 float hash(float n){return fract(sin(n*84.72)*3242.784);}
 const float tau=6.2831853;
 void main(){
   float id=float(gl_VertexID/9),tail=float(gl_VertexID%9)/9.;
   float seed=hash(id+1.),v=hash(id+71.);
   float a=tau*seed;
   float t=shell.z-tail*.12;
   float r=pow(v,.38);
   vec2 d=vec2(cos(a),sin(a));
   vec2 p=shell.xy;
   float opacity=1.-tail;
   if(shell.z<0.){
     float f=clamp(1.+shell.z/flight-v*.27,0.,1.);
     p=mix(vec2(shell.x*.53,-size.y*.52),shell.xy,1.-(1.-f)*(1.-f));
     p+=d*v*4.;
     opacity*=1.-v;
   }else{
     if(kind==1)r=.94+.06*v;
     if(kind==2){a=mod(id,2.)*3.14159+v*9.+t*3.;d=vec2(cos(a),sin(a));r=v;}
     if(kind==3){d.y-=.53*t;r=.47+.61*v;}
     if(kind==4)r=.44+.5*pow(.5+.5*sin(a*5.),2.)+.07*v;
     if(kind==5&&v>.44){d.y*=.28;d.y+=d.x*.33;r=1.;}
     if(kind==6)d=vec2(pow(abs(sin(a)),3.)*sign(sin(a)),(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))/16.);
     if(kind==7)opacity*=.5+.5*sin(id+t*48.);
     if(kind==8)r=.9/cos(mod(a,1.0472)-.5236);
     if(kind==9){d=vec2(seed*2.-1.,-.3-v);r=1.;}
     if(kind==10){d=vec2(.55,-1.)+d*.23;}
     p+=shell.w*(d*r*(1.-exp(-max(0.,t)*2.8))-vec2(0.,.21*t*t));
     opacity*=step(0.,t)*(1.-smoothstep(.2,1.55+seed*.8,t));
   }
   gl_Position=vec4(p*2./size,0.,1.);
   gl_PointSize=(1.9+1.9*seed)*density;
   tint=vec4(mix(hue,vec3(1.,.84,.5),v*.32),opacity*.71);
 }`,fragment);
 const u={};
 for(const k of ['shell','size','kind','hue','density','flight'])u[k]=gl.getUniformLocation(shader,k);
 return function drawShell(x,y,t,r,kind,hue,flight=.52){
   if(t < -flight||t>2.36)return;
   gl.useProgram(shader);
   gl.uniform4f(u.shell,x,y,t,r);
   gl.uniform2f(u.size,innerWidth,innerHeight);
   gl.uniform3fv(u.hue,hue);gl.uniform1i(u.kind,kind);
   gl.uniform1f(u.density,gl.canvas.width/innerWidth);
   gl.uniform1f(u.flight,flight);
   gl.drawArrays(gl.POINTS,0,t<0?270:innerWidth<600?2403:4680);
 };
}
