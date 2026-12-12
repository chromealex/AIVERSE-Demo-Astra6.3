#include "clerestory.h"
void pallet(V p,float a){
 quat q=turn(a);
 auto board=[&](V off,V dim,float tone){box(p+q.rotate(off),dim,Wood,V{.84,.85,.82}*tone,q);};
 for(int i=-1;i<=1;i++){
  board({i*.55,.018,0},{.126,.036,1},.85);
  for(int j=-1;j<=1;j++)board({i*.55,.079,j*.42},{.125,.09,.13},.69);
 }
 for(int i=-3;i<=3;i++)board({0,.14,i*.145},{1.25,.04,.113},.9+.15*cosf(i*19));
 if(p.y<.1){footprint(p.x,p.z,1.22,1,a);solid(p.x,p.z,1.3,1);}
}
#include "district.h"
void scene(){
 box({0,-.11,0},{21,.22,49},Floor,white);
 for(int s:{-1,1}){
  float x=s*10.15;
  auto wall=[&](float z,float len){
   box({x,1.08,z},{.35,2.16,len},Brick,white);
   box({x,9.275,z},{.35,.59,len},Brick,grey);
   box({s*9.94,2.13,z},{.42,.16,len},Cement,grey);
  };
  if(s<0)wall(0,48);else{wall(-12,24);wall(18,12);breach();}
  for(int z=-24;z<=24;z+=6){
   if(s==1&&z==6)continue;
   box({x,4.8,z},{.4,5.4,1.22},Brick,white);
   box({s*9.62,4.8,z},{.44,9.6,.6},Cement,grey);
   if(z==24)break;
   if(s==1&&z==0)continue;
   fanlight(s,z+3);
   for(int k=0;k<=8;k++){
    box({s*9.926,4.11,z+.65+.5875*k},{.1,3.94,k%4?.041:.09});
    if(k<8)for(int j=0;j<8;j++){
     if(rnd()<.075)continue;
     if(j>=6){rnd();continue;}
     box({s*9.969,2.485+.65*j,z+.944+.5875*k},{.014,.615,.563},Glass,white*(.44+rnd()*.56));
    }
   }
   for(int j=0;j<=6;j++)box({s*9.899,2.16+j*.65,z+3},{.12,j%4?.042:.1,4.86});
  }
  // Loading doors and clerestory
  float z=s*24.16;
  for(int i:{-1,1})box({i*6.45,3.35,z},{7.1,6.7,.34},Brick,white);
  box({0,5.88,z},{5.8,1.64,.34},Cement,grey);
  box({0,10.36,z},{20.5,2.45,.34},Brick,grey);
  for(int j=-10;j<=10;j++){
   box({j,7.92,z-s*.064},{.07,2.5,.15});
   if(j<10)box({j+.5,7.92,z},{.99,2.46,.04},Glass,white*(.55+rnd()*.42));
  }
  for(int j=0;j<=4;j++)box({0,6.7+j*.61,z-s*.096},{20,.06,.12});
  for(int i:{-1,1}){
   box({1.45*i,2.5,s*23.94},{2.92,5.1,.16},Paint,{.32,.52,.52});
   for(int k=0;k<15;k++)box({i*(.1+.19*k),2.5,s*23.83},{.047,5,.06},Iron,grey);
   for(int h:{0,2,4,5})box({i*1.45,h,s*23.79},{2.9,.13,.09});
  }
  box({0,5.86,s*23.94},{4.8,1.17,.08},Sign,white);
  // Pitched corrugated roof
  box({5*s,10.52,0},{10.4,.15,49},Paint,steel,quat::axisAngle({0,0,1},-.195*s));
  for(int k=0;k<22;k++)box({s*(.24+.46*k),11.37-k*.092,0},{.11,.16,48},Iron,grey);
  box({6*s,7.65,0},{.25,.48,48},Iron,rust);
  box({6*s,7.88,0},{.52,.08,48});
  for(int j=0;j<4;j++){
   float y=1.1+j*.235;
   rod({s*9.31,y,-24},{s*9.31,y,s==1?.85:24},.093,Iron,j==2?rust:grey,32);
   if(s==1){
    rod({9.31,y,11.44},{9.31,y,24},.093,Iron,rust,32);
    rod({9.31,y,.85},{9.1,y-.43-j*.14,1.8+j*.23},.093,Iron,rust,32);
   }
   for(int k=-22;k<24;k+=3)if(s<0||k<1||k>11)rod({s*9.31,y,k},{s*9.31,y,k+.1},.117);
  }
  solid(9.4*s,0,.49,48);
 }
 for(int z=-18;z<=18;z+=6){
  for(int i:{-1,1}){
   float x=i*6;
   footprint(x,z,.8,.89);solid(x,z,.86,.92);
   box({x,.46,z},{.8,.92,.89},Cement,grey);
   box({x,4.95,z},{.12,8.15,.42},Iron,rust);
   for(int j:{-1,1})box({x,4.95,z+j*.22},{.47,8.25,.064},Iron,steel);
   for(float h:{1.f,4.6f,7.3f,8.8f})box({x,h,z},{.49,.18,.54},Paint,h==1?ochre:steel);
   for(int k=0;k<5;k++)box({x,1.36+k*.24,z},{.49,.108,.54},Yellow,ochre);
   rod({x,6.8,z},{x-i*1.7,8.91,z},.093);
   if(z<18)wire({x,7.34,z},{x,7.34,z+6},.32+rnd()*1.64);
  }
  box({0,8.91,z},{20,.19,.28});
  for(int k=-10;k<10;k++){
   float h=11.26-.2*abs(k);
   rod({k,8.98,z},{k,h,z},.056);
   rod({k,8.98,z},{k+(k<0?1:-1),h+.16,z},.069,Iron,rust,6);
  }
  for(int i:{-1,1}){
   float x=i*3.65,y=6.9+rnd()*.85;
   rod({x,y,z},{x,8.9,z},.023);
   rod({x,y,z},{x,y-.25,z},.104,Iron,steel,20,3.5);
   bool on=rnd()<.23;
   lamps[lampCount++]={x,y-.28f,float(z),on?1.f:0.f};
   rod({x,y-.25,z},{x,y-.28,z},.32,Bulb,on?V{1,.66,.28}:V{.07,.08,.08},20);
  }
 }
 // Riveted overhead travelling crane, suspended block and hook
 for(int i:{-1,1}){
  float z=-4+i*.84;
  box({0,8.27,z},{12.7,.73,.34},Yellow,ochre);
  for(int j:{-1,1})box({0,8.27+j*.35,z},{12.8,.072,.46});
  for(int k=-6;k<=6;k++)box({k,8.27,z},{.08,.7,.41},Iron,rust);
  box({-2.65,7.85,z},{1.6,.28,.54});
  rod({-2.65,7.92,z},{-2.65,4.3,-4+i*.16},.029);
 }
 box({-2.65,4.27,-4},{.55,.62,.43},Yellow,ochre);
 V prev{-2.65,4,-4};
 for(int i=0;i<15;i++){
  float a=i*.34;V pt{-2.65+.19*sinf(a),3.76+.195*cosf(a),-4};
  rod(prev,pt,.052);prev=pt;
 }
 for(int i:{-1,1})for(int z=-20;z<23;z+=6){
  if(rnd()<.22||(i==1&&z==4))continue;
  float x=i*(rnd()<.55?7.62:4.47);
  for(int j=0;j<2;j++){
   float a=rnd()*.32-.16;
   float h=(z==-8||z==4||z==16)?1.14:1.4;
   if((z==10&&i==1)||(z==-14&&i==-1)||(z==4&&i==1)){
    for(int k=0;k<(j?3:7);k++)pallet({x,.16*k,z+1.75*j},a+.075*sinf(k));
   }else{
    int layers=(j||z==-2)?1:2;
    for(int k=0;k<layers;k++)crate({x,h*k,z+1.75*j},a+k*.058,h);
   }
  }
  barrel(x-i*1.55,z+.44,{.59,.22,.11});
  barrel(x-i*1.56,z-.32,{.14,.36,.4});
 }
 for(int i=0;i<4;i++)crate({-1.6+i%2*1.6,0,-15+i/2*1.78},rnd()*.5,1.5);
 crate({0,1.5,-15},.1,1.45);
 // Discarded power leads and loose ties
 for(int j=0;j<3;j++){
  V prev;
  for(int k=0;k<=92;k++){
   float t=k/92.f,u=15*t+j*.3;
   V cur{3.4-j*4+1.31*cosf(u)-2*t,.026+.012*sinf(t*55),9.2-j*9+.86*sinf(u)-3*t};
   if(k)rod(prev,cur,.021,Iron,steel*.32,6);
   prev=cur;
  }
 }
 for(int i=0;i<70;i++){
  float x=rnd()*16-8,z=rnd()*44-22;
  if(fabs(x)>3)box({x,.032,z},{.16,.06,.5+rnd()*1.3},Wood,grey,turn(rnd()*6));
  for(int j=0;j<15;j++){
   float l=.027+.18*powf(rnd(),3);
   box({x+rnd()*1.8,.011,z+rnd()*2},{l,l*.29,l*.67},Debris,rnd()<.5?rust:grey,turn(rnd()*6)*quat::axisAngle({1,0,0},rnd()*.5));
  }
  if(i%3==0)box({x,.008,z},{.22,.004,.3},Paper,white,turn(rnd()*6));
 }
 insideCount=model.indices.size();
 district();
}
