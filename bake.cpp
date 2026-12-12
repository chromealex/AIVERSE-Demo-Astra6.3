#include "hall.cpp"
#include "engine/render/GiGpuBvh.h"
#include <thread>
#include <fstream>
#include <iostream>
using BVH=GiGpuBvh;
std::vector<BVH> trees;
struct Patch{
 int index,x,y,w,h;
 V a,u,v,n;
};
std::vector<Patch> patches;
constexpr int width=2048;
struct Pixel{uint8_t r,g,b,a;};
Pixel pixels[width*width];
V sunDir=normalize({-1,.441,-.786});
float4 point(V a){return {a.x,a.y,a.z,0};}
void construct(){
 std::vector<GiGpuBvhTri> packed;
 auto flush=[&]{
  std::vector<uint32_t> order;
  trees.push_back(BVH::fromPackedTrianglesWithSourceOrder(std::move(packed),order));
  packed.clear();
 };
 for(int i=0;i<model.indices.size();i+=3){
  auto& v=model.vertices[model.indices[i]];
  auto a=v.pos,b=model.vertices[model.indices[i+1]].pos,c=model.vertices[model.indices[i+2]].pos;
  int m=v.tangent.w;
  if(m>=City||m==Glass||m==Label||m==Stencil||m==Paper)continue;
  if(length(cross(b-a,c-a))<.0028)continue;
  V tint={v.tangent.x,v.tangent.y,v.tangent.z};
  V diffuse=tint*(m==Wood?.19:m==Brick?.2:m==Floor?.26:.17);
  packed.push_back({point(a),point(b),point(c),point(diffuse)});
  if(packed.size()==65536)flush();
 }
 if(packed.size())flush();
 std::cerr<<model.vertices.size()<<" vertices, "<<trees.size()<<" BVH, "<<trees.front().triangles.size()<<" first batch\n";
}
void pack(){
 world.each<Part>([](Entity,Part& obj){
  if(obj.count!=24)return;
  for(unsigned i=obj.start;i<obj.start+24;i+=4){
   auto& v=model.vertices[i];auto m=int(v.tangent.w);
   if(m>=City||m==Glass||m==Label||m==Stencil||m==Debris||m==Paper)continue;
   V u=model.vertices[i+1].pos-v.pos,w=model.vertices[i+3].pos-v.pos;
   if(length(u)*length(w)<.0025)continue;
   float density=m==Floor?10:m==Wood?12:m==Brick?8:6;
   auto dimension=[&](V axis){return std::max(2,1+int(length(axis)*density));};
   patches.push_back({int(i),0,0,dimension(u),dimension(w),v.pos,u,w,v.nrm});
  }
 });
 std::stable_sort(patches.begin(),patches.end(),[](auto&a,auto&b){return a.h>b.h;});
 std::vector<uint16_t> uv(model.vertices.size()*2);
 int x=1,y=1,next=1,total=0;
 for(auto& f:patches){
  if(x+f.w>=width){x=1;y=next;}
  if(y+f.h>=width)throw std::runtime_error("atlas full");
  f.x=x;f.y=y;
  for(int k=0;k<4;k++){
   uv[2*(f.index+k)]=x+((k==1||k==2)?f.w-1:0);
   uv[2*(f.index+k)+1]=y+(k>=2?f.h-1:0);
  }
  x+=f.w+1;next=std::max(next,y+f.h+1);total+=f.w*f.h;
 }
 std::cerr<<total<<" light samples, atlas rows "<<next<<"\n";
 std::ofstream("web/assets/uv.bin",std::ios::binary).write((char*)uv.data(),uv.size()*2);
}
BVH::RayHit ray(V p,V d,float limit){
 BVH::RayHit hit{};hit.distance=limit;
 for(auto& t:trees){auto a=t.trace(p,d,hit.distance);if(a.distance<hit.distance)hit=a;}
 return hit;
}
Pixel integrate(V p,V n,float offset,int samples){
 V u=normalize(cross(n,fabsf(n.y)>.9?V{1,0,0}:up)),v=cross(n,u);
 float visible=0;V energy{};
 for(int i=0;i<samples;i++){
  float r=(i+.5f)/samples,a=2.39996323f*i+offset;
  V d=n*sqrtf(1-r)+(u*cosf(a)+v*sinf(a))*sqrtf(r);
  auto hit=ray(p,d,65);
  visible+=std::min(1.f,hit.distance*1.35f);
  if(hit.distance>=65){
   energy+=d.x<0?V{1.15,1.23,1.35}:V{.59,.78,1.12};
  }else{
   V q=p+d*hit.distance;
   float nl=dot(hit.normal,sunDir);
   if(nl>0&&ray(q+hit.normal*.007,sunDir,55).distance>=55)
    energy+=V{hit.albedo.x,hit.albedo.y*.74,hit.albedo.z*.43}*(nl*4.8f);
   energy+=hit.albedo*(.52f*std::min(1.f,hit.distance));
  }
 }
 auto encode=[&](float a){return uint8_t(255*std::min(1.f,sqrtf(a/samples)));};
 return {encode(energy.x),encode(energy.y),encode(energy.z),encode(visible)};
}
#include "trace.h"
int main(int argc,char** argv){
 init();exportReflectionTree();if(argc>1)return 0;construct();pack();
 std::atomic<int> row=0;
 struct Task{Patch* patch;int j;};
 std::vector<Task> tasks;
 for(auto& f:patches)for(int j=0;j<f.h;j++)tasks.push_back({&f,j});
 auto work=[&]{
  for(int k;(k=row++)<tasks.size();){
   auto [ptr,j]=tasks[k];auto& f=*ptr;
   for(int i=0;i<f.w;i++){
    auto index=(f.y+j)*width+f.x+i;
    auto frac=[](int x,int w){return (x+.09f)/(w-.82f);};
    V p=f.a+f.u*frac(i,f.w)+f.v*frac(j,f.h)+f.n*.004;
    if(p.y<0||fabsf(p.x)>10.12||fabsf(p.z)>24.1||p.y>11.5-.195*fabsf(p.x))continue;
    pixels[index]=integrate(p,f.n,(index*2654435761u>>18)*.0003835f,64);
   }
  }
 };
 std::vector<std::thread> threads;
 for(int i=0;i<8;i++)threads.emplace_back(work);
 for(auto& t:threads)t.join();
 std::ofstream("lightmap.raw",std::ios::binary).write((char*)pixels,sizeof(pixels));
}
