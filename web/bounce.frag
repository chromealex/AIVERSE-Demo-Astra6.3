// A small irradiance atlas for both loading bays. Floor lighting is filtered
// before integration so moving shadows from thin glazing bars stay stable.
in vec2 uv;
uniform mat4 light;
uniform highp sampler2DShadow shadow;
uniform sampler2D floorLight;
uniform bool gather;
out vec4 color;
void main(){
 if(!gather){
  vec3 p=vec3((uv.x-.5)*20.,.021,(uv.y-.5)*48.);
  vec3 q=(light*vec4(p,1.)).xyz*.5+.5;
  float visible=texture(shadow,q-vec3(0,0,.00017));
  color=vec4(vec3(visible),1);
  return;
 }
 float side=uv.y<.5?-1.:1.;
 vec2 wall=vec2(uv.x*20.-10.,fract(uv.y*2.)*12.);
 float energy=0.;
 // Diffuse exchange between one square metre of floor and the vertical
 // receiver, weighted by both projected cosines and inverse distance squared.
 for(int i=0;i<20;i++)for(int j=0;j<12;j++){
  float x=float(i)-9.5,z=float(j)+.5;
  float r2=(x-wall.x)*(x-wall.x)+z*z+wall.y*wall.y+.14;
  float lit=textureLod(floorLight,vec2(.5+x/20.,.5+side*(.5-z/48.)),3.).r;
  energy+=lit*(wall.y*z)/(r2*r2);
 }
 color=vec4(vec3(sqrt(energy/3.141593)),1);
}
