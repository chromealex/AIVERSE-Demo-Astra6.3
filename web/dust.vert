uniform mat4 vp,light;
uniform highp sampler2DShadow shadow;
uniform float time;
out float glow;
float rand(float k){return fract(sin(k*41.324)*4717.191);}
void main(){
 float i=float(gl_VertexID);
 vec3 p=vec3(rand(i+77.)*19.-9.5,rand(i+8.)*8.,rand(i+2.)*48.-24.);
 p+=vec3(.18*sin(.41*time+i),.13*cos(.53*time+3.*i),.24*sin(.24*time+2.*i));
 gl_Position=vp*vec4(p,1.);
 vec3 tc=(light*vec4(p,1.)).xyz*.5+.5;
 float d=gl_Position.w;
 glow=texture(shadow,tc)*smoothstep(.2,.8,d)*(1.-smoothstep(3.,11.,d))*(.16+.38*rand(i+4.));
 gl_PointSize=clamp(5./max(.1,d),1.2,6.);
}
