import * as T from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'
import { stable } from '../../../demos/animation-lab/src/stage'

export const feather = .035
export const beyondSurface = 1 + feather * 2

export type SurfaceFrame = { bottom: number; height: number }
type Sample = { point: T.Vector3; normal: T.Vector3; color: T.Color; field: number }
type SeededSampler = MeshSurfaceSampler & { setRandomGenerator(random: () => number): MeshSurfaceSampler }
type SurfaceMesh = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>

export function surfaceMeshes(root: T.Object3D) {
  const meshes: SurfaceMesh[] = []
  root.traverse(node => {
    if (node instanceof T.Mesh && node.material.isMeshStandardMaterial && node.geometry.hasAttribute('position')) {
      meshes.push(node)
    }
  })
  return meshes
}

export const fieldShader = `
  float surfaceField(vec3 p, vec2 band) {
    float height = (p.y - band.x) / band.y;
    float noise = sin(p.x*24.0+p.z*19.0) * cos(p.y*21.0-p.x*9.0)
                + .35*sin(dot(p, vec3(59.0, 37.0, 43.0)));
    return clamp(.10 + .77*height + .17*p.x + .07*p.z + .085*noise, 0.0, 1.0);
  }
  float surfaceDither() {
    return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  }
`

function fieldAt(point: T.Vector3, frame: SurfaceFrame) {
  const {x,y,z} = point
  const noise = Math.sin(x*24+z*19)*Math.cos(y*21-x*9) + .35*Math.sin(x*59+y*37+z*43)
  return T.MathUtils.clamp(.10+.77*((y-frame.bottom)/frame.height)+.17*x+.07*z+.085*noise,0,1)
}

export function dissolveSurface(anchor: T.Group, object: T.Object3D, frame: SurfaceFrame, initiallyVisible: boolean) {
  const reveal = {value:initiallyVisible ? beyondSurface : -feather*2}
  const release = {value:-feather*2}
  const photo = {value:0}
  const space = new T.Matrix4().copy(anchor.matrixWorld).invert()
  for (const mesh of surfaceMeshes(object)) {
    const meshToAnchor = new T.Matrix4().multiplyMatrices(space, mesh.matrixWorld)
    // Three clones PBR values and maps. Retain any earlier surface-seal hook explicitly.
    const previous = mesh.material
    const material = previous.clone()
    const configure = previous.onBeforeCompile
    const cacheKey = previous.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      configure.call(material, shader, renderer)
      Object.assign(shader.uniforms, {
        uLocalSurface: {value: meshToAnchor},
        uSurfaceBand: {value: new T.Vector2(frame.bottom, frame.height)},
        uSurfaceReveal: reveal,
        uSurfaceRelease: release,
        uPhotoMix: photo,
      })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uLocalSurface;\nvarying vec3 vLocalSurface;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalSurface=(uLocalSurface*vec4(position,1.0)).xyz;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vLocalSurface;
          uniform vec2 uSurfaceBand;
          uniform float uSurfaceReveal, uSurfaceRelease, uPhotoMix;
          ${fieldShader}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float surfaceRank=surfaceField(vLocalSurface,uSurfaceBand);
          float appear=uSurfaceReveal-surfaceRank;
          float disappear=uSurfaceRelease-surfaceRank;
          float coverage=smoothstep(-${feather},${feather},appear)*(1.0-smoothstep(-${feather},${feather},disappear));
          float dither=surfaceDither();
          if(coverage<=dither || dither<uPhotoMix) discard;
          float edge=1.0-smoothstep(.0,.055,min(abs(appear),abs(disappear)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.42,.375),edge*.21);`)
    }
    material.customProgramCacheKey = () => cacheKey + '|home-surface'
    mesh.material = material
  }
  return {reveal,release,photo}
}

export function sampleSurface(anchor: T.Group, meshes: SurfaceMesh[], frame: SurfaceFrame, count: number, seed: number) {
  const inverse = new T.Matrix4().copy(anchor.matrixWorld).invert()
  let entropy = seed
  let totalArea = 0
  const sources = meshes.map(mesh => {
    const transform = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)
    const sampler = (new MeshSurfaceSampler(mesh) as SeededSampler).setRandomGenerator(() => stable(entropy++)).build()
    const distribution = sampler.distribution!
    totalArea += distribution[distribution.length-1] * Math.pow(Math.abs(transform.determinant()), 2/3)
    return {
      sampler,
      threshold: totalArea,
      transform,
      normal: new T.Matrix3().getNormalMatrix(transform),
      color: mesh.material.color,
    }
  })
  if (totalArea <= 0) throw new Error('Product surface has no sampleable area')
  return Array.from({length:count}, (_,i): Sample => {
    const target = (i + stable(seed+i)) / count * totalArea
    const source = sources.find(item => item.threshold >= target) ?? sources[sources.length-1]
    const point = new T.Vector3()
    const normal = new T.Vector3()
    source.sampler.sample(point, normal)
    point.applyMatrix4(source.transform)
    normal.applyNormalMatrix(source.normal)
    return {point,normal,color:source.color,field:fieldAt(point,frame)}
  })
}

function surfaceOrder(a: Sample, b: Sample) {
  const band = Math.floor(a.field*18)-Math.floor(b.field*18)
  return band || Math.atan2(a.point.z,a.point.x)-Math.atan2(b.point.z,b.point.x)
}

export function surfaceFragments(anchor: T.Group, from: Sample[], to: Sample[], seed: number) {
  from.sort(surfaceOrder)
  to.sort(surfaceOrder)
  const order = from.map((_,index) => index).sort((a,b) => stable(a+seed)-stable(b+seed))
  const geometry = new T.InstancedBufferGeometry()
  const tile = new T.BoxGeometry(1,1,1)
  geometry.index = tile.index
  geometry.setAttribute('position', tile.attributes.position)
  geometry.setAttribute('normal', tile.attributes.normal)
  const buffer = (name: string, size: number, values:(index:number)=>number[]) => {
    geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(order.flatMap(values)),size))
  }
  buffer('aFrom',3,i=>from[i].point.toArray())
  buffer('aTo',3,i=>to[i].point.toArray())
  buffer('aNormal',3,i=>from[i].normal.toArray())
  buffer('aFromColor',3,i=>from[i].color.toArray())
  buffer('aToColor',3,i=>to[i].color.toArray())
  buffer('aField',3,i=>[from[i].field,to[i].field,stable(seed+i)])
  const uniforms = {
    uArrival: {value:-1},
    uRelease: {value:-1},
    uBuild: {value:-1},
    uTravel: {value:0},
    uLightTheme: {value:0},
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aFrom, aTo, aNormal, aFromColor, aToColor, aField;
      uniform float uArrival, uRelease, uBuild, uTravel, uLightTheme;
      varying vec3 vTileColor; varying float vCoverage;
      void main() {
        float seed=aField.z;
        vec3 drift=aNormal*(.048+seed*.125)+vec3((seed-.5)*.10,.04*sin(seed*61.0),.035*cos(seed*37.0));
        vec3 point;
        float scale;
        if(uArrival>=0.0) {
          float delta=uArrival-aField.x;
          float landing=smoothstep(-.27,.045,delta);
          point=aFrom+drift*(1.0-landing);
          vCoverage=smoothstep(-.33,-.105,delta)*(1.0-smoothstep(.015,.145,delta));
          vTileColor=mix(aFromColor,vec3(.15,.17,.155),.58);
          scale=.94;
        } else {
          float loosen=smoothstep(-.087,.105,uRelease-aField.x);
          float land=smoothstep(-.13,.065,uBuild-aField.y);
          float travel=smoothstep(.04+seed*.17,.96,uTravel)*smoothstep(.02,.72,loosen);
          float air=loosen*(1.0-land);
          vec3 arc=drift*(.72+.64*sin(travel*3.14159));
          point=mix(aFrom,aTo,travel)+arc*air;
          vCoverage=smoothstep(0.0,.46,loosen)*(1.0-smoothstep(.27,1.0,land));
          vTileColor=mix(aFromColor,aToColor,travel);
          vTileColor=mix(vTileColor,vec3(.29,.30,.26),.20*sin(travel*3.14159));
          scale=.75+air*.43;
        }
        float angle=seed*6.283+uTravel*2.4;
        mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec3 shape=position;
        shape.xy=turn*shape.xy;
        float size=(.007+seed*.011)*scale;
        shape*=vec3(1.25,.68,.40)*size;
        float light=.75+.23*abs(dot(normalize(normal),normalize(vec3(-.4,.7,.5))));
        vTileColor=max(vTileColor,vec3(.08,.10,.09))*light;
        vTileColor=mix(vTileColor,vec3(.39,.43,.38),.08+.06*(1.0-uLightTheme));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point+shape,1.0);
      }`,
    fragmentShader: `
      varying vec3 vTileColor; varying float vCoverage;
      void main(){
        if(vCoverage<.02) discard;
        gl_FragColor=vec4(vTileColor,vCoverage*.89);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  anchor.add(mesh)
  return {
    update(arrival:number,release:number,build:number,travel:number,density:number) {
      mesh.visible = arrival>=0 || (release>=0 && build<beyondSurface)
      uniforms.uArrival.value = arrival
      uniforms.uRelease.value = release
      uniforms.uBuild.value = build
      uniforms.uTravel.value = travel
      geometry.instanceCount = Math.ceil(from.length*density)
    },
    theme(light:boolean) { uniforms.uLightTheme.value = light ? 1 : 0 },
    dispose() { tile.dispose() },
  }
}
