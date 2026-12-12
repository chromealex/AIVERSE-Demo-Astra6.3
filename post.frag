in vec2 uv;
uniform highp sampler2D depthTex;
uniform sampler2D picture,haze;
uniform vec2 size;
uniform mat4 vp;
uniform vec3 sun;
uniform vec4 phase;
out vec4 color;
float depth(vec2 p){return .072/(1.0000099-texture(depthTex,p).r);}
vec3 curve(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
// Trace short light rays against the front depth layer for fine occluders.
float contact(float d){

 vec4 start=vec4(uv*2.-1.,0.,1.)*d;
 vec4 ray=vp*vec4(sun,0.);
 float hit=0.;
 for(int i=1;i<=12;i++){
  float t=float(i)/12.;
  vec4 q=start+ray*(.38*t*t+.01);
  vec2 tc=q.xy/q.w*.5+.5;
  float dz=q.w-depth(tc);
  float mask=smoothstep(.007+d*.0007,.024+d*.001,dz)*(1.-smoothstep(.085,.24,dz));
  hit=max(hit,mask*(1.-t*t));
 }
 return hit*(1.-smoothstep(10.,22.,d));
}
void main(){
 // Scene alpha separates the hall from the exterior, which already
 // includes the sky model's aerial perspective.
 vec4 sampleColor=texture(picture,uv);
 vec3 c=sampleColor.rgb;
 float d=depth(uv),occ=0.;
 vec3 bloom=vec3(0);
 vec2 a=vec2(.93,.37);
 for(int i=0;i<12;i++){
  a=mat2(-.737,.675,-.675,-.737)*a;
  float t=(float(i)+1.)/12.;
  vec2 du=a*t*min(82.,size.y*.4/d)/size;
  float l=d-depth(uv+du),r=d-depth(uv-du);
  float dif=min(abs(l),abs(r));
  occ+=smoothstep(.007,.078,l+r)*(1.-smoothstep(.2,1.3,max(abs(l),abs(r))))/(1.+dif);
  vec3 b=textureLod(picture,uv+a*t*.012,3.8).rgb;
  bloom+=max(b*b-.28,0.);
 }
 vec3 fog=texture(haze,uv).rgb;
 float sum=1.;
 for(int i=0;i<8;i++){
  a=mat2(.707,.707,-.707,.707)*a;
  vec3 neighbor=texture(haze,uv+a*3.1/size).rgb;
  float weight=1.-smoothstep(.001,.009,abs(fog.g-neighbor.g));
  fog.rb+=weight*neighbor.rb;sum+=weight;
 }
 fog.rb/=sum;
 float dist=min(d*length(vec3((uv-.5)*vec2(size.x/size.y,1.)*1.24,1)),55.);
 float trans=exp(-(.014+.005*phase.x)*min(dist,26.));
 vec3 light=c*c*2.4*(1.-occ*.074);
 light*=1.-.52*contact(d);
 vec3 mist=phase.w*vec3(.012,.024,.054)+phase.z*vec3(.2,.102,.069)+phase.x*vec3(.095,.092,.107)+phase.y*vec3(.13,.17,.215);
 vec3 beam=phase.w*vec3(.09,.16,.33)+phase.z*vec3(1.,.42,.16)+phase.y*vec3(1.,.94,.83)+phase.x*vec3(1.,.758,.482);
 float outdoors=1.-sampleColor.a;
 light=mix(mist,light,mix(trans,1.,outdoors))+beam*fog.r*min(dist,17.)*.015*(1.-outdoors);
 // Preserve detail in the toe of the curve under moonlight. Low-light
 // vision also loses much of the ochre saturation of the dry grass.
 if(outdoors>0.&&phase.w>0.&&d<7000.){
  float value=dot(light,vec3(.2126,.7152,.0722));
  float dark=1.-smoothstep(.025,.16,value);
  vec3 moonlit=vec3(.78,.93,1.1)*(value+.005);
  light=mix(light,moonlit,phase.w*dark*.77);
 }
 vec4 dir=vp*vec4(sun,0.);
 vec2 offset=(uv-.5-.5*dir.xy/max(.001,dir.w))*vec2(size.x/size.y,1.);
 float gap=length(offset);
 float aureole=exp(-gap*4.8);
 float star=pow(abs(cos(5.*atan(offset.y,offset.x)+.62)),35.)*exp(-gap*13.);
 vec2 diskUV=.5+.5*dir.xy/max(.001,dir.w);
 float border=min(min(diskUV.x,diskUV.y),min(1.-diskUV.x,1.-diskUV.y));
 float opening=smoothstep(.29,.76,textureLod(picture,diskUV,4.).g);
 float source=phase.x*smoothstep(.04,.21,dir.w)*smoothstep(0.,.04,border)*opening;
 vec3 glow=vec3(1.,.703,.29);
 light+=glow*source*(.2*aureole+.21*star+2.7*exp(-gap*73.));
 light+=sampleColor.a*phase.x*glow*fog.r*(.032+min(dist,17.)*.016*aureole);
 light+=bloom*(.013+.018*phase.x)+vec3(1.,.58,.26)*fog.b*fog.b*.39;
 vec2 v=uv*(1.-uv);
 light*=.58+.52*pow(16.*v.x*v.y,.28);
 vec3 result=pow(curve(max(light-.005,0.)*1.03),vec3(.4545));
 // Sub-LSB dither removes the fixed grain pattern on smooth sky gradients.
 result+=.0033*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.005837))))-.5);
 color=vec4(result,1);
}
