#include "terrain.h"
#include "rubble.h"
void breach(){
 auto state=rng;
 // Continuous stepped brickwork. Only the exposed step receives a cap.
 constexpr float pitch=3.15f/32;
 for(int s:{-1,1}){
  float prev=0;
  auto start=uint32_t(model.vertices.size());
  for(int i=0;i<97;i++){
   float y=i*pitch,top=y+pitch;
   float len=std::max(.31f,float(1.34-.18*y+.37*sinf(i*.14+s)+rnd()*.32+std::max(0.f,y-7)*1.25));
   if(y<.32)len+=1.2;
   len=(floorf(len/.30625f)+.5f*(i%2))*.30625f;
   float z=6+s*(6-len),back=6+s*6;
   auto face=[&](V a,V b,V c,V d,V n,int mat){
    for(auto pt:{a,b,c,d}){
     ModelVertex v{};v.pos=pt;v.nrm=n;v.tangent={.94,.92,.89,float(mat)};
     if(mat==Debris)v.tangent={.59,.333,.217,float(mat)};
     model.vertices.push_back(v);
    }
    unsigned k=model.vertices.size()-4;
    model.indices.insert(model.indices.end(),{k,k+1,k+2,k,k+2,k+3});
   };
   for(float x:{9.975f,10.325f})
    face({x,y,back},{x,y,z},{x,top,z},{x,top,back},{x<10?-1.f:1.f,0,0},Brick);
   face({9.975,y,z},{10.325,y,z},{10.325,top,z},{9.975,top,z},{0,0,-s},Debris);
   if(i&&prev!=z)
    face({9.975,y,z},{10.325,y,z},{10.325,y,prev},{9.975,y,prev},{0,(prev-z)*s>0?-1:1,0},Debris);
   prev=z;
  }
  world.add<Part>(world.create(),Part{start,unsigned(model.vertices.size()-start)});
 }
 rubble();
 box({9.78,.41,7.53},{.61,.52,5.23},Cement,grey,turn(.25)*quat::axisAngle({1,0,0},.14));
 wire({9.37,8.48,.21},{9.37,8.93,11.78},1.6);
 for(int j=0;j<7;j++)rod({9.86,9.52,2+j*1.14},{9.68,7.05+1.9*rnd(),2+j*1.2},.025,Iron,rust);
 solid(9.26,6,1.6,11.5);
 rng=state;
}
// Uneven forks, secondary leaders, broken twig tips.
void branch(V base,V dir,float radius,int order){
 V next=base+dir;
 rod(base,next,radius,Yard,V{.29,.237,.18}*(.63+.48*rnd()),radius>.07?8:4,.64);
 if(order<=0)return;
 float spin=6.28*rnd();
 int count=order>2?3:2;
 for(int k=0;k<count;k++){
  float yaw=spin+k*2.39f,spread=k?.58f+.54f*rnd():.23f;
  V d=normalize(normalize(dir)+V{cosf(yaw)*spread,.22f-rnd()*.41f,sinf(yaw)*spread});
  branch(k?next-dir*(rnd()*.43f):next,d*(length(dir)*(.53+.33*rnd())),radius*(k?.51f:.71f),order-1);
 }
}
void district(){
 terrain();skyline();
 for(int s:{1}){
  for(int k=-4;k<=5;k++){
   float z=15*k;
   rod({27*s,-.4,z},{27*s,7.45,z},.128,Yard,steel,14,.62);
   box({27*s,6.98,z},{.16,.14,3.8},Yard,steel,turn(.78));
   for(int j=-1;j<2;j++){
    float a=27*s+j*.95;
    rod({a,7,z+j*.95},{a,7.39,z+j*.95},.094,Yard,grey);
    if(k<5)wire({a,7.39,z+j*.95},{a,7.39,z+15+j*.95},.84+.17*j);
   }
  }
 }
 for(int i=0;i<54;i++){
  float x=i<8?13+rnd()*5:29+rnd()*55,z=i<8?i*6-18:rnd()*146-73;
  if(x<19&&fabsf(z-6)<3)continue;
  float h=1.1+1.86*rnd();
  branch({x,ridge(x,z)-.13,z},{rnd()*.63-.32,h,rnd()*.69-.33},h*.072,5);
 }
 for(int i=0;i<210;i++){
  float x=i<76?11.2+rnd()*7:28+rnd()*40,z=i<76?rnd()*53-25:rnd()*120-60;
  if(x<20&&fabsf(z-6)<2)continue;
  V center{x,ridge(x,z)-.08,z};
  for(int k=0;k<6;k++)branch(center,{rnd()-.5,.19+.39*rnd(),rnd()-.5},.022,2);
 }
}
