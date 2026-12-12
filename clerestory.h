// Segmental brick arches and radial steel glazing bars.
void fanlight(int side,float middle){
 constexpr int slices=24;
 float x=side*10.15f;
 constexpr float base=6.06f,top=8.98f;
 auto point=[&](int i,float radius,float depth){
  float t=i*3.14159265f/slices;
  return V{depth,base+radius*sinf(t),middle+radius*cosf(t)};
 };
 auto face=[](V a,V b,V c,V d,V normal,int mat,V color){
  unsigned first=model.vertices.size();
  for(auto pt:{a,b,c,d}){
   ModelVertex v{};v.pos=pt;v.nrm=normal;v.tangent={color.x,color.y,color.z,float(mat)};
   v.uv={(pt.z-a.z)*.2f+.5f,(pt.y-6.06f)*.38f+.08f};
   model.vertices.push_back(v);
  }
  model.indices.insert(model.indices.end(),{first,first+1,first+2,first,first+2,first+3});
  world.add<Part>(world.create(),Part{first,4});
 };
 for(int i=0;i<slices;i++){
  V a=point(i,2.38,x-side*.175),b=point(i+1,2.38,x-side*.175);
  face(a,b,{b.x,top,b.z},{a.x,top,a.z},{-side,0,0},Brick,grey);
  face(a,b,b+V{side*.35,0,0},a+V{side*.35,0,0},normalize(V{a.x,base,middle}-(a+b)*.5),Cement,grey);
  face(point(i,2.38,side*9.967),point(i+1,2.38,side*9.967),{side*9.967,base,middle},{side*9.967,base,middle},{-side,0,0},Glass,white*.86f);
  for(float radius:{.66f,2.34f})rod(point(i,radius,side*9.89),point(i+1,radius,side*9.89),radius<1?.036:.063,Iron,steel,6);
  if(i%3==0)rod({side*9.89,base,middle},point(i,2.36,side*9.89),.026,Iron,steel,6);
  face(point(i,2.4,side*9.946),point(i+1,2.4,side*9.946),point(i+1,2.56,side*9.946),point(i,2.56,side*9.946),{-side,0,0},Cement,grey*(i%2?.74:.81));
 }
 for(int j:{-1,1})box({x,7.53,middle+j*2.7},{.35,2.92,.64},Brick,grey);
}
