float ridge(float x,float z){
 float d=hypotf(x,z),blend=std::clamp((d-47)/145,0.f,1.f);
 float waves=4*sinf(x*.013+z*.007)+6*cosf(z*.021+x*.002)+4*sinf(z*.036-x*.008)+1.4*sinf(.079*x+.044*z);
 float plain=std::clamp((fabsf(x)-1150)/620,0.f,1.f);
 float hills=std::clamp((d-2450)/920,0.f,1.f);
 return -.33+blend*(1+.008f*d+plain*85+waves*(.42+.45*plain)+hills*(112+63*sinf(z*.004+x*.005)+waves*3));
}
void terrain(){
 auto base=uint32_t(model.vertices.size());
 constexpr int count=220;
 auto axis=[](int i){float t=(i-count/2)/float(count/2);return t*(170+4620*t*t);};
 for(int j=0;j<=count;j++)for(int i=0;i<=count;i++){
  float x=axis(i),z=axis(j);
  ModelVertex v{};v.pos={x,ridge(x,z),z};
  v.nrm=normalize({ridge(x-1,z)-ridge(x+1,z),2,ridge(x,z-1)-ridge(x,z+1)});
  v.tangent={.38,.33,.23,float(Land)};
  model.vertices.push_back(v);
  if(i&&j){
   auto k=uint32_t(model.vertices.size()-1);
   model.indices.insert(model.indices.end(),{k-count-2,k-1,k,k-count-2,k,k-count-1});
  }
 }
 world.add<Part>(world.create(),Part{base,unsigned(model.vertices.size()-base)});
}
void skyline(){
 for(int i=0;i<460;i++){
  float x=1800+rnd()*640,z=rnd()*2870-1730,y=ridge(x,z);
  float core=expf(-powf((z+460)/294,2));
  float h=(12+powf(rnd(),2)*(34+94*core));
  if(i%39==0)h*=1.6;
  V tint=V{.4,.43,.48}*(.51+.65*rnd());
  float w=15+24*rnd(),d=14+29*rnd();
  box({x,y+h*.5-5,z},{w,h+8,d},City,tint);
  if(i%3==0)box({x,y+h,z},{w*.68,9,d*.77},City,tint*.74);
  if(i%7==0)rod({x,y+h,z},{x,y+h+18,z},1.26,City,steel,6);
 }
}
