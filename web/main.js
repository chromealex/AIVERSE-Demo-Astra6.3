import {virtualShadows} from './pages.js'
const canvas=document.querySelector('canvas'),load=document.querySelector('#load'),help=document.querySelector('aside')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
const release='bay-light-1'
const asset=f=>fetch(f+'?v='+release).then(response=>{
 if(!response.ok)throw Error('Failed to load '+f+' ('+response.status+')')
 return response
})
const source=f=>asset(f).then(r=>r.text())
const head='#version 300 es\nprecision highp float;precision highp int;\n'
const quad=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`
function program(v,f){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  const s=gl.createShader(type);gl.shaderSource(s,head+src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(p,s)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}
const T=3553,A=35866
function target(w,h,depth,mips=false,shadow=false){
 const fb=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 function texture(isDepth){
  const t=gl.createTexture();gl.bindTexture(T,t)
  const filter=isDepth&&!shadow?gl.NEAREST:gl.LINEAR
  gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,filter)
  gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,mips&&!isDepth?gl.LINEAR_MIPMAP_LINEAR:filter)
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,axis,gl.CLAMP_TO_EDGE)
  if(shadow)gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.texStorage2D(T,isDepth||!mips?1:1+Math.floor(Math.log2(Math.max(w,h))),isDepth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,isDepth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,T,t,0)
  return t
 }
 const rgb=shadow?null:texture(false),z=depth?texture(true):null
 if(shadow){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer')
 return {fb,w,h,rgb,z,free(){gl.deleteFramebuffer(fb);gl.deleteTexture(rgb);gl.deleteTexture(z)}}
}
const names=['slab','brick','iron','wood'].flatMap(x=>[x,x+'-n'])
const read=async f=>createImageBitmap(await (await fetch('assets/'+f+'.jpg')).blob())
function textures(n,height=false){
 const tex=gl.createTexture()
 gl.bindTexture(A,tex);gl.texStorage3D(A,1+Math.log2(n),height?gl.R8:gl.RGBA8,n,n,height?4:8)
 const ext=gl.getExtension('EXT_texture_filter_anisotropic')
 if(ext)gl.texParameterf(A,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(12,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
 return tex
}
function upload(t,i,b,height=false){
 gl.bindTexture(A,t);gl.texSubImage3D(A,0,0,0,i,b.width,b.height,1,height?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,b);b.close()
}
function sign(){
 const c=document.createElement('canvas');c.width=4096;c.height=4096
 const g=c.getContext('2d')
 g.fillStyle='#192e32';g.fillRect(0,0,4096,1024)
 g.strokeStyle=g.fillStyle='#f8eaca';g.lineWidth=28;g.strokeRect(54,54,3988,916)
 g.font='900 758px Arial';g.textAlign='center';g.fillText('DEPOT  07',2048,783)
 g.fillStyle='#ddc89d';g.fillRect(0,1024,4096,2048)
 g.fillStyle='#282723';g.textAlign='left';g.font='900 482px monospace';g.fillText('A-07  /  214',200,1640)
 g.font='bold 270px monospace';g.fillText('GROSS   480 KG',200,2020)
 for(let x=200;x<3860;x+=62)g.fillRect(x,2220,10+32*Math.abs(Math.sin(x*13)),560)
 g.fillStyle='#181512';g.fillRect(0,3072,4096,1024);g.fillStyle='#efcf94';g.font='900 804px Arial';g.fillText('↑↑  UP',130,3880)
 const t=gl.createTexture();gl.bindTexture(T,t);gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(T)
 return t
}
async function start(){
 if(!gl)throw Error('WebGL 2 required')
 const [m,vert,frag,air,post,dustVert,resolveFrag,small]=await Promise.all([Hall({locateFile:name=>name+'?v='+release}),...['scene.vert','scene.frag','haze.frag','post.frag','dust.vert','resolve.frag'].map(source),Promise.all(names.map(n=>read(n+'-sm')))])
 const sky=await source('sky.glsl'),trace=await source('trace.glsl')
 const tree=gl.createTexture(),records=new Float32Array(await (await asset("assets/trace.bin")).arrayBuffer())
 gl.bindTexture(T,tree);gl.texImage2D(T,0,gl.RGBA32F,1024,records.length/4096,0,gl.RGBA,gl.FLOAT,records)
 gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 const shaderText=ptr=>new TextDecoder().decode(m.HEAPU8.subarray(ptr,m.HEAPU8.indexOf(0,ptr)))
 const skyPass=program(quad.replaceAll('uv','uv0').replace('0,1);','1,1);'),
  sky.replace('// ENGINE_HELPERS',shaderText(m._skyHelpers())).replace('// ENGINE_BODY',shaderText(m._skyBody())))
 const airStrip=target(128,1,false)
 const bounce=program(quad,await source('bounce.frag'))
 const floorLight=target(256,512,false,true),bayLight=target(128,144,false)
 const skyUniforms=['celX','celY','celZ','moon','sun','air','layer','moonLight']
 function skyBackground(dst,pass){
  gl.useProgram(p=skyPass);gl.bindVertexArray(null)
  gl.depthFunc(gl.LEQUAL);gl.depthMask(false)
  gl.uniform1i(loc('horizonPass'),pass===0)
  mat('invVP',pass===1?7:1)
  gl.uniform2f(loc('size'),dst.w,dst.h);gl.uniform1f(loc('time'),performance.now()*.001)
  skyUniforms.forEach((name,i)=>gl.uniform4fv(loc(name),data.subarray(80+i*4,84+i*4)))
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.depthMask(true);gl.depthFunc(gl.LESS)
 }
 // Only rebuild the sky colours and wall bounce when the key light moves.
 function updateLighting(){
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null)
  begin(floorLight,bounce);mat('light',2);bind('shadow',shadow.z,1)
  gl.uniform1i(loc('gather'),0);bind('floorLight',null,0)
  gl.drawArrays(gl.TRIANGLES,0,3)
  begin(bayLight,bounce);bind('floorLight',floorLight.rgb,0);gl.generateMipmap(T)
  gl.uniform1i(loc('gather'),1);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,airStrip.fb);gl.viewport(0,0,airStrip.w,1)
  skyBackground(airStrip,0)
 }
 const grass=program(await source('grass.vert'),`in vec3 blade;uniform vec4 phase;out vec4 color;
 void main(){
  vec3 lit=phase.x*vec3(1.,.86,.62)+phase.y*vec3(1.17,1.14,1.06)+phase.z*vec3(1.,.55,.29)+phase.w*vec3(.24,.30,.39);
  color=vec4(blade*lit*.85,0.);
 }`)
 const geometry=program(vert,frag.replace('// SKY',trace)),sun=program(vert,'void main(){}'),volume=program(quad,air),compose=program(quad,post)
 const dust=program(dustVert,`in float glow;out vec4 color;
 void main(){float v=glow*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5)));color=vec4(v,v*.85,v*.61,1);}`)
 const resolve=program(quad,resolveFrag)
 const [uvFile,baked]=await Promise.all([asset("assets/uv.bin").then(r=>r.arrayBuffer()),createImageBitmap(await(await asset("assets/light.png")).blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"})])
 const lightmap=gl.createTexture();gl.bindTexture(T,lightmap)
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,baked);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);baked.close()
 const count=m._init(),casters=m._casters(),vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 for(const [kind,ptr,len] of [[gl.ARRAY_BUFFER,m._verts(),m._bytes()],[gl.ELEMENT_ARRAY_BUFFER,m._inds(),4*count]]){
  gl.bindBuffer(kind,gl.createBuffer());gl.bufferData(kind,m.HEAPU8.subarray(ptr,ptr+len),gl.STATIC_DRAW)
 }
 ;[3,3,2,4].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,60,[0,12,24,32][i])})
 if(uvFile.byteLength!==m._bytes()/15)throw Error('Lightmap mismatch. Reload the page.')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,uvFile,gl.STATIC_DRAW)
 gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.UNSIGNED_SHORT,false,4,0)
 const lampData=m.HEAPF32.slice(m._fixtures()/4,m._fixtures()/4+56)
 const ground=gl.createTexture()
 gl.bindTexture(T,ground)
 gl.texImage2D(T,0,gl.R8,800,1920,0,gl.RED,gl.UNSIGNED_BYTE,m.HEAPU8.subarray(m._ambient(),m._ambient()+800*1920))
 gl.generateMipmap(T)
 let maps=textures(1024)
 small.forEach((b,i)=>upload(maps,i,b));gl.generateMipmap(A)
 let relief=textures(1024,true)
 const layers=names.filter((_,i)=>!(i%2))
 const heights=await Promise.all(layers.map(n=>read(n+'-h-sm')))
 heights.forEach((b,i)=>upload(relief,i,b,true));gl.generateMipmap(A)
 const lettering=sign(),shadow=target(4096,4096,true,false,true)
 const atlas=target(4096,4096,true,false,true),pages=virtualShadows(gl,atlas)
 let scene,reflection,haze,graded,screen,dirty=true,last=0,active=false
 function resize(){
  const scale=Math.min(devicePixelRatio,Math.sqrt(4150000/(innerWidth*innerHeight)))
  const w=canvas.width=Math.max(2,Math.round(innerWidth*scale)),h=canvas.height=Math.max(2,Math.round(innerHeight*scale))
  for(const t of [scene,reflection,haze,graded])t?.free()
  screen={fb:null,w,h};graded=target(w,h,false);scene=target(w,h,true,true);reflection=target(w,h,true,true);haze=target(w>>1,h>>1,false)
  dirty=true
 }
 resize();window.addEventListener('resize',resize)
 let p,data,hour=-1,changing=false
 const nav=document.querySelector('nav'),buttons=[...nav.children]
 buttons.forEach((b,i)=>b.onclick=()=>{m._mode(i);dirty=true})
 const loc=k=>gl.getUniformLocation(p,k)
 function mat(name,index){gl.uniformMatrix4fv(loc(name),false,data.subarray(index*16,index*16+16))}
 function bind(name,t,i,type=T){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(type,t);gl.uniform1i(loc(name),i)
 }
 function begin(dst,shader){
  p=shader;gl.useProgram(p);gl.uniform1i(loc('hour'),hour);gl.uniform4fv(loc('phase'),data.subarray(72,76));gl.uniform3fv(loc('sun'),data.subarray(68,71));gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fb);gl.viewport(0,0,dst.w,dst.h)
  gl.clearColor(.91-.83*data[75],.947-.81*data[75],1-.74*data[75],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(loc('size'),dst.w,dst.h)
 }
 // Test the positive vertex of the yard bounds against the camera frustum.
 function visible(x,y,z,X,Y,Z){
  for(let k=0;k<3;k++)for(const sign of [-1,1]){
   const a=data[3]+sign*data[k],b=data[7]+sign*data[4+k],c=data[11]+sign*data[8+k]
   if(a*(a>0?X:x)+b*(b>0?Y:y)+c*(c>0?Z:z)+data[15]+sign*data[12+k]<0)return false
  }
  return true
 }
 function draw(dst,pass){
  begin(dst,pass?geometry:sun)
  gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao)
  mat('vp',[2,3,0][pass]);gl.uniform1i(loc('pass'),pass)
  if(pass){
   mat('light',2);gl.uniform4fv(loc('fixtures[0]'),lampData);gl.uniform3f(loc('eye'),data[64],pass==1?-data[65]:data[65],data[66])
   bind('airStrip',airStrip.rgb,10);bind('bayLight',bayLight.rgb,11)
   bind('tree',tree,9);bind('heights',relief,7,A);bind('gi',lightmap,8);bind('ground',ground,6);gl.uniform1i(loc('changing'),changing?1:0);bind('tileMap',pages.table,4);bind('atlas',atlas.z,5);bind('maps',maps,0,A);bind('shadow',shadow.z,1);bind('lettering',lettering,2);bind('mirrorTex',pass===1?null:reflection.rgb,3)
  }
  gl.drawElements(gl.TRIANGLES,pass?count:casters,gl.UNSIGNED_INT,0)
  if(pass===2&&visible(10,-1,-38,46,2,34)){
   gl.bindVertexArray(null);gl.useProgram(p=grass);mat('vp',0)
   gl.uniform1f(loc('time'),performance.now()*.001);gl.uniform4fv(loc('phase'),data.subarray(72,76));gl.uniform3fv(loc('eye'),data.subarray(64,67))
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,138000)
  }
  if(pass)skyBackground(dst,pass)
  if(pass===1){gl.bindTexture(T,dst.rgb);gl.generateMipmap(T)}
 }
 function render(dt){
  const ptr=m._frame(dt,screen.w/screen.h)/4
  data=m.HEAPF32.subarray(ptr,ptr+128)
  if(hour!==m._currentMode()||changing||data[76]<1){
   changing=data[76]<1;
   hour=m._currentMode();pages.reset();draw(shadow,0);updateLighting()
   buttons.forEach((b,i)=>b.setAttribute("aria-pressed",i===hour))
  }
  gl.useProgram(sun);gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST)
  dirty=changing||pages.update(data.subarray(32,48),data.subarray(64,67),crop=>{
   gl.uniformMatrix4fv(gl.getUniformLocation(sun,'vp'),false,crop)
   gl.drawElements(gl.TRIANGLES,casters,gl.UNSIGNED_INT,0)
  })
  if(visible(-10.5,-.01,-24.5,10.5,.01,24.5))draw(reflection,1)
  draw(scene,2)
  gl.bindVertexArray(null)
  gl.useProgram(p=dust);mat('vp',0);mat('light',2);bind('shadow',shadow.z,1)
  gl.uniform1f(loc('time'),performance.now()*.001)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
  gl.drawArrays(gl.POINTS,0,18000)
  gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST)
  gl.bindTexture(T,scene.rgb);gl.generateMipmap(T)
  begin(haze,volume);gl.uniform4fv(loc('fixtures[0]'),lampData);mat('inv',1);mat('light',2);gl.uniform3fv(loc('eye'),data.subarray(64,67))
  bind('depthTex',scene.z,0);bind('shadow',shadow.z,1);gl.drawArrays(gl.TRIANGLES,0,3)
  begin(graded,compose);mat('vp',0);bind('picture',scene.rgb,0);bind('depthTex',scene.z,1);bind('haze',haze.rgb,2)
  gl.drawArrays(gl.TRIANGLES,0,3)
  begin(screen,resolve);bind('imageTex',graded.rgb,0);gl.drawArrays(gl.TRIANGLES,0,3)
 }
 function loop(now){
  if(active||dirty){render(Math.min(.06,(now-last)*.001))}
  last=now;requestAnimationFrame(loop)
 }
 function focus(on){
  active=on;nav.hidden=on;nav.style.display=on?"none":"flex";help.style.opacity=on?'0':'1';m._cancel();dirty=true
 }
 canvas.onclick=()=>canvas.requestPointerLock()?.catch(()=>document.querySelector('#entry').textContent='Click again to capture mouse')
 document.onpointerlockchange=()=>focus(document.pointerLockElement===canvas)
 window.onblur=()=>{document.exitPointerLock();focus(false)}
 document.onmousemove=e=>{if(active)m._mouse(e.movementX,e.movementY)}
 for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
  if(active&&!e.repeat)m._key(e.code.startsWith('Key')?e.code.charCodeAt(3):e.keyCode,type==='keydown'?1:0)
 })
 render(0);last=performance.now();load.remove();requestAnimationFrame(loop)
 if(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096&&!matchMedia('(pointer:coarse)').matches){
  const full=textures(4096)
  for(const [i,n] of names.entries()){
   upload(full,i,await read(n));await new Promise(requestAnimationFrame)
  }
  gl.bindTexture(A,full);gl.generateMipmap(A);gl.deleteTexture(maps);maps=full;dirty=true
  const relief4k=textures(4096,true)
  for(const [i,n] of layers.entries()){
   upload(relief4k,i,await read(n+'-h'),true);await new Promise(requestAnimationFrame)
  }
  gl.bindTexture(A,relief4k);gl.generateMipmap(A);gl.deleteTexture(relief);relief=relief4k;dirty=true
  canvas.dataset.textures='4K'
 }
}
start().catch(e=>{console.error(e);load.textContent=e.message})
