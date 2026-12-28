// Screen-space particle sky. The elliptical falloff leaves about 30% quiet.
function createSky(gl,compile){
 const program=compile(`#version 300 es
 precision highp float;
 uniform float t,dpr,unit,show,beat;
 uniform vec2 aspect,drift;
 out vec4 glow;
 flat out int flare;
 float rand(uint x){
   x ^= x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16;
   return float(x>>8)/16777216.;
 }
 void main(){
   uint id=uint(gl_VertexID)*13u;
   float u=rand(id+1u),v=rand(id+2u),w=rand(id+3u),k=rand(id+4u),q=rand(id+5u);
   vec2 p;
   vec3 color;
   float radius,alpha;
   flare=0;
   float phase=t*.11;
   vec3 honey=vec3(1.,.51,.13),ice=vec3(.09,.56,1.),violet=vec3(.54,.17,1.);
   if(k<.77){
     // Two broad tidal streams and a thinner braid of amber sparks.
     float band=floor(q*3.);
     float x=fract(u+t*(.004+.005*w)*(band==1.?-1.:1.))*2.4-1.2;
     float f=x*4.2+phase+band*2.15;
     float strand=floor(w*13.)/12.-.5;
     float normal=sqrt(-2.*log(max(.00001,v)))*cos(rand(id+6u)*6.283185);
     float y;
     if(band==0.)y=.51+.29*sin(f+.8)+.22*x;
     else if(band==1.)y=-.59+.27*sin(f-1.)-.18*x;
     else y=.08+.46*sin(f*.79+1.6)+.47*x;
     float width=.11+.085*cos(f*1.6+phase);
     y+=strand*(.29*sin(f*1.42)+.085)+width*normal*(k<.32?.26:1.55);
     y+=.043*sin(2.6*f+strand*3.+phase);
     p=vec2(x,y);
     float blend=.5+.5*sin(f*.81+strand*.67);
     color=mix(ice,violet,blend);
     if(band==1.)color=mix(violet,vec3(.94,.19,.51),blend);
     if(band==2.)color=mix(honey,vec3(1.,.85,.54),blend);
     color=mix(color,vec3(1.,.38,.14),show*(.16+.22*blend));
     float ripple=.68+.32*cos(f*1.8-3.*phase+strand*5.);
     if(k>.70){
       radius=24.+w*42.;
       alpha=.031*ripple;
     }else{
       radius=1.2+2.25*pow(rand(id+7u),3.);
       alpha=(.26+.54*rand(id+8u))*ripple;
       if(k<.115){
         // Bright threads picked out along the crests.
         p.y-=width*normal*.26;
         p.y+=normal*.009;
         color=mix(color,vec3(.76,.87,1.),.24);
         alpha*=1.6;
       }
     }
     if(band==2.)alpha*=.57;
   }else{
     p=vec2(u,v)*2.1-1.05;
     p+=.019*vec2(cos(phase+w*12.),sin(phase+u*6.));
     color=mix(vec3(.35,.69,1.),vec3(1.,.7,.4),q);
     radius=.9+2.4*pow(w,5.);
     alpha=(.28+.57*w)*(.69+.31*sin(t*(.45+q)+w*617.));
     if(w>.991){
       flare=1;
       radius=10.+30.*pow(rand(id+9u),1.6);
       alpha*=1.8;
     }
     if(k>.983){
       p.y=fract(v+t*(.012+.023*w))*2.2-1.1;
       p.x+=.048*sin(phase*3.+v*29.);
       color=mix(honey,vec3(1.,.89,.57),w);
       radius=2.+6.*pow(q,5.);
       alpha*=.83;
       flare=0;
     }
   }
   p+=drift*(.014+.026*w);
   float dist=length(p*aspect);
   float edge=smoothstep(.43,.88,dist);
   float dial=length(vec2(p.x*aspect.x,(p.y+.39)*aspect.y*1.35));
   edge*=mix(.12,1.,smoothstep(.48,.82,dial));
   alpha*=mix(.045,1.,edge)*(.9+.28*beat);
   gl_Position=vec4(p,0.,1.);
   gl_PointSize=dpr*unit*radius;
   glow=vec4(color,alpha);
 }`,`#version 300 es
 precision highp float;
 in vec4 glow;
 flat in int flare;
 out vec4 pixel;
 void main(){
   vec2 d=abs(gl_PointCoord*2.-1.);
   float r=dot(d,d);
   float a=exp(-5.*r);
   if(flare==1){
     a=.23*exp(-6.*r)+exp(-120.*r)+.7*exp(-min(d.x,d.y)*37.-r*4.);
   }
   pixel=vec4(glow.rgb,1.)*min(.98,a*glow.a);
 }`);
 const loc=Object.fromEntries(['t','dpr','unit','aspect','drift','show','beat'].map(k=>[k,gl.getUniformLocation(program,k)]));
 return (o,ratio)=>{
   const area=innerWidth*innerHeight;
   const points=Math.floor(Math.min(155000,Math.max(24000,area*.091),Math.max(36000,o.count*.7)));
   gl.useProgram(program);
   gl.uniform1f(loc.t,o.time);
   gl.uniform1f(loc.dpr,ratio);
   gl.uniform1f(loc.unit,Math.min(1.95,Math.max(.92,Math.sqrt(area*.09/points))));
   const a=Math.sqrt(innerWidth/innerHeight);
   gl.uniform2f(loc.aspect,Math.min(1.5,Math.max(1,a)),Math.min(1.6,Math.max(1,1/a)));
   gl.uniform2f(loc.drift,Math.sin(o.rotation[0]),Math.sin(o.rotation[1]));
   gl.uniform1f(loc.show,o.mode===3?Math.min(1,o.age*.4):0);
   gl.uniform1f(loc.beat,o.mode===2?Math.exp(-5*(o.age-Math.floor(o.age))):0);
   gl.drawArrays(gl.POINTS,0,points);
 };
}
