in vec2 uv;
uniform sampler2D imageTex;
uniform vec2 size;
out vec4 color;
float luma(vec3 x){return dot(x,vec3(.299,.587,.114));}
void main(){
 vec2 d=1./size;
 vec3 c=texture(imageTex,uv).rgb;
 float tl=luma(texture(imageTex,uv-d).rgb),tr=luma(texture(imageTex,uv+vec2(d.x,-d.y)).rgb);
 float bl=luma(texture(imageTex,uv+vec2(-d.x,d.y)).rgb),br=luma(texture(imageTex,uv+d).rgb);
 float lo=min(luma(c),min(min(tl,tr),min(bl,br))),hi=max(luma(c),max(max(tl,tr),max(bl,br)));
 if(hi-lo<.08){color=vec4(c,1);return;}
 vec2 dir=vec2(bl+br-tl-tr,tl+bl-tr-br);
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.04),-5.,5.)*d;
 vec3 a=.5*(texture(imageTex,uv+dir/6.).rgb+texture(imageTex,uv-dir/6.).rgb);
 vec3 b=.5*a+.25*(texture(imageTex,uv+dir*.5).rgb+texture(imageTex,uv-dir*.5).rgb);
 color=vec4(mix(c,luma(b)<lo||luma(b)>hi?a:b,.74),1);
}
