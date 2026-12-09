import * as T from 'three'
import { asset, cameraBasis, clamp, METRES_TO_SCENE, mix, MODEL_LIFT, model, ramp, rig, stable, studioShadow, urls, type Layer, type View } from './stage'
import { terminalColumns, terminalGlyph, terminalGlyphs, terminalInk, terminalRows, terminalRuleY, terminalX, terminalY } from './terminalGrid'

type Targets = {
  clip: string
  pose: Record<string,[number,number,number]>
  groups: {name: string; surface: number[]; outline: number[]}[]
}
const atlasColumns = 6
const atlasRows = 4

function glyphAtlas() {
  const tileWidth=148, tileHeight=42
  const canvas = document.createElement('canvas')
  canvas.width=tileWidth*atlasColumns
  canvas.height=tileHeight*atlasRows
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create glyph atlas')
  ctx.font = '500 22px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  terminalGlyphs.forEach((glyph,i) => ctx.fillText(glyph,(i%atlasColumns+.5)*tileWidth,(Math.floor(i/atlasColumns)+.5)*tileHeight))
  const texture = new T.CanvasTexture(canvas)
  texture.flipY=false
  texture.generateMipmaps=false
  texture.minFilter=T.LinearFilter
  return texture
}

function meshSeal(object: T.Object3D, reveal: {value: number}) {
  object.traverse(node => {
    if (!(node instanceof T.Mesh)) return
    const material = node.material as T.MeshStandardMaterial
    if (!material.isMeshStandardMaterial || material.userData.surfaceSeal) return
    material.userData.surfaceSeal=true
    material.onBeforeCompile = shader => {
      shader.uniforms.uReveal=reveal
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 vSeal;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvSeal=(modelMatrix*vec4(position,1.0)).xyz;')
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>',`#include <common>
          varying vec3 vSeal;
          uniform float uReveal;
          float grain(vec3 p){return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453);}`)
        .replace('#include <color_fragment>',`#include <color_fragment>
          float boundary=clamp(0.14+vSeal.y*.38+vSeal.z*.16,0.06,0.84)
                        + grain(floor(vSeal*250.0))*.25;
          if(uReveal<1.0 && boundary>uReveal) discard;
          float crest=(1.0-step(.055,uReveal-boundary))*step(.001,1.0-uReveal);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.48,.40),crest*.46);`)
    }
    material.customProgramCacheKey=()=>'sitas-surface-seal'
  })
}

type Options = { model?: Awaited<ReturnType<typeof model>>; samples?: Response; root?: T.Group; shadow?: ReturnType<typeof studioShadow>; softOrigin?: boolean; terminalCenter?: readonly [number,number,number] }
type MaterializationLayer = Layer & {
  seekAssembly: (progress:number) => void
  origin: (progress:number) => void
  residue: (strength:number, progress:number) => void
  clipSeconds: number
}

export async function materialization({scene,camera}: View, options: Options = {}): Promise<MaterializationLayer> {
  const [gltf, response] = await Promise.all([options.model ?? model(urls.assembly),options.samples ?? asset(urls.samples)])
  const data = await response.json() as Targets
  const clip = T.AnimationClip.findByName(gltf.animations, data.clip)
  if (!clip) throw new Error('Assemble_Optimized clip was not found')
  const mixer = new T.AnimationMixer(gltf.scene)
  const action = mixer.clipAction(clip)
  action.play()
  action.paused=true
  const seekAssembly = (progress:number) => {
    action.time=clip.duration*clamp(progress)
    mixer.update(0)
  }
  seekAssembly(0)
  for (const [name, point] of Object.entries(data.pose)) {
    const object = gltf.scene.getObjectByName(name)
    if (!object || object.position.distanceTo(new T.Vector3(...point)) > 1e-6) {
      throw new Error(`Point-cloud handoff position mismatch: ${name}`)
    }
  }
  const scaffold=gltf.scene.clone(true)
  const scaffoldInk=new T.MeshBasicMaterial({color:'#9ebcaf',transparent:true,opacity:0,depthWrite:false})
  scaffold.traverse(node=>{if(node instanceof T.Mesh)node.material=scaffoldInk})
  const scaffoldRoot=rig(scene,scaffold)
  const modelRoot = options.root ?? rig(scene,gltf.scene)
  const reveal={value:0}
  meshSeal(gltf.scene,reveal)
  const shadow=options.shadow ?? studioShadow(scene)
  shadow.position.z=.44
  const max = data.groups.reduce((sum, group) => sum + group.surface.length/3, 0)
  const geometry=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(1,1)
  geometry.index=plane.index
  geometry.attributes={...plane.attributes}
  const centers=new Float32Array(max*3), targets=new Float32Array(max*3), edges=new Float32Array(max*3)
  const starts=new Float32Array(max*3), lane=new Float32Array(max)
  const info=new Float32Array(max*3), appearance=new Float32Array(max*2)
  const pixels=new Float32Array(max*2)
  const centerAttr=new T.InstancedBufferAttribute(centers,3).setUsage(T.DynamicDrawUsage)
  const appearAttr=new T.InstancedBufferAttribute(appearance,2).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('aCenter',centerAttr)
  geometry.setAttribute('aAppearance',appearAttr)
  geometry.setAttribute('aInfo',new T.InstancedBufferAttribute(info,3))
  geometry.instanceCount=max
  // Interleave component indices so every density setting retains all seven routes.
  for (let i=0;i<max;i++) {
    const group=data.groups[i%data.groups.length]
    const offset=Math.floor(i/data.groups.length)*3
    for (let k=0;k<3;k++) {
      targets[i*3+k]=group.surface[offset+k]*METRES_TO_SCENE+(k===1?MODEL_LIFT:0)
      edges[i*3+k]=group.outline[offset+k]*METRES_TO_SCENE+(k===1?MODEL_LIFT:0)
    }
    pixels[i*2]=terminalX(i)
    pixels[i*2+1]=terminalY(i)
    lane[i]=i%data.groups.length
    info[i*3]=terminalGlyph(i)
    info[i*3+1]=stable(i+6000)
    info[i*3+2]=stable(i+7000)
  }
  const atlas=glyphAtlas()
  const ink = {value:new T.Color('#789083')}
  const cloud={value:0}
  const originMotion={value:0}
  const glyphMaterial=new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas},ink,cloud,originMotion,softOrigin:{value:options.softOrigin===true}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 aCenter;
      attribute vec3 aInfo;
      attribute vec2 aAppearance;
      uniform float cloud;
      uniform float originMotion;
      uniform bool softOrigin;
      varying vec2 vUv;
      varying vec2 vTile;
      varying vec2 vAlternate;
      varying float vGlyphMix;
      varying float vAlpha;
      varying float vKind;
      vec2 tileFor(float index){return vec2(mod(index,6.0),floor(index/6.0));}
      void main(){
        vUv=uv;
        float digit=aInfo.x;
        vAlternate=vec2(0.0);
        vGlyphMix=0.0;
        if(digit<6.0 && aInfo.z>.91 && originMotion>0.0){
          if(softOrigin){
            float threshold=.13+.38*aInfo.y;
            vAlternate=tileFor(mod(digit+1.0+floor(aInfo.y*4.0),6.0));
            vGlyphMix=smoothstep(threshold,threshold+.28,originMotion);
          }else{
            digit=mod(digit+floor(originMotion*3.0+aInfo.y),6.0);
          }
        }
        vTile=tileFor(digit);
        vAlpha=aAppearance.y;
        if(softOrigin) vAlpha*=1.0+originMotion*.16*(aInfo.y-.5);
        vKind=aInfo.z;
        vec4 mv=modelViewMatrix*vec4(aCenter,1.0);
        vec2 dim=mix(vec2(3.30,1.0),vec2(1.0),cloud);
        mv.xy+=position.xy*dim*aAppearance.x;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec3 ink;
      uniform float cloud;
      varying vec2 vUv;
      varying vec2 vTile;
      varying vec2 vAlternate;
      varying float vGlyphMix;
      varying float vAlpha;
      varying float vKind;
      void main(){
        vec2 glyph=vec2(vUv.x,1.0-vUv.y);
        float text=texture2D(atlas,(vTile+glyph)/vec2(6.0,4.0)).a;
        if(vGlyphMix>.001){
          float alternate=texture2D(atlas,(vAlternate+glyph)/vec2(6.0,4.0)).a;
          text=mix(text,alternate,vGlyphMix);
        }
        float dotMask=1.0-smoothstep(.18,.47,length(vUv-.5));
        float a=mix(text,dotMask,cloud)*vAlpha;
        if(a<.018) discard;
        gl_FragColor=vec4(mix(ink,ink*1.22,vKind*.44),a);
        #include <colorspace_fragment>
      }`,
  })
  const field=new T.Mesh(geometry,glyphMaterial)
  field.frustumCulled=false
  scene.add(field)

  const rowCount=terminalRows, trailCount=163
  const pathData=new Float32Array((rowCount+trailCount)*6)
  const pathGeometry=new T.BufferGeometry()
  const pathPositions=new T.BufferAttribute(pathData,3).setUsage(T.DynamicDrawUsage)
  pathGeometry.setAttribute('position',pathPositions)
  const colors=new Float32Array((rowCount+trailCount)*6)
  pathGeometry.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
  const pathMat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false})
  const paths=new T.LineSegments(pathGeometry,pathMat)
  paths.frustumCulled=false
  scene.add(paths)
  const saved=new T.Vector3()
  const residuePoint=new T.Vector3()
  let fullX=1,fullY=1
  let viewer=cameraBasis(camera)
  // The terminal lies on the plane through the opening camera's focus.
  const terminal=options.terminalCenter
    ? new T.Vector3(...options.terminalCenter)
    : (camera.userData.focus as T.Vector3).clone()
  const terminalSpan=options.terminalCenter ? 1.01 : .993
  const baseColor=new T.Color('#94a59b')
  function screen(x: number,y: number,into: T.Vector3) {
    return into.copy(terminal).addScaledVector(viewer.right,x*fullX).addScaledVector(viewer.up,y*fullY)
  }
  function resize() {
    viewer=cameraBasis(camera)
    fullY=camera.position.distanceTo(terminal)*Math.tan(T.MathUtils.degToRad(camera.fov/2))
    fullX=fullY*camera.aspect
    for (let i=0;i<max;i++) screen(pixels[i*2],pixels[i*2+1],saved).toArray(starts,i*3)
  }
  resize()
  function flight(index: number,p: number,result: Float32Array,offset: number) {
    const k=index*3
    const delay=info[k+1]*.15+lane[index]*.011
    const gather=ramp(.12+delay*.43,.47+delay,p)
    const settle=ramp(.48+delay*.26,.73+delay*.36,p)
    const constrict=ramp(.045,.34,p)*.18
    const arc=Math.sin(Math.PI*gather)*(.14+info[k+2]*.30)
    const swirl=Math.sin(Math.PI*2*gather)*.025
    for(let j=0;j<3;j++){
      const origin=starts[k+j]
      const target=mix(edges[k+j],targets[k+j],settle)
      result[offset+j]=mix(mix(origin,terminal.getComponent(j),constrict),target,gather)
        +viewer.up.getComponent(j)*arc
        +viewer.back.getComponent(j)*arc*.54
        +viewer.right.getComponent(j)*swirl
    }
  }
  return {
    resize,
    seekAssembly,
    clipSeconds: clip.duration,
    origin(progress) { originMotion.value=progress },
    residue(strength,progress) {
      field.visible=false
      paths.visible=true
      const center=camera.userData.focus as T.Vector3
      const basis=cameraBasis(camera)
      const height=camera.position.distanceTo(center)*Math.tan(T.MathUtils.degToRad(camera.fov/2))
      const width=height*camera.aspect
      const length=camera.aspect<.8?.46:1
      const rows=6
      for(let i=0;i<rows;i++){
        const left=i<2
        const side=left?-1:1
        const y=left?.65-i*.16:.48-(i-2)*.31
        const reach=length*(.06+.19*stable(i+530))*Math.sqrt(strength)
        const edge=side*(.89+.08*progress+.04*stable(i+823))
        residuePoint.copy(center).addScaledVector(basis.up,y*height).addScaledVector(basis.right,edge*width)
        residuePoint.toArray(pathData,i*6)
        residuePoint.addScaledVector(basis.right,-side*reach*width).toArray(pathData,i*6+3)
      }
      pathGeometry.setDrawRange(0,rows*2)
      pathPositions.needsUpdate=true
      pathMat.opacity=.24*strength
    },

    theme(mode) {
      ink.value.set(terminalInk[mode].glyph)
      scaffoldInk.color.set(mode==='light'?'#486856':'#9ebcaf')
      baseColor.set(terminalInk[mode].rule)
      for(let i=0;i<colors.length;i+=6){
        const tone=i<rowCount*6?.78:.67+stable(i)*.30
        const color=baseColor.clone().multiplyScalar(tone)
        color.toArray(colors,i)
        color.clone().multiplyScalar(i<rowCount*6?1:.35).toArray(colors,i+3)
      }
      pathGeometry.attributes.color.needsUpdate=true
    },
    update(p,density) {
      const active=Math.max(1,Math.round(max*density))
      geometry.instanceCount=active
      const pointPhase=ramp(.44,.64,p)
      const finish=ramp(.75,.986,p)
      const motion=ramp(.135,.24,p)*(1-ramp(.59,.87,p))
      cloud.value=pointPhase
      field.visible=p<.998
      paths.visible=p<.91
      if(p>=.998){
        reveal.value=1
        modelRoot.visible=true
        scaffoldRoot.visible=false
        shadow.material.opacity=.55
        return
      }
      for(let i=0;i<active&&field.visible;i++){
        flight(i,p,centers,i*3)
        const read=i<terminalColumns*terminalRows?.47+info[i*3+2]*.39:0
        const cluster=ramp(.11,.40,p)
        const localScale=mix(.050,.020,ramp(.09,.47,p))
        appearance[i*2]=mix(localScale,.009+.004*info[i*3+1],pointPhase)
        const arrival=i<terminalColumns*terminalRows?1:ramp(.30,.51,p)
        appearance[i*2+1]=mix(read,.40+info[i*3+2]*.47,cluster)*(1-finish)*arrival
      }
      centerAttr.needsUpdate=true
      appearAttr.needsUpdate=true
      for(let row=0;row<rowCount;row++){
        const span=mix(terminalSpan,.007,ramp(.09,.46,p))
        const y=terminalRuleY(row)
        const target=row*13%Math.max(1,active)
        const drift=Math.sin(originMotion.value*Math.PI*2)*.010*Math.cos(row*1.2)
        screen(-span+drift,y,saved).toArray(pathData,row*6)
        screen(span+drift,y,saved).toArray(pathData,row*6+3)
        const take=ramp(.16,.45,p)
        if(take>0){
          flight(target,p,centers,target*3)
          for(let j=0;j<3;j++){
            pathData[row*6+j]=mix(pathData[row*6+j],centers[target*3+j],take)
            pathData[row*6+3+j]=mix(pathData[row*6+3+j],centers[target*3+j],take)
          }
        }
      }
      for(let i=0;i<trailCount;i++){
        const index=(i*37+9)%active
        const offset=(i+rowCount)*6
        flight(index,p,pathData,offset)
        flight(index,clamp(p-(.019+stable(i)*.038)*motion),pathData,offset+3)
      }
      pathGeometry.setDrawRange(0,(rowCount+Math.ceil(trailCount*density))*2)
      pathPositions.needsUpdate=true
      pathMat.opacity=.26*(1-ramp(.65,.91,p))
      reveal.value=ramp(.62,.96,p)
      modelRoot.visible=p>=.64
      scaffoldInk.opacity=.20*ramp(.58,.69,p)*(1-ramp(.75,.89,p))
      scaffoldRoot.visible=scaffoldInk.opacity>.005
      shadow.material.opacity=.55*ramp(.56,.90,p)
    },
    dispose() {
      atlas.dispose()
      plane.dispose()
      mixer.stopAllAction()
      mixer.uncacheRoot(gltf.scene)
    },
  }
}
