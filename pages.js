// Fixed sun and static casters. Keep nearby light-space pages resident until
// the focus moves to another tile. The outer two texels hold the PCF border.
export function virtualShadows(gl,atlas){
 const table=gl.createTexture(),grid=new Uint8Array(32*32*2),slots=new Map()
 gl.bindTexture(gl.TEXTURE_2D,table)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG8,32,32)
 for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
 let focus=-1,requests=[],free=[]
 function update(light,eye,raster){
  const center=row=>Math.floor(16*(1+light[row]*eye[0]+light[4+row]*eye[1]+light[8+row]*eye[2]+light[12+row]))
  const x=center(0),y=center(1)
  if(x+y*32!==focus){
   focus=x+y*32
   const wanted=[]
   for(let j=0;j<32;j++)for(let i=0;i<32;i++)wanted.push({id:i+j*32,cost:(i-x)**2+(.78*(j-y))**2})
   wanted.sort((a,b)=>a.cost-b.cost)
   const keep=new Set(wanted.slice(0,64).map(t=>t.id))
   for(const id of slots.keys())if(!keep.has(id)){slots.delete(id);grid.fill(0,id*2,id*2+2)}
   requests=[...keep].filter(id=>!slots.has(id))
   const used=new Set(slots.values())
   free=Array.from({length:64},(_,i)=>i).filter(i=>!used.has(i))
  }
  if(!requests.length)return false
  gl.bindFramebuffer(gl.FRAMEBUFFER,atlas.fb)
  gl.enable(gl.SCISSOR_TEST)
  for(const id of requests.splice(0,4)){
   const slot=free.pop(),x=slot%8,y=slot>>3
   slots.set(id,slot);grid.set([x+1,y+1],2*id)
   gl.scissor(x*512,y*512,512,512);gl.viewport(x*512,y*512,512,512)
   gl.clear(gl.DEPTH_BUFFER_BIT)
   const crop=new Float32Array(light)
   for(let j=0;j<16;j+=4){
    crop[j]=(light[j]*32+light[j+3]*(31-2*(id%32)))*508/512
    crop[j+1]=(light[j+1]*32+light[j+3]*(31-2*(id>>5)))*508/512
   }
   raster(crop)
  }
  gl.disable(gl.SCISSOR_TEST)
  gl.bindTexture(gl.TEXTURE_2D,table)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,32,32,gl.RG,gl.UNSIGNED_BYTE,grid)
  return requests.length>0
 }
 return {table,update,reset(){focus=-1;slots.clear();grid.fill(0)}}
}
