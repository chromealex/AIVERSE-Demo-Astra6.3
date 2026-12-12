// A broken masonry fragment, with an irregular clipped footprint and two
// separate bevel bands. Preserve planar faces, including the fracture planes.
void facet(V a,V b,V c,V tint){
 const auto first=uint32_t(model.vertices.size());
 V n=normalize(cross(b-a,c-a));
 for(V point:{a,b,c}){
  ModelVertex v{};v.pos=point;v.nrm=n;v.tangent={tint.x,tint.y,tint.z,float(Debris)};
  model.vertices.push_back(v);
 }
 model.indices.insert(model.indices.end(),{first,first+1,first+2});
}
float grade(float x,float z){
 float d=(x-10.14f)*(1.26f+.18f*sinf(z*5.4f)+.11f*sinf(z*17.6f));
 float h=(.21f+.24f*fabsf(z-6)/6+.07f*sinf(z*3.8f)+.041f*cosf(x*5.7f+z*2));
 return std::max(x<10.49f?.0f:-.33f,h*(1-d*d)-.013f);
}
void fragment(V center,float size,bool clay){
 unsigned start=model.vertices.size();
 float a=size*.5,b=size*(clay?.25f:.42f),h=size*(.12f+.095f*rnd());
 quat spin=turn(rnd()*6.28)*quat::axisAngle({1,0,0},rnd()*1.34-.67);
 V color=(clay?V{.69,.363,.258}:V{.657,.608,.54})*(.68+.39*rnd());
 V points[4][8];
 float bottom=0;
 for(int k=0;k<8;k++){
  int corner=k/2;
  float x=corner==0||corner==3?-a:a,z=corner<2?-b:b;
  float cut=.045f+powf(rnd(),2)*(clay?.78f:1.04f);
  if((k+corner)%2)x*=1-cut;else z*=1-cut;
  for(int ring=0;ring<4;ring++){
   float shrink=ring==0||ring==3?.97-rnd()*.26:.92+.11*rnd();
   V p=spin.rotate({x*shrink,h*(ring==0?-1:ring==1?-.77:ring==2?.59+rnd()*.22:1.-rnd()*.12),z*shrink});
   bottom=std::min(bottom,p.y);points[ring][k]=p;
  }
 }
 if(size>.085f&&center.x<9.5)footprint(center.x,center.z,size*.51,size*.44,0,true);
 center.y-=bottom*.69f;
 for(int k=0;k<8;k++){
  int j=(k+1)%8;
  for(int r=0;r<3;r++){
   V a=center+points[r][k],b=center+points[r][j],c=center+points[r+1][j],d=center+points[r+1][k];
   V tint=color*(r==1?1.f:1.08f);
   facet(a,d,c,tint);facet(a,c,b,tint);
  }
  facet(center+spin.rotate({0,h,0}),center+points[3][j],center+points[3][k],color);
  facet(center-spin.rotate({0,h,0}),center+points[0][k],center+points[0][j],color);
 }
 if(clay&&size>.134f&&rnd()<.63){
  V basisX=spin.rotate({1,0,0}),basisZ=spin.rotate({0,0,1}),Y=spin.rotate(up);
  for(unsigned i=start;i<model.vertices.size();i++){
   auto& v=model.vertices[i];auto d=v.pos-center;
   v.uv={dot(d,basisX)/size+.5f,dot(d,basisZ)/size+.25f};
   if(dot(v.nrm,Y)>.86)v.tangent.w=20;
   else if(fabsf(dot(v.nrm,basisZ))>.8)v.tangent.w=21;
  }
 }
 world.add<Part>(world.create(),Part{start,unsigned(model.vertices.size()-start)});
}
void rubble(){
 auto start=model.vertices.size();
 auto ground=[](float x,float z){return V{x,grade(x,z)-.009f,z};};
 for(int i=0;i<20;i++)for(int j=0;j<90;j++){
  float x=8.94+i*.12,z=j*.134;
  V a=ground(x,z),b=ground(x+.12,z),c=ground(x+.12,z+.134),d=ground(x,z+.134);
  V tint{.32,.259,.214};
  facet(a,d,b,tint);facet(b,d,c,tint);
  for(int k=1;k<=6;k++)model.vertices[model.vertices.size()-k].tangent.w=19;
 }
 world.add<Part>(world.create(),Part{unsigned(start),unsigned(model.vertices.size()-start)});
 for(int i=0;i<2160;i++){
  float x=10.03+(rnd()+rnd()-1)*1.87,z=.15+11.7*rnd(),size=.025+.237*powf(rnd(),2.1);
  fragment({x,grade(x,z),z},size,rnd()>.52);
 }
}
