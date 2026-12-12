uniform mat4 vp;
uniform float time;
uniform vec3 eye;
out vec3 blade;
float rnd(uint x){
 x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;
 return float(x)/4294967296.;
}
void main(){
 uint i=uint(gl_InstanceID),tuft=i/13u;
 float x=10.4+rnd(tuft+3u)*8.55,z=29.*rnd(tuft+796u)-9.;
 if(i>97000u){x=26.+rnd(tuft+91u)*19.;z=rnd(tuft+1u)*68.-36.;}
 float a=6.28*rnd(i+711u);
 vec2 axis=vec2(cos(a),sin(a));
 vec2 root=vec2(x,z)+axis*rnd(i+11u)*.157;
 float patchiness=.58+.24*sin(.72*x+z*2.15)+.15*sin(z*3.1-x*3.74);
 float dry=rnd(tuft+2693u);
 float h=(.38+patchiness)*(.23+.82*rnd(i+21u));
 if(x<20.)h*=smoothstep(1.37,2.52,abs(root.y-6.1)+.26*dry);
 float t=float(gl_VertexID/2)/3.;
 float side=(float(gl_VertexID%2)-.5)*(.012+.024*rnd(i+67u))*(1.-t*.96);
 vec2 normal=normalize(eye.xz-root);
 vec2 wind=vec2(.069+.036*sin(x*.93+time*1.6+z*.55),.04);
 vec2 pos=root+(axis*(.12+.32*rnd(i+314u))+wind)*h*t*t+vec2(-normal.y,normal.x)*side;
 vec3 p=vec3(pos.x,-.336+h*t*(1.-.19*t),pos.y);
 blade=mix(vec3(.085,.085,.027),mix(vec3(.27,.29,.098),vec3(.69,.506,.214),dry),t)*(.46+.71*rnd(i+58u));
 gl_Position=vp*vec4(p,1.);
}
