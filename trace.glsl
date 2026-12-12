uniform highp sampler2D tree;
vec4 recordAt(int i){return texelFetch(tree,ivec2(i&1023,i>>10),0);}
vec4 glossyRay(vec3 from,vec3 direction){
 vec3 invDir=1./(direction+vec3(.0000001));
 float nearest=39.;
 int cursor=0,end=int(recordAt(0).w);
 vec4 result=vec4(0);
 for(int iteration=0;iteration<384;iteration++){
  if(cursor>=end)break;
  vec4 a=recordAt(cursor),b=recordAt(cursor+1);
  vec3 t0=(a.xyz-from)*invDir,t1=(b.xyz-from)*invDir;
  vec3 lo=min(t0,t1),hi=max(t0,t1);
  if(max(max(lo.x,lo.y),max(lo.z,.002))>min(min(hi.x,hi.y),min(hi.z,nearest))){
   cursor=int(a.w);continue;
  }
  cursor+=2;
  for(int j=0;j<int(b.w);j++){
   vec3 v=recordAt(cursor).xyz;
   vec3 e=recordAt(cursor+1).xyz-v,f=recordAt(cursor+2).xyz-v;
   vec3 h=cross(direction,f),s=from-v,q=cross(s,e);
   float det=dot(e,h);
   vec3 uvt=vec3(dot(s,h),dot(direction,q),dot(f,q))/det;
   if(abs(det)>1e-7&&min(uvt.x,uvt.y)>=0.&&uvt.x+uvt.y<=1.&&uvt.z>.005&&uvt.z<nearest){
    nearest=uvt.z;
    vec4 mat=recordAt(cursor+3);
    result=vec4(mat.rgb*(mat.a==6.?1.38:.125),1.);
   }
   cursor+=4;
  }
 }
 return result;
}
