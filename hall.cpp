#include "engine/core/ECS.h"
#include "engine/render/ProceduralMesh.h"
#include "engine/platform/input/InputFlowCore.h"
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#else
#define EMSCRIPTEN_KEEPALIVE
#endif
#include <random>
#include "engine/render/PhysicalSky.h"
#include "engine/render/PhysicalSkyShaders.h"
using namespace aiverse;
using namespace aiverse::render;
using namespace aiverse::lib::gameplay::inputflow;
#define API extern "C" EMSCRIPTEN_KEEPALIVE
using V=float3;
World world;
InputFlow flow;
Model model;
Entity viewer;
struct CameraPose{V pos{1,1.64,18};float yaw=-.405,pitch=.021,walk=0;V velocity{};};
struct Solid{float x,z,w,d;};
struct Part{uint32_t start,count;};
// Soft visibility from static footprints. One texel covers 2.5 cm.
uint8_t visibility[1920][800];
API void* ambient(){return visibility;}
void footprint(float x,float z,float w,float d,float a=0,bool round=false){
 float c=cosf(a),s=sinf(a),r=.72f*(w+d)+1.4f;
 for(int j=std::max(0,int(960+40*(z-r)));j<std::min(1920,int(960+40*(z+r)));j++)
 for(int i=std::max(0,int(400+40*(x-r)));i<std::min(800,int(400+40*(x+r)));i++){
  float u=(i+.5f)*.025f-10-x,v=(j+.5f)*.025f-24-z;
  float dx=std::max(0.f,fabsf(c*u-s*v)-w*.5f),dz=std::max(0.f,fabsf(s*u+c*v)-d*.5f);
  float dist=round?std::max(0.f,hypotf(u,v)-w*.5f):hypotf(dx,dz);
  float occ=.5f*expf(-dist*14)+.46f*expf(-dist*2.9f);
  visibility[j][i]=std::max(visibility[j][i],uint8_t(255*occ));
 }
}
void solid(float x,float z,float w,float d){
 world.add<Solid>(world.create(),Solid{x,z,w*.5f+.28f,d*.5f+.28f});
}
std::mt19937 rng(392);
float rnd(){return (rng()%10000)*.0001f;}
V up{0,1,0};
quat turn(float a){return quat::axisAngle(up,a);}
enum {Floor,Brick,Cement,Iron,Paint,Wood,Glass,Sign,Bulb,Debris,Yellow,Paper,Label,Stencil,City,Yard,Grass,Stack,Land};
V steel{.46,.53,.56},rust{.86,.52,.33},white{1,1,1},ochre{1,.58,.11},grey{.68,.74,.77};
ProceduralMeshWriter* mesh;
void finishPart(unsigned start,int mat,V tint){
 for(unsigned i=start;i<model.vertices.size();i++)model.vertices[i].tangent={tint.x,tint.y,tint.z,float(mat)};
 world.add<Part>(world.create(),Part{start,unsigned(model.vertices.size()-start)});
}
void box(V p,V size,int m=Iron,V color=steel,quat q={}){
 auto s=model.vertices.size();mesh->box(p,size*.5f,q);finishPart(s,m,color);
 if(m==Wood){
  V axis=q.rotate(size.x>size.y&&size.x>size.z?V{1,0,0}:size.z>size.y?V{0,0,1}:up);
  for(unsigned i=s;i<model.vertices.size();i++){
   auto& v=model.vertices[i];auto delta=v.pos-p;
   V side=normalize(cross(v.nrm,axis));
   v.uv={dot(side,delta)+(s%1237)*.137f,dot(axis,delta)+(s%2581)*.0181f};
  }
 }
}
void rod(V a,V b,float r,int m=Iron,V c=steel,int n=10,float taper=1){
 auto s=model.vertices.size();mesh->frustum(a,b,r,r*taper,n);finishPart(s,m,c);
}
void wire(V a,V b,float sag){
 V prev=a;
 for(int k=1;k<=14;k++){
  float t=k/14.f;V p=a+(b-a)*t-up*(4*t*(1-t)*sag);
  rod(prev,p,.016,Iron,steel*.35,5);prev=p;
 }
}
void crate(V p,float a,float l){
 quat q=turn(a);V c=V{1.04,1.06,1.1}*(.77+rnd()*.42);
 auto plank=[&](V off,V dim,V tint){box(p+q.rotate(off*l),dim*l,Wood,tint,q);};
 plank({0,.49,0},{.91,.97,.91},c*.52);
 for(int k=0;k<8;k++){
  float off=(k-3.5)*.117;
  V board=c*(.83+.18*sinf(k*17+p.z));
  float h=.981+.002*sinf(k*18.7+p.x);
  plank({off,h,0},{.112,.033,.96},board);
  for(int j:{-1,1}){
   V nail=p+q.rotate(V{off,h+.016,j*.412f}*l);
   rod(nail,nail+up*.003,.0075,Iron,rust,10);
  }
  for(int side:{-1,1}){
   plank({off,.5,side*.466},{.114,.96,.04},board);
   plank({side*.466,.5,off},{.04,.96,.114},board);
  }
 }
 if(p.y<.1)footprint(p.x,p.z,l,l,a);
 for(int i:{-1,1}){
  for(int j:{-1,1}){
   plank({.445*i,.5,.5*j},{.1,1,.04},c*1.08);
   plank({0,.5+.44*i,.5*j},{.81,.1,.05},c*1.07);
   plank({.5*i,.5+.44*j,0},{.042,.1,.97},c*1.08);
  }
  for(int edge:{-1,1})for(float h:{.07f,.93f}){
   V v=p+q.rotate({.445*edge*l,h*l,.52*i*l});
   rod(v,v+q.rotate({0,0,.009*i}),.014,Iron,grey,6);
  }
  if(sinf(p.z+p.x*3+p.y)>.12)
   box(p+q.rotate({0,.5*l,.51*i*l}),{1.11*l,.093*l,.04*l},Wood,c*1.2,q*quat::axisAngle({0,0,1},.785*i));
  for(int j:{-1,1})plank({.5*i,.5,.38*j},{.035,.97,.079},c*1.1);
  if(sinf(p.z*3.1+p.y*2)>-.45){
   box(p+q.rotate({.492*i*l,.64*l,-.14*l}),{.01,.17*l,.275*l},Label,white,q);
   box(p+q.rotate({.491*i*l,.32*l,.11*l}),{.009,.12*l,.29*l},Stencil,white,q);
  }
 }
 if(p.y<1.7)solid(p.x,p.z,l*1.14,l*1.14);
}
void barrel(float x,float z,V c){
 V p{x,0,z};
 rod(p,p+up*.9,.297,Paint,c,96);
 for(float h:{.025f,.3f,.6f,.89f})rod(p+up*h,p+up*(h+.025),.308,Iron,grey,96);
 rod(p+up*.915,p+up*.92,.28,Paint,c,96);
 rod({x+.16,.92,z},{x+.16,.945,z},.041,Iron,grey,32);
 rod({x+.16,.945,z},{x+.16,.957,z},.033,Paint,steel,6);
 rod({x-.16,.92,z},{x-.16,.937,z},.024,Iron,rust,32);
 for(float h:{.045f,.292f,.592f,.873f}){
  rod(p+up*h,p+up*(h+.009),.297,Iron,rust,96,1.04);
  rod(p+up*(h+.009),p+up*(h+.018),.309,Iron,grey,96,.963);
 }
 rod(p+up*.63,p+up*.74,.299,Paint,{.77,.68,.5},96);
 footprint(x,z,.6,.6,0,true);solid(x,z,.56,.56);
}
float4 lamps[14]; int lampCount=0;
API float* fixtures(){return &lamps[0].x;}
int insideCount;
API int casters(){return insideCount;}
#include "scene.h"
int lighting=0;
float phases[4]={1,0,0,0};
float origin[4]={1,0,0,0},progress=1;
void choose(int i){
 if(i<0||i>3||i==lighting)return;
 lighting=i;progress=0;
 std::copy(phases,phases+4,origin);
}
API void mode(int i){choose(i);}
API int currentMode(){return lighting;}
API int init(){
 viewer=world.create();world.add<CameraPose>(viewer);
 MappingContext ctx{"hall"};
 auto bind=[&](const char* name,int code,Device d=Device::Keyboard){
  flow.defineAction({name,ValueType::Axis1D});ctx.bind(name,{d,code});
 };
 for(int i=0;i<4;i++)bind(("hour"+std::to_string(i)).c_str(),49+i);
 bind("forward",87);bind("back",83);bind("left",65);bind("right",68);bind("run",16);
 bind("pan",0,Device::MouseAxis);bind("tilt",1,Device::MouseAxis);
 flow.registerContext(ctx);flow.activateContext("hall");
 model.nodes.emplace_back();ProceduralMeshWriter writer(model,0,"Depot");mesh=&writer;
 writer.setMaterial(addProceduralMaterial(model,{"Warehouse"}));
 scene();writer.finish();mesh=nullptr;
 return model.indices.size();
}
API void key(int code,int down){flow.setControl({Device::Keyboard,code},down);}
API void mouse(float x,float y){flow.addDelta({Device::MouseAxis,0},x);flow.addDelta({Device::MouseAxis,1},y);}
API void cancel(){flow.cancelAll();flow.update(0);world.get<CameraPose>(viewer).velocity={};}
API void* verts(){return model.vertices.data();}
API void* inds(){return model.indices.data();}
API int bytes(){return model.vertices.size()*sizeof(ModelVertex);}
// Supply the original AIVERSE shader literals via Wasm. Local WebGL code
// only handles target encoding, depth routing and the reflection transform.
API const char* skyHelpers(){return physicalsky::helpers;}
API const char* skyBody(){return physicalsky::body;}
mat4 matrices[8];
void updateSky(V key){
 PhysicalSkySettings settings;
 settings.enabled=true;settings.moonPhase=.5;settings.moonTilt=0;
 settings.moonSize=3.4;settings.coverage=.405;settings.sunRadiance=17;
 settings=sanitizePhysicalSky(settings);
 float dark=phases[3];
 V sd=normalize(V{key.x*(1-2*dark),key.y*(1-2*dark),key.z*(1-2*dark)+sinf(dark*3.14159265f)});
 auto celestial=evaluatePhysicalSkyCelestial(settings,sd);
 auto row=[](V dir,float extra,float* out){
  out[0]=dir.x;out[1]=dir.y;out[2]=dir.z;out[3]=extra;
 };
 row(celestial.axisX,0,matrices[5].m);
 row(celestial.axisY,0,matrices[5].m+4);
 row(celestial.pole,0,matrices[5].m+8);
 row(celestial.moonDir,celestial.moonRadius,matrices[5].m+12);
 row(sd,settings.anisotropy,matrices[6].m);
 row({settings.rayleigh,settings.mie,settings.sunRadiance},0,matrices[6].m+4);
 row({settings.cloudBase,settings.cloudThickness,settings.cloudScale},settings.coverage,matrices[6].m+8);
 row({celestial.moonIllumination,settings.moonBrightness,dark},1,matrices[6].m+12);
}
API float* frame(float dt,float aspect){
 flow.update(dt);
 auto val=[](const char* a){auto s=flow.state(a);return s?s->value.x:0.f;};
 for(int i=0;i<4;i++)if(val(("hour"+std::to_string(i)).c_str()))choose(i);
 auto& cam=world.get<CameraPose>(viewer);
 cam.yaw+=val("pan")*.0021f;cam.pitch=std::clamp(cam.pitch-val("tilt")*.0021f,-1.48f,1.48f);
 V f{sinf(cam.yaw),0,-cosf(cam.yaw)},right=cross(f,up);
 V v=f*(val("forward")-val("back"))+right*(val("right")-val("left"));
 v=v*((val("run")?4.6f:2.35f)/std::max(1.f,length(v)));
 cam.velocity+=(v-cam.velocity)*(1-expf(-14*dt));
 for(int axis=0;axis<2;axis++){
  V p=cam.pos+(axis?V{0,0,cam.velocity.z}:V{cam.velocity.x,0,0})*dt;
  bool ok=fabs(p.x)<9.55&&fabs(p.z)<23.45;
  world.each<Solid>([&](Entity,Solid& s){if(fabs(p.x-s.x)<s.w&&fabs(p.z-s.z)<s.d)ok=false;});
  if(ok){cam.walk+=length(p-cam.pos)*3.85;cam.pos=p;}
 }
 V eye=cam.pos+up*(.018f*sinf(cam.walk));
 V dir=f*cosf(cam.pitch)+up*sinf(cam.pitch);
 mat4 proj=mat4::perspective(1.11f,aspect,.072f,7300,false);
 matrices[0]=proj*mat4::lookAt(eye,eye+dir,up);
 matrices[1]=matrices[0].inverse();
 V angles[]={{-1,.441,-.786},{-.72,1.14,.28},{1,.43,-.29},{1,.55,-.58}};
 progress=std::min(1.f,progress+dt/2.35f);
 float blend=progress*progress*(3-2*progress);
 V sun{};
 for(int i=0;i<4;i++){
  phases[i]=origin[i]*(1-blend)+(i==lighting?blend:0.f);
  matrices[4].m[8+i]=phases[i];
  sun+=normalize(angles[i])*phases[i];
 }
 matrices[4].m[12]=progress;
 sun=normalize(sun);updateSky(sun);
 matrices[2]=mat4::ortho(-31,31,-25,25,1,120,false)*mat4::lookAt(sun*60,{0,0,0},up);
 mat4 mirror;mirror.m[5]=-1;
 matrices[3]=matrices[0]*mirror;matrices[7]=mirror*matrices[1];
 matrices[4].m[0]=eye.x;matrices[4].m[1]=eye.y;matrices[4].m[2]=eye.z;
 matrices[4].m[4]=sun.x;matrices[4].m[5]=sun.y;matrices[4].m[6]=sun.z;
 return matrices[0].m;
}
