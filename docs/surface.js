import * as T from './lib/three.module.min.js'
import {walnut} from './walnut.js?v=35f06ba8b14b'
import {box,put,generator} from './materials.js?v=548ed6a9738c'

export function desktop(parent,loader,sky){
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
  const visibility=loader.load('./assets/desk-light.webp?v=e464252aa8ac')
  visibility.anisotropy=8
  const addShadow=(chunk,light,occlusion)=>{
    const call=chunk.split('\n').find(line=>line.includes('get'+light+'LightInfo('))
    if(!call)return chunk
    return chunk.replace(call,call+'\n\t\tdirectLight.color *= '+occlusion+';')
  }
  finish.customProgramCacheKey=()=>'walnut-reflections-v2'
  finish.onBeforeCompile=shader=>{
    shader.uniforms.lampPower=sky?.lamp||{value:1}
    shader.uniforms.daylight=sky?.day||{value:0}
    shader.uniforms.deskOcclusion={value:visibility}
    shader.vertexShader='varying vec3 deskCoords;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n deskCoords=vec3(0.5+position.x/1.514,0.5-position.z/0.801,smoothstep(0.017,0.029,position.y));')
    let lighting=addShadow(T.ShaderChunk.lights_fragment_begin,'Point',
      'mix(0.055,1.0, mix(deskLight.g,deskLight.b,step(pointLight.color.r,pointLight.color.b)))')
    lighting=addShadow(lighting,'Directional',
      'mix(0.10,1.0,mix(deskLight.r,deskLight.a,step(0.0,-inverseTransformDirection(directionalLight.direction,viewMatrix).z)))')
    shader.fragmentShader='uniform sampler2D deskOcclusion; uniform float lampPower,daylight; varying vec3 deskCoords;\n'+shader.fragmentShader
      .replace('#include <lights_fragment_begin>',
        'vec4 deskLight=mix(vec4(1.0),texture2D(deskOcclusion,deskCoords.xy),deskCoords.z);\n'+lighting)
      .replace('#include <opaque_fragment>', `
        // Intersect the reflected view with the emitter planes. Broaden both
        // highlights according to the roughness of the walnut below them.
        vec3 p=vec3((deskCoords.x-.5)*1.514-.55,.735,(.5-deskCoords.y)*.801+.378);
        vec3 reflected=normalize((p-cameraPosition)*vec3(1.,-1.,1.));
        vec3 lampAxis=vec3(-.566,.721,.39);
        vec3 delta=vec3(-.98,.989,.209)-p;
        float tilt=dot(lampAxis,reflected);
        float hit=dot(lampAxis,delta)/max(.02,tilt);
        float radius=abs(length(hit*reflected-delta)-.144);
        float sharp=1.-clamp(roughnessFactor,.05,.96);
        float brassHalo=exp(-radius*radius/(.004+.025*roughnessFactor))*smoothstep(.0,.3,tilt)*step(.0,hit);
        float monitorZ=.129-(p.x+.447)*.11;
        float distanceToScreen=(monitorZ-p.z)/min(-.01,reflected.z+.11*reflected.x);
        vec2 panelHit=p.xy+distanceToScreen*reflected.xy-vec2(-.447,1.096);
        vec2 blur=smoothstep(vec2(.24,.03),vec2(.56,.39),abs(panelHit));
        float screen=(1.-blur.x)*(1.-blur.y)*step(0.,distanceToScreen);
        vec3 accents=vec3(1.,.47,.16)*brassHalo*lampPower*deskLight.g*.205;
        accents+=vec3(.32,.43,1.)*screen*deskLight.b*.078;
        outgoingLight+=accents*sharp*deskCoords.z*(1.-.45*daylight);
        outgoingLight *= 0.085+0.915*pow(deskLight.r,1.26);
        #include <opaque_fragment>`)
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
