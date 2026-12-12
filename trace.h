// Stream a reduced copy of the scene hierarchy for live glossy rays.
// Each internal node points past both of its subtrees, so GLSL needs no stack.
void exportReflectionTree(){
 std::vector<GiGpuBvhTri> packed;
 for(int i=0;i<model.indices.size();i+=3){
  auto& v=model.vertices[model.indices[i]];
  int m=v.tangent.w;
  auto a=v.pos,b=model.vertices[model.indices[i+1]].pos,c=model.vertices[model.indices[i+2]].pos;
  if(m>=City||m==Floor||length(cross(b-a,c-a))<.32f)continue;
  V tint={v.tangent.x,v.tangent.y,v.tangent.z};
  auto material=point(tint);material.w=m;
  packed.push_back({point(a),point(b),point(c),material});
 }
 std::vector<uint32_t> order;
 auto tree=BVH::fromPackedTrianglesWithSourceOrder(std::move(packed),order);
 std::vector<float4> buffer;
 auto visit=[&](auto&& self,int i)->void{
  auto& node=tree.nodes[i];auto head=buffer.size();
  buffer.push_back(node.lo);buffer.push_back(node.hi);
  buffer[head+1].w=node.meta[3];
  if(node.meta[3]){
   for(unsigned k=0;k<node.meta[3];k++){
    auto t=tree.triangles[node.meta[2]+k];
    buffer.insert(buffer.end(),{t.a,t.b,t.c,t.albedo});
   }
  }else{
   self(self,node.meta[0]);
   if(node.meta[1]!=UINT32_MAX)self(self,node.meta[1]);
  }
  buffer[head].w=buffer.size();
 };
 visit(visit,0);
 buffer.resize((buffer.size()+1023)/1024*1024);
 std::cerr<<tree.triangles.size()<<" specular triangles\n";
 std::ofstream("web/assets/trace.bin",std::ios::binary).write((char*)buffer.data(),buffer.size()*16);
}
