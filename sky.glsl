// Exponential Rayleigh and aerosol densities in km. Integrate optical depth
// through the atmosphere along the view ray and towards the solar disc.
vec3 atmosphere(vec3 d,vec3 source,float dark){
 vec3 beta=vec3(.0058,.0135,.0331);
 float mu=clamp(dot(d,source),-1.,1.);
 float g=.76;
 float pr=.059683*(1.+mu*mu);
 float pm=.079577*(1.-g*g)/pow(max(.01,1.+g*g-2.*g*mu),1.5);
 float ds=11./max(.11,d.y+.085);
 vec2 path=vec2(0);vec3 scattered=vec3(0);
 for(int i=0;i<8;i++){
  float t=(float(i)+.5)*ds;
  float h=.06+t*max(0.,d.y)+t*t/12742.;
  vec2 density=exp(-h/vec2(8.,1.22));
  vec2 depth=path+density*(.5*ds)+density*vec2(8.,1.22)/max(.04,source.y);
  scattered+=exp(-beta*depth.x-.016*depth.y)*(beta*pr*density.x+.016*pm*density.y)*ds;
  path+=density*ds;
 }
 vec3 day=scattered*28.+vec3(.038,.065,.114);
 float clouds=grain(d.xz*2.7/max(.18,d.y+.06)+4.);
 day=mix(day,vec3(1.7,1.58,1.48),smoothstep(.48,.78,clouds)*.53);
 vec3 midnight=vec3(.008,.015,.037)+scattered*.39;
 float angle=length(d-source);
 float disc=1.-smoothstep(.008,.0095,angle);
 float moon=1.-smoothstep(.013,.014,angle);
 float maria=.64+.34*grain(d.xz*270.);
 midnight+=vec3(.65,.78,1.)*(moon*maria*2.4+.49*exp(-32.*angle));
 return mix(day+disc*vec3(15.,10.,5.),midnight,dark);
}
