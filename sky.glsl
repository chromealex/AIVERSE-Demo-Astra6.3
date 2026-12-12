// WebGL 2 host for engine/render/PhysicalSkyShaders.h.
// Draw only uncovered pixels at far depth. Interior shafts use the hall shadow pass.
in vec2 uv0;
out vec4 color;
uniform mat4 invVP;
uniform vec2 size;
uniform vec4 celX,celY,celZ,moon,sun,air,layer,moonLight;
uniform float time;
uniform bool horizonPass;
const vec4 options=vec4(0),shaftGrid=vec4(0),world=vec4(1,0,0,0);
const mat4 lightVP=mat4(1);
const vec4 budget=vec4(12,40,4,0);
#define UV(p) (p)
#define DEPTH(p) 1.0
#define COLOR(p) vec4(0,0,0,1)
#define SHADOW(p,z) 1.0
#define CLOUD_LAYER(p) vec4(0,0,0,1)
#define SHAFT_LIGHT(p) 1.0
#define RETURN(c) {color=vec4(sqrt(clamp((c).rgb/2.4,0.,1.)),0.);return;}
// ENGINE_HELPERS
void main(){
 vec2 s=uv0;
 vec4 px=vec4(1./size,0.,2.);
 vec4 weather=vec4(time*8.,time*3.,.0028,0.);
 vec4 night=vec4(moonLight.z,.88,.75,.75),night2=vec4(1.2,time,smoothstep(.15,.55,moonLight.z),moonLight.z);
 vec4 sunColor=vec4(1.,.969,.926,1.);
 vec3 layerSolar=sunColor.rgb*skySunTransmission(layer.x,sun.xyz,air);
 vec3 layerLunar=skyLunar(moon,moonLight,air,layer.x);
 // Cache clear-air scattering by azimuth. Keep the disk, stars and cloud
 // silhouettes out of the air between the viewer and the terrain.
 if(horizonPass){
  float a=(uv0.x-.5)*6.2831853;
  vec3 dir=normalize(vec3(cos(a),.075,sin(a)));
  vec3 radiance=skyAtmosphere(vec3(0,1.6,0),dir,sun.xyz,air,budget.x)*sunColor.rgb;
  radiance=min(radiance,vec3(2.4))*.58+layerLunar*.12;
  RETURN(vec4(radiance,1.))
 }
 vec3 ambientSky=skyAtmosphere(vec3(0,layer.x,0),vec3(0,1,0),sun.xyz,air,budget.x)*sunColor.rgb*.65;
 // ENGINE_BODY
}
