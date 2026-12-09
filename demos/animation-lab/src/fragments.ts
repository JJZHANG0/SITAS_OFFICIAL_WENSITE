import * as T from 'three'
import { asset, model, ramp, rig, studioShadow, urls, type Layer, type View } from './stage'

type Fragment = {
  component: string; start: number; vertices: number
  origin: [number,number,number]; float: [number,number,number]; end: [number,number,number]
  axis: [number,number,number]; angle: number; delay: number; rank: number
}
type FragmentData = {stride: number; chunks: Fragment[]}
type Surface = T.MeshPhysicalMaterial
type MaterialPair = {initial: Surface; target: Surface; current: Surface; srgbStart:T.Color; srgbEnd:T.Color}

const scalarKeys = ['roughness','metalness','clearcoat','clearcoatRoughness','ior','specularIntensity','anisotropy','anisotropyRotation'] as const
function blend(pair: MaterialPair,t: number) {
  pair.current.color.copy(pair.srgbStart).lerp(pair.srgbEnd,t).convertSRGBToLinear()
  pair.current.emissive.copy(pair.initial.emissive).lerp(pair.target.emissive,t)
  for (const key of scalarKeys) {
    const start=pair.initial[key], end=pair.target[key]
    if (typeof start==='number' && typeof end==='number') pair.current[key]=start+(end-start)*t
  }
}

function fragmentShader(material: Surface, progress: {value:number}, density: {value:number}) {
  material.side=T.DoubleSide
  material.onBeforeCompile=shader=>{
    shader.uniforms.uProgress=progress
    shader.uniforms.uDensity=density
    const declarations=`
      uniform float uProgress;
      uniform float uDensity;
      attribute vec3 aOrigin;
      attribute vec3 aTravel;
      attribute vec4 aRotation;
      attribute vec3 aFragment;
      varying float vWall;
      varying float vApart;
      float interval(float a,float b,float x){return smoothstep(a,b,x);}
      vec3 spin(vec3 v,vec3 axis,float angle){
        return v*cos(angle)+cross(axis,v)*sin(angle)+axis*dot(axis,v)*(1.0-cos(angle));
      }`
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+declarations)
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float delay=aFragment.x;
        float apart=interval(.155+delay,.44+delay*.45,uProgress)
                   *(1.0-interval(.56+delay*.38,.91+delay*.30,uProgress))
                   *step(aFragment.y,uDensity);
        vWall=aFragment.z;
        vApart=apart;
        objectNormal=spin(objectNormal,aRotation.xyz,aRotation.w*apart);`)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 off=aTravel*apart;
        off.y += sin(3.14159*apart)*length(aTravel)*.22;
        transformed=aOrigin+spin(position-aOrigin,aRotation.xyz,aRotation.w*apart)+off;`)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vWall;\nvarying float vApart;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vWall>.5 && vApart<.025) discard;
        diffuseColor.rgb*=mix(1.0,.79,vWall);`)
  }
  material.customProgramCacheKey=()=>'sitas-cad-fragments'
}

function batch(source: Float32Array,stride: number,list: Fragment[]) {
  const total=list.reduce((sum,item)=>sum+item.vertices,0)
  const positions=new Float32Array(total*3), normals=new Float32Array(total*3)
  const origins=new Float32Array(total*3), travel=new Float32Array(total*3)
  const rotations=new Float32Array(total*4), fragment=new Float32Array(total*3)
  const front: {item:Fragment; vertex:number}[]=[]
  const walls: {item:Fragment; vertex:number}[]=[]
  for (const item of list.toSorted((a,b)=>a.rank-b.rank)) {
    for (let vertex=item.start;vertex<item.start+item.vertices;vertex+=3) {
      const target=source[vertex*stride+6]>.5 ? walls : front
      target.push({item,vertex})
    }
  }
  const ranges=[{rank:0,count:front.length*3}]
  for(const {item} of walls) {
    const last=ranges[ranges.length-1]
    if(last.rank===item.rank)last.count+=3
    else ranges.push({rank:item.rank,count:last.count+3})
  }
  let n=0
  for (const {item,vertex} of [...front,...walls]) {
    for (let i=vertex;i<vertex+3;i++,n++) {
      const offset=i*stride
      for (let axis=0;axis<3;axis++) {
        positions[n*3+axis]=source[offset+axis]
        normals[n*3+axis]=source[offset+3+axis]
        origins[n*3+axis]=item.origin[axis]
        travel[n*3+axis]=item.float[axis]-item.end[axis]
        rotations[n*4+axis]=item.axis[axis]
      }
      rotations[n*4+3]=item.angle
      fragment[n*3]=item.delay
      fragment[n*3+1]=item.rank
      fragment[n*3+2]=source[offset+6]
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.setAttribute('aOrigin',new T.BufferAttribute(origins,3))
  geometry.setAttribute('aTravel',new T.BufferAttribute(travel,3))
  geometry.setAttribute('aRotation',new T.BufferAttribute(rotations,4))
  geometry.setAttribute('aFragment',new T.BufferAttribute(fragment,3))
  return {geometry,ranges}
}

type Options = {
  white?: T.Group
  black?: T.Group
  shadow?: ReturnType<typeof studioShadow>
  colorProgress?: (p:number)=>number
  metadata?: Response
  vertices?: Response
}

export async function fragments({scene}: View, options: Options = {}): Promise<Layer> {
  const [intact,end,meta,data]=await Promise.all([
    options.white ?? model(urls.white).then(asset=>rig(scene,asset.scene)),
    options.black ?? model(urls.black).then(asset=>rig(scene,asset.scene)),
    options.metadata ?? asset(urls.fragments),options.vertices ?? asset(urls.vertices),
  ])
  const [manifest,packed]=await Promise.all([meta.json() as Promise<FragmentData>,data.arrayBuffer()])
  const signature=new Uint8Array(packed,0,2)
  const binary=signature[0]===0x1f&&signature[1]===0x8b
    ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : packed
  const source=new Float32Array(binary)
  const byComponent=new Map<string,Fragment[]>()
  for (const fragment of manifest.chunks) {
    const bin=byComponent.get(fragment.component) ?? []
    bin.push(fragment)
    byComponent.set(fragment.component,bin)
  }
  const tiles=new T.Group()
  rig(scene,tiles)
  const shadow=options.shadow ?? studioShadow(scene)
  const p={value:0}, density={value:1}
  const shellMeshes:T.Mesh[]=[]
  const batches:ReturnType<typeof batch>[]=[]
  const materialPairs:MaterialPair[]=[]
  const detachedMaterials=new Set<T.Material>()
  const meshNames=new Map<string,T.Mesh>()
  intact.traverse(node=>{if (node instanceof T.Mesh) meshNames.set(node.name,node)})
  for (const [name,node] of meshNames) {
    const target=end.getObjectByName(name)
    if (!(target instanceof T.Mesh) || Array.isArray(node.material) || Array.isArray(target.material)) {
      throw new Error(`Material handoff mismatch: ${name}`)
    }
    const current=(node.material as Surface).clone()
    const initial=node.material as Surface
    const goal=target.material as Surface
    detachedMaterials.add(initial)
    node.material=current
    const srgbStart=initial.color.clone().convertLinearToSRGB()
    const srgbEnd=goal.color.clone().convertLinearToSRGB()
    materialPairs.push({initial,target:goal,current,srgbStart,srgbEnd})
    const list=byComponent.get(name)
    if (!list) continue
    const tileMaterial=initial.clone()
    fragmentShader(tileMaterial,p,density)
    materialPairs.push({initial,target:goal,current:tileMaterial,srgbStart,srgbEnd})
    const chunks=batch(source,manifest.stride,list)
    batches.push(chunks)
    const surface=new T.Mesh(chunks.geometry,tileMaterial)
    surface.frustumCulled=false
    tiles.add(surface)
    shellMeshes.push(node)
  }
  if (shellMeshes.length !== byComponent.size) throw new Error('Fragment geometry does not match the shell model')
  let lastDensity=-1
  return {
    update(progress,amount) {
      p.value=progress
      density.value=amount
      if(amount!==lastDensity) {
        // Every outer triangle stays present. Only detached pieces submit side and back faces.
        for(const {geometry,ranges} of batches) {
          const selected=ranges.findLast(item=>item.rank<=amount) ?? ranges[0]
          geometry.setDrawRange(0,selected.count)
        }
        lastDensity=amount
      }
      const begin=progress>=.147
      const complete=progress>=.97
      intact.visible=!complete
      end.visible=complete
      tiles.visible=begin&&!complete
      for (const shell of shellMeshes) shell.visible=!begin
      const color=options.colorProgress?.(progress) ?? ramp(.32,.76,progress)
      for (const pair of materialPairs) blend(pair,color)
      shadow.material.opacity=.48+.10*ramp(.20,.45,progress)*(1-ramp(.66,.93,progress))
    },
    dispose(){for (const material of detachedMaterials) material.dispose()},
  }
}
