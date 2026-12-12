in vec3 p,n,tint;
in vec2 st;
flat in int id;
uniform highp sampler2DArray maps;
uniform sampler2D lettering,mirrorTex,ground;
uniform highp sampler2DShadow shadow,atlas;
uniform sampler2D tileMap;
uniform mat4 light;
uniform vec3 eye;
uniform vec2 size;
uniform int pass;
out vec4 color;
uniform vec3 sun;
uniform int hour;
in vec2 bakedUV;
uniform sampler2D gi,airStrip,bayLight;
uniform highp sampler2DArray heights;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float grain(vec2 x){return noise(x)*.53+noise(x*2.7)*.25+noise(x*6.3)*.14+noise(x*17.)*.08;}
// SKY
uniform vec4 phase,fixtures[14];
uniform bool changing;
float shade(vec3 N){
 vec3 fine=(light*vec4(p+N*.005,1)).xyz*.5+.5;
 vec2 tile=fine.xy*32.;
 vec2 slot=floor(texelFetch(tileMap,ivec2(tile),0).rg*255.+.5)-1.;
 if(!changing&&slot.x>=0.){
  vec3 q=vec3((slot*512.+2.+fract(tile)*508.)/4096.,fine.z-.000047);
  vec2 stepPCF=vec2(.000235,0);
  return .25*(texture(atlas,q+stepPCF.xyy)+texture(atlas,q-stepPCF.xyy)+texture(atlas,q+stepPCF.yxy)+texture(atlas,q-stepPCF.yxy));
 }
 vec3 t=(light*vec4(p+N*.021,1)).xyz*.5+.5;
 t.z-=.00017;
 vec2 d=vec2(.00016,0);
 return .25*(texture(shadow,t+d.xyy)+texture(shadow,t-d.xyy)+texture(shadow,t+d.yxy)+texture(shadow,t-d.yxy));
}
void main(){
 if(pass==1&&p.y<-.001)discard;
 vec3 N=normalize(n),A=abs(N),V=normalize(eye-p);
 vec3 skyDay=phase.x*vec3(.53,.54,.64)+phase.y*vec3(1.13,1.17,1.25)+phase.z*vec3(.96,.57,.45);
 vec3 ambient=skyDay+phase.w*vec3(.076,.143,.29);
 vec3 sunDay=phase.x*vec3(1.63,1.08,.44)+phase.y*vec3(1.,.945,.84)+phase.z*vec3(1.25,.408,.107);
 vec3 solar=sunDay+phase.w*vec3(.065,.13,.31);

 if(id>=14&&id<19){
  vec3 horizon=textureLod(airStrip,vec2(.5+atan(-V.z,-V.x)/6.2831853,.5),0.).rgb;
  horizon=horizon*horizon*2.4;
  vec2 groundUV=A.y>.7?p.xz:vec2(A.x>.7?p.z:p.x,p.y);
  vec3 outdoor;
  {
   float facing=max(0.,dot(N,sun));
   vec3 fill=vec3(.28,.35,.47)*skyDay+phase.w*vec3(.066,.082,.11);
   vec3 key=sunDay+phase.w*vec3(.097,.126,.182);
   vec3 illum=fill+1.19*key*facing;
   float variation=grain(groundUV*.23);
   outdoor=tint*tint*illum*(.42+.76*variation);
   if(id==14&&A.y<.5){
    vec2 grid=groundUV/vec2(abs(p.x)<90.?2.32:1.75,3.16);
    vec2 pane=fract(grid);
    float lit=hash(floor(grid)+floor(vec2(dot(p,n))));
    float style=hash(vec2(floor(dot(p,n)),1.));
    outdoor*=.96-.32*step(.69,style);
    outdoor*=.75+.25*smoothstep(.04,.31,pane.y);
    float glass=step(.16,pane.x)*step(pane.x,.85)*step(.26,pane.y)*step(pane.y,.8);
    float rib=step(.92,pane.x)+step(.965,pane.y);
    outdoor*=1.-rib*.17;
    vec3 window=mix(vec3(.021,.036,.057)*ambient,horizon*.33,lit*lit);
    if(lit>.73)window=mix(window,vec3(1.32,.68,.22)*lit,phase.z+phase.w);
    if(abs(pane.x-.5)<.029||abs(pane.y-.65)<.024)window*=.28;
    if(style>.71)glass=step(.16,pane.y)*step(pane.y,.91);
    outdoor=mix(outdoor,window*.68,glass);
   }
   if(id==15||id==18){
    vec3 gravel=texture(maps,vec3(groundUV*.14,0)).rgb;
    outdoor*=gravel*gravel*3.;
    if(id==18){
     float track=p.x-22.5+smoothstep(27.,151.,abs(p.z))*sin(p.z*.024)*23.;
     float verge=min(abs(track)-3.4,p.x<22.5&&p.x>9.?abs(p.z-6.1)-1.62:99.);
     if(p.x<0.)verge=99.;
     float cover=grain(p.xz*.013)*.67+grain(p.xz*.075)*.33;
     vec3 field=mix(vec3(.051,.063,.029),vec3(.29,.194,.073),smoothstep(.2,.82,cover));
     outdoor=field*illum*(.42+.92*variation);
     float road=1.-smoothstep(-.19,.08,verge+variation*.29);
     float stripe=(1.-smoothstep(.043,.079,abs(track)))*step(.49,fract(p.z/6.));
     stripe+=1.-smoothstep(.04,.073,abs(abs(track)-3.06));
     vec3 surface=vec3(.091,.087,.081)*(.31+gravel.r*1.4)+stripe*.47*smoothstep(.26,.65,gravel.r);
     outdoor=mix(outdoor*vec3(.64,.74,.72),surface*illum,road);
     outdoor*=.37+.63*smoothstep(10.,16.,abs(p.x));
    }
   }
   if(id==17&&mod(p.y,7.)>4.)outdoor=illum*.74;
   float farDist=distance(eye,p);
   float fog=1.-exp(-mix(.00016,.000095,phase.w)*farDist);
   if(id==14)outdoor*=.77;
   outdoor=mix(outdoor,horizon,fog);
  }
  color=vec4(sqrt(clamp(outdoor/2.4,0.,1.)),0);return;
 }
 vec3 U=A.x>.65?vec3(0,0,1):vec3(1,0,0);
 vec3 B=A.y>.7?vec3(0,0,1):vec3(0,1,0);
 vec2 uv=vec2(dot(p,U),dot(p,B));
 float layer=id==1?2.:id==5?6.:(id==0||id==2||id==9)?0.:4.;
 vec2 scale=id==1?vec2(2.45,3.15):id==0?vec2(5.5):id==5?vec2(1.34):vec2(2.8);
 vec2 tc=id==5?st/vec2(1.3,1.58):uv/scale;
 vec2 dx=dFdx(tc),dy=dFdy(tc);
 vec3 px=dFdx(p),py=dFdy(p);
 if(id==5){
  float det=dx.x*dy.y-dy.x*dx.y;
  if(abs(det)>1e-12){
   U=normalize((px*dy.y-py*dx.y)*sign(det));
   B=normalize((py*dx.x-px*dy.x)*sign(det));
  }
 }
 // The painted loading doors are rough enough to resolve only diffuse light.
 bool gate=abs(p.z)>23.5&&abs(p.x)<3.05;
 float relief=1.;
 if(pass==2&&!gate&&distance(eye,p)<7.&&(id==0||id==1||id==2||id==5)){
  float amplitude=id==1?.007:id==0?.015:id==5?.006:.0035;
  float fade=1.-smoothstep(3.,7.,distance(eye,p));
  vec2 slopeUV=vec2(dot(V,U),dot(V,B))*amplitude*fade/(scale*max(.18,dot(N,V)));
  vec2 a=tc+slopeUV*.3;
  float t=0.;
  float lod=max(id==1?2.:1.,log2(max(length(dx),length(dy))*float(textureSize(heights,0).x))-.42);
  for(int i=0;i<12;i++){
   float h=textureLod(heights,vec3(a-slopeUV*t,layer*.5),lod).r;
   if(t>=1.-h)break;
   t+=1./12.;
  }
  for(int i=0;i<4;i++){
   float h=textureLod(heights,vec3(a-slopeUV*t,layer*.5),lod).r;
   t+=(t<1.-h?1.:-1.)*(.0416667/exp2(float(i)));
  }
  tc=a-slopeUV*t;
  relief=1.-fade*clamp((t-.36)*(id==1?.58:.54),-.07,.53);
 }
 vec3 tex=textureGrad(maps,vec3(tc,layer),dx*.76,dy*.76).rgb;
 vec3 bump=textureGrad(maps,vec3(tc,layer+1.),dx*.76,dy*.76).rgb;
 float dirt=grain(uv*.74),stain=grain(uv*vec2(3.9,.26));
 float wet=0.;
 if(id==0){
  float w=grain(uv*.49)+.13*noise(uv*4.)+.055*noise(uv*27.)+.08*(.55-bump.b);
  w+=.12*(tex.r-.52)+.069*(noise(uv*62.)-.5);
  wet=(.14*smoothstep(.48,.57,w)+.86*smoothstep(.565,.605,w))*(1.-smoothstep(7.8,9.3,p.x));
 }
 vec2 slope=(bump.rg-.5)*mix(1.24,.037,wet);
 N=normalize(N+U*slope.x+B*slope.y);
 vec3 albedo=tex*tint;
 if(id==9||id>=19){
  // Projections are weighted by the face normal to avoid stretching on end caps.
  vec3 axes=pow(abs(n),vec3(5));axes/=dot(axes,vec3(1));
  float gr=dot(axes,vec3(grain(p.zy*56.),grain(p.xz*56.),grain(p.xy*56.)));
  float dust=dot(axes,vec3(grain(p.zy*8.),grain(p.xz*8.),grain(p.xy*8.)));
  float sand=dot(axes,vec3(noise(p.zy*380.),noise(p.xz*380.),noise(p.xy*380.)));
  albedo=tint*(.48+gr*.87+.28*dust);
  albedo=mix(albedo,vec3(.69,.64,.59)*(.55+gr),smoothstep(.48,.75,dust)*.81);
  albedo*=1.+.47*(sand-.5);
  N=normalize(n+U*(gr-.5)*.51+B*(sand-.5)*.32);
  if(id==20){
   vec2 hole=fract(st*vec2(8.,8.))-.5;
   float r=length(hole)+.08*(gr-.5);
   float mask=step(.11,st.x)*step(st.x,.89)*step(.094,st.y)*step(st.y,.406);
   albedo*=mix(1.,.12+.88*smoothstep(.18,.26,r),mask);
   N=normalize(N+mask*(U*hole.x+B*hole.y)*exp(-70.*abs(r-.225)));
  }
  if(id==21){
   float rib=fract(st.x*14.);
   albedo*=.77+.23*smoothstep(.0,.3,rib);
   N=normalize(N+U*.17*sin(rib*6.28));
  }
  if(id==19){
   float edge=smoothstep(.0,.105,p.y+.065*(dust-.48));
   vec3 slab=texture(maps,vec3(p.xz/5.5,0)).rgb;
   albedo=mix(slab*.86,albedo,edge);
   albedo*=.78+.61*noise(p.xz*64.);
  }
 }
 if(id==3)albedo*=.73;
 if(id==5){
  albedo*=vec3(.89,.92,.97)*(.79+.26*dirt);
  albedo*=.74+.26*smoothstep(.0,.37,p.y);
 }
 if(id==10||id==4){
  float wear=smoothstep(.26,.55,(tex.r-tex.b)*.6+.38*stain+.2*dirt+.17*(1.-tex.g));
  albedo=mix(tint*(.32+.51*tex.g),vec3(.44,.234,.119)*(.31+tex.r*.88),wear);
 }
 if(id==1){
  float speck=stain*.24+dirt*.53+tex.r*.2;
  albedo=mix(albedo,vec3(.61,.55,.49)*(.5+tex.r),smoothstep(.66,.78,speck)*.42);
  albedo*=.92+.19*stain;
 }
 if(id==7){
  vec2 q=vec2(.5+p.x/4.8*sign(-p.z),.5-(p.y-5.86)/1.17);
  albedo=texture(lettering,vec2(q.x,q.y*.25)).rgb*(.5+tex.r*.69);
 }
 if(id==12||id==13){
  vec2 q=vec2(n.x>0.?1.-st.y:st.y,1.-st.x);
  q.y=id==12?.25+.5*q.y:.75+.25*q.y;
  albedo=texture(lettering,q).rgb*(.62+tex.r*.54);
  if(id==13&&albedo.r<.28)discard;
 }
 if(id==11)albedo=vec3(.68,.62,.48)*(.65+.35*tex.r);
 if(id==0){
  float line=abs(abs(p.x)-2.46);
  if(line<.062&&tex.r+.25*stain>.66)albedo=mix(albedo,vec3(.78,.51,.14),.64);
  albedo*=1.-.33*wet;
 }
 albedo*=clamp(.42+dirt*.66+stain*.37,.36,1.15);
 float wall=min(10.-abs(p.x),24.-abs(p.z));
 float corner=id==0?smoothstep(0.,2.,wall):smoothstep(0.,1.5,p.y);
 float sky=.26+.43*max(N.y,0.)+.19*abs(N.x);
 float window=exp(-abs(10.-abs(p.x))*.22)*exp(-abs(p.y-4.9)*.26);
 float ao=(.39+.61*corner)*(.68+.32*smoothstep(.0,1.7,11.5-abs(p.x)*.2-p.y));
 float grounding=1.-.94*texture(ground,p.xz/vec2(20,48)+.5).r*(1.-smoothstep(.0,.54,p.y));
 float direct=shade(n)*max(dot(N,sun),0.);
 float spec=pow(max(0.,dot(normalize(V+sun),N)),mix(96.,8.,bump.b));
 vec3 radiance=albedo*albedo*(vec3(.31,.44,.6)*sky*ao+vec3(.44,.55,.65)*window+vec3(.096,.057,.032));
 float rim=max(dot(N,normalize(vec3(-p.x*.1,.6,-.24))),0.);
 radiance*=grounding*(.68+.56*rim);
 vec4 bounce=texture(gi,bakedUV);
 if(bakedUV.x>.0003){
  vec3 incoming=bounce.rgb*bounce.rgb;
  radiance=radiance*(.26+.4*bounce.a)+albedo*albedo*(.08+incoming*.94)*grounding;
 }
 float micro=clamp(.97+dot(N-n,normalize(vec3(-.64,.72,.4)))*(id==1?.48:.76),.48,1.42);
 radiance*=ambient*relief*micro;
 // The last side windows illuminate both end walls even when those
 // walls face away from the sun. Include reflected light from the slab.
 if(abs(p.z)>23.55&&n.z*sign(p.z)<-.5&&id!=6){
  vec2 panelUV=vec2(.5+p.x/20.,clamp(p.y,.1,11.9)/24.+(p.z>0.?.5:0.));
  float floorBounce=textureLod(bayLight,panelUV,0.).r;
  vec3 incident=solar*sun.y*floorBounce*floorBounce*6.1*vec3(.32,.285,.24);
  for(int side=-1;side<=1;side+=2){
   vec3 delta=vec3(float(side)*9.96,5.,sign(p.z)*21.)-p;
   float r2=dot(delta,delta);
   float solidAngle=24.*abs(delta.x)/(sqrt(r2)*(r2+7.64));
   float through=max(0.,sun.x*float(side));
   vec3 diffuse=ambient*.58+solar*through*1.35;
   incident+=diffuse*solidAngle*max(0.,dot(N,normalize(delta)));
  }
  radiance+=incident*albedo*albedo*relief*micro*grounding*mix(.45,1.,bounce.a);
 }
 if(p.y<7.7){
  int row=clamp(int(round(p.z/6.))+3,0,6);
  vec4 lamp=fixtures[row*2+(p.x>0.?1:0)];
  vec3 delta=lamp.xyz-p;
  float cone=(1.-smoothstep(.26,.64,length(delta.xz)/max(.001,delta.y+.37)))*step(.0,delta.y);
  float illuminance=mix(.23*lamp.w,1.,phase.w)*cone*39./(3.+dot(delta,delta));
  radiance+=vec3(1.,.58,.26)*illuminance*max(0.,dot(N,normalize(delta)))*albedo*albedo*grounding;
 }
 radiance+=solar*direct*(albedo*albedo*6.1+.36*spec);
 if(id==0){
  vec2 r=gl_FragCoord.xy/size+(bump.rg-.5)*mix(.073,.015,wet);
  vec3 refl=textureLod(mirrorTex,r,mix(2.1,.08,wet)).rgb;
  float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);
  radiance=mix(radiance,refl*refl*2.4*grounding,mix(.008,.33,wet)+fres*mix(.014,.56,wet));
 }
 if(pass==2&&!gate&&(id==3||id==4||id==10)&&bump.b<.57&&distance(eye,p)<5.){
  vec4 hit=glossyRay(p+n*.013,reflect(-V,normalize(mix(n,N,.38))));
  float fres=pow(1.-clamp(dot(n,V),0.,1.),4.);
  radiance+=hit.rgb*ambient*(.055+.16*fres)*(1.-bump.b)*hit.a;
 }
 if(id==6){
  float grime=clamp(.2+.82*stain+.58*dirt-.36*(tex.r-tex.b),.12,1.2);
  vec2 pane=min(st,1.-st);
  float seal=smoothstep(0.,.16,min(pane.x,pane.y)+.07*(stain-.55));
  float streak=grain(uv*vec2(21.,.85));
  float skyline=1.5+3.*noise(vec2(floor((uv.x-V.z*7.)*.19),5.));
  float outside=smoothstep(-1.,1.,p.y-6.*V.y-skyline);
  grime*=mix(.48,1.,seal)*(.69+.56*streak)*mix(.39,1.14,outside);
  float forward=max(0.,dot(-V,sun));
  float glare=pow(forward,18.)*phase.x;
  radiance=ambient*tint*grime*grime*(p.x< -9.85?vec3(5.8,4.87,3.22):vec3(.79,1.1,1.37));
  radiance+=vec3(2.4,1.85,.88)*glare*grime;
 }
 if(id==8)radiance=mix(tint*tint*4.,vec3(2.4,1.55,.47),phase.w);
 if(pass==1)radiance=mix(radiance,ambient*vec3(.13,.17,.22),1.-exp(-.015*distance(eye,p)));
 color=vec4(sqrt(clamp(radiance/2.4,0.,1.)),1);
}
