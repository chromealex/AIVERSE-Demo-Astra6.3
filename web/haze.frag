in vec2 uv;
uniform highp sampler2D depthTex;
uniform highp sampler2DShadow shadow;
uniform mat4 inv,light;
uniform vec3 eye;
uniform vec4 fixtures[14],phase;
out vec4 color;
void main(){
 float z=texture(depthTex,uv).r;
 vec4 end=inv*vec4(uv*2.-1.,z*2.-1.,1.);
 vec3 ray=end.xyz/end.w-eye;
 float len=min(54.,length(ray));
 vec3 a=(light*vec4(eye,1)).xyz*.5+.5;
 vec3 b=(light*vec4(normalize(ray)*len,0)).xyz*.5;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float lit=0.;
 // Integrate over a small angular aperture, softening narrow mullion shadows.
 vec2 disk=vec2(cos(seed*6.283),sin(seed*6.283));
 for(int i=0;i<36;i++){
  float t=(float(i)+seed)/36.;
  disk=mat2(-.737,.675,-.675,-.737)*disk;
  vec3 coord=a+b*t;
  coord.xy+=disk*vec2(.0013,.0019)*sqrt(fract(float(i)*.618+seed));
  lit+=texture(shadow,coord)*exp(-.025*t*len);
 }
 // Intersect the viewing segment with each downlight's bounding sphere,
 // then integrate the cone over only the part in front of the visible surface.
 vec3 direction=normalize(ray);
 float local=0.;
 for(int i=0;i<14;i++){
  vec4 lamp=fixtures[i];
  float power=mix(lamp.w*.21,1.,phase.w);
  if(power<.001)continue;
  vec3 toBulb=lamp.xyz-eye;
  vec3 center=toBulb-vec3(0,4.7,0);
  float along=dot(center,direction);
  float chord=26.-dot(center,center)+along*along;
  if(chord<=0.)continue;
  float first=max(0.,along-sqrt(chord)),last=min(len,along+sqrt(chord));
  if(last<=first)continue;
  float stepLen=(last-first)/24.;
  for(int j=0;j<24;j++){
   float t=first+(float(j)+seed)*stepLen;
   vec3 q=toBulb-direction*t;
   float radius=max(.01,.29+q.y*.45);
   float cone=1.-smoothstep(.48,1.,length(q.xz)/radius);
   local+=power*cone*step(.0,q.y)*step(q.y,lamp.y)*stepLen*exp(-.027*t)/(1.65+dot(q,q));
  }
 }
 color=vec4(lit/36.,len/55.,sqrt(local*.47),1.);
}
