import * as T from './lib/three.module.min.js'
import {walnut} from './walnut.js?v=35f06ba8b14b'
import {box,put,generator} from './materials.js?v=548ed6a9738c'

export function desktop(parent,loader){
  const finish=walnut(loader)
  const top=box(parent,finish,-.55,-.029,.378,1.514,.058,.801,.012)
  const {uv,position}=top.geometry.attributes
  // Unfold the grain down the rim instead of squeezing a full slab onto each edge.
  for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const edgeDepth=.029-y
    const endGrain=.757-Math.abs(x)<.4005-Math.abs(z)
    uv.setXY(i,.5+(x+(endGrain?Math.sign(x)*edgeDepth:0))/1.514,
                .5-(z+(endGrain?0:Math.sign(z)*edgeDepth))/.801)
  }
  if(!loader)return
  // RGB and A encode independent visibility from the room, ring, display, and window.
  const visibility=loader.load('./assets/desk-light.webp?v=1393cc666cfc')
  visibility.anisotropy=8
  const addShadow=(chunk,light,occlusion)=>{
    const call=chunk.split('\n').find(line=>line.includes('get'+light+'LightInfo('))
    if(!call)return chunk
    return chunk.replace(call,call+'\n\t\tdirectLight.color *= '+occlusion+';')
  }
  finish.customProgramCacheKey=()=>'walnut-visibility-v1'
  finish.onBeforeCompile=shader=>{
    shader.uniforms.deskOcclusion={value:visibility}
    shader.vertexShader='varying vec3 deskCoords;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n deskCoords=vec3(0.5+position.x/1.514,0.5-position.z/0.801,smoothstep(0.017,0.029,position.y));')
    let lighting=addShadow(T.ShaderChunk.lights_fragment_begin,'Point',
      'mix(0.055,1.0, mix(deskLight.g,deskLight.b,step(pointLight.color.r,pointLight.color.b)))')
    lighting=addShadow(lighting,'Directional',
      'mix(0.10,1.0,mix(deskLight.r,deskLight.a,step(directionalLight.color.r,directionalLight.color.b)))')
    shader.fragmentShader='uniform sampler2D deskOcclusion; varying vec3 deskCoords;\n'+shader.fragmentShader
      .replace('#include <lights_fragment_begin>',
        'vec4 deskLight=mix(vec4(1.0),texture2D(deskOcclusion,deskCoords.xy),deskCoords.z);\n'+lighting)
      .replace('#include <opaque_fragment>', 'outgoingLight *= 0.085+0.915*pow(deskLight.r, 1.26);\n#include <opaque_fragment>')
  }
}

// Rising wisps are small particles in the mug's coordinate space, independent of the camera.
export function warmCoffee(table){
 const rand=generator(232)
 const count=176,positions=new Float32Array(count*3),data=new Float32Array(count*3)
 for(let i=0;i<count;i++){
   const phase=rand()*Math.PI*2,r=.024*Math.sqrt(rand())
   positions.set([r*Math.cos(phase),0,r*Math.sin(phase)],i*3)
   data.set([rand(),.22+rand()*.11,rand()],i*3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('vapour',new T.BufferAttribute(data,3))
 const uniforms={time:{value:0},heightPx:{value:600},light:{value:1}}
 const material=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
   uniform float time, heightPx;
   attribute vec3 vapour;
   varying float alpha;
   void main(){
     float age=fract(vapour.x+time*vapour.y);
     float h=age*(.125+vapour.z*.06);
     vec3 p=position*(1.+age*.72);
     float flow=1.71*time-32.*h;
     p.y+=h;
     p.x+=age*(.016*sin(flow)+.008*sin(flow*1.66)+.024*age);
     p.z+=age*.009*cos(flow*1.22);
     vec4 point=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*point;
     gl_PointSize=clamp((.018+age*.043)*heightPx*projectionMatrix[1][1]/max(.06,-2.*point.z),1.,132.);
     alpha=.042*smoothstep(.0,.19,age)*pow(1.-age,1.4);
   }`,
   fragmentShader:`
   varying float alpha;
   uniform float light;
   void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float f=max(0.,1.-dot(q,q));
     gl_FragColor=vec4(mix(vec3(.48,.69,.99),vec3(1.,.89,.79),light),alpha*f*f);
   }`
 })
 const steam=put(table,new T.Points(geo,material),-1.084,.118,.443)
 steam.frustumCulled=false
 return {update(t,height,lit,motion){
   steam.visible=motion
   uniforms.time.value=t;uniforms.heightPx.value=height;uniforms.light.value=lit
 }}
}
