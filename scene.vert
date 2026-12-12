layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 paint;
layout(location=4) in vec2 lightUV;
out vec2 bakedUV;
uniform mat4 vp;
uniform int pass;
out vec3 p,n,tint;
out vec2 st;
flat out int id;
void main(){
 bakedUV=(lightUV+.5)/2048.;p=position;n=normal;tint=paint.rgb;id=int(paint.w);st=uv;
 gl_Position=vp*vec4(p,1.);
 if((pass==0&&(id==6||id==0||(id>=14&&id<19)))||(pass==1&&id==0))gl_Position=vec4(0,0,2,1);
}
