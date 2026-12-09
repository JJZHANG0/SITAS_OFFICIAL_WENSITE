import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export { stable } from './terminalGrid'
export { urls } from './sceneAssets'

export type Theme = 'light' | 'dark'
export type Quality = 'low' | 'balanced' | 'high'
export type Demo = 'a' | 'b' | 'c'
export type Metrics = { cpuMs: number; calls: number; triangles: number; points: number; pixelRatio: number }
export type Layer = {
  update: (progress: number, density: number, fragmentDensity?: number) => void
  resize?: () => void
  theme?: (mode: Theme) => void
  dispose?: () => void
}
export type View = { scene: T.Object3D; camera: T.PerspectiveCamera; rim: T.DirectionalLight }

export const METRES_TO_SCENE = 10
export const MODEL_LIFT = .13
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export function ramp(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start))
  return t*t*(3-2*t)
}
export const mix = (a: number, b: number, t: number) => a + (b-a)*t
const loader = new GLTFLoader()
export async function model(url:string, bytes?:ArrayBuffer) {
  const gltf=bytes
    ? await loader.parseAsync(bytes, new URL('.', new URL(url, document.baseURI)).href)
    : await loader.loadAsync(url)
  gltf.scene.traverse(node=>{
    if (!(node instanceof T.Mesh) || node.geometry.hasAttribute('uv') || node.geometry.hasAttribute('tangent')) return
    for (const material of Array.isArray(node.material)?node.material:[node.material]) {
      // glTF Anisotropy needs a tangent frame. CAD primitives carry positions/normals only.
      if (material instanceof T.MeshPhysicalMaterial && material.anisotropy>0) material.anisotropy=0
    }
  })
  return gltf
}
export async function asset(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status})`)
  return response
}

export function rig(scene: T.Object3D, object: T.Object3D) {
  const root = new T.Group()
  root.scale.setScalar(METRES_TO_SCENE)
  root.position.y = MODEL_LIFT
  root.add(object)
  scene.add(root)
  return root
}

export function cameraBasis(camera: T.PerspectiveCamera) {
  camera.updateMatrixWorld()
  return {
    right: new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),
    up: new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),
    back: new T.Vector3().setFromMatrixColumn(camera.matrixWorld,2),
  }
}

export function studioShadow(scene: T.Object3D) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')
  const gradient = ctx.createRadialGradient(64,64,0,64,64,63)
  gradient.addColorStop(0,'rgba(15,25,21,.61)')
  gradient.addColorStop(.36,'rgba(17,26,22,.34)')
  gradient.addColorStop(1,'rgba(17,26,22,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,128,128)
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent:true, depthWrite:false, opacity:.59 })
  const plane = new T.Mesh(new T.PlaneGeometry(1.5,.92), mat)
  plane.rotation.x = -Math.PI/2
  plane.position.y = -.015
  scene.add(plane)
  return plane
}

export function disposeScene(scene: T.Scene) {
  const materials = new Set<T.Material>()
  const geometries = new Set<T.BufferGeometry>()
  scene.traverse(node => {
    if (!('geometry' in node) || !('material' in node)) return
    const mesh = node as T.Mesh
    geometries.add(mesh.geometry)
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(mat)
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) {
    for (const texture of Object.values(material)) if (texture instanceof T.Texture) texture.dispose()
    material.dispose()
  }
}

function softboxEnvironment(renderer:T.WebGLRenderer) {
  const width=256,height=128
  const pixels=new Float32Array(width*height*4)
  const key=new T.Vector3(-.63,.53,.57).normalize()
  const rim=new T.Vector3(.69,.45,-.55).normalize()
  const fill=new T.Vector3(.41,.10,.9).normalize()
  const direction=new T.Vector3()
  for(let y=0;y<height;y++){
    const phi=(y+.5)*Math.PI/height
    for(let x=0;x<width;x++){
      const theta=(x+.5)*2*Math.PI/width
      direction.set(-Math.sin(phi)*Math.cos(theta),-Math.cos(phi),Math.sin(phi)*Math.sin(theta))
      const softKey=2.55*Math.exp(6.4*(direction.dot(key)-1))
      const softRim=1.68*Math.exp(9.8*(direction.dot(rim)-1))
      const whiteCard=.74*Math.exp(3.1*(direction.dot(fill)-1))
      const diffuse=.155+.20*Math.max(0,direction.y)
      const i=(y*width+x)*4
      pixels[i]=diffuse+softKey+softRim*.93+whiteCard*.94
      pixels[i+1]=diffuse+softKey*.94+softRim+whiteCard
      pixels[i+2]=diffuse+softKey*.86+softRim*.95+whiteCard*.96
      pixels[i+3]=1
    }
  }
  const input=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.FloatType)
  input.mapping=T.EquirectangularReflectionMapping
  input.colorSpace=T.LinearSRGBColorSpace
  input.needsUpdate=true
  const generator=new T.PMREMGenerator(renderer)
  const environment=generator.fromEquirectangular(input)
  input.dispose()
  generator.dispose()
  return environment
}

export async function stage(canvas: HTMLCanvasElement, id: Demo | ((view: View) => Promise<Layer>), onResize: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'high-performance' })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = .96
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(29,1,.1,30)
  const focus = id==='a' ? new T.Vector3(-.09,.81,.55) : new T.Vector3(0,.56,0)
  camera.userData.focus=focus
  const offset = new T.Vector3(-1.96,.84,2.69).multiplyScalar(id==='a'?1.13:1)
  camera.position.copy(focus).add(offset)
  const environment = softboxEnvironment(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = .49
  const key = new T.DirectionalLight('#fff1dd',2.8)
  key.position.set(-3,5,4)
  const fill = new T.HemisphereLight('#e9ece3','#4b5147',1.25)
  const rim = new T.DirectionalLight('#e0f2e5',2.5)
  rim.position.set(3,2.8,-4)
  scene.add(key,fill,rim)
  let quality: Quality = 'balanced'
  let layer: Layer
  function resize() {
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    camera.aspect = width/height
    const distance = Math.max(1, .88 / camera.aspect)
    camera.position.copy(offset).multiplyScalar(distance).add(focus)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const limit = quality === 'high' ? 1.65 : quality === 'low' ? .75 : 1.15
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1,quality==='high'?1.35:1),limit))
    renderer.setSize(width,height,false)
    layer?.resize?.()
  }
  function theme(mode: Theme) {
    const light = mode === 'light'
    key.color.set(light ? '#fff2df' : '#e4eee9')
    key.intensity = light ? 2.18 : 1.76
    fill.color.set(light ? '#edeee7' : '#d2e1d7')
    fill.intensity = light ? 1.08 : .86
    rim.color.set(light ? '#e4eee1' : '#cfe8d7')
    rim.intensity = light ? 1.5 : 2.2
    scene.environmentIntensity = light ? .76 : .70
    layer?.theme?.(mode)
  }
  resize()
  try {
    const view = {scene,camera,rim}
    if (id === 'a') layer = await (await import('./materialization')).materialization(view)
    else if (id === 'b') layer = await (await import('./fragments')).fragments(view)
    else if (id === 'c') layer = await (await import('./pro')).proReveal(view)
    else layer = await id(view)
    await renderer.compileAsync(scene,camera)
  } catch (error) {
    disposeScene(scene)
    environment.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  const observer = new ResizeObserver(() => { resize(); onResize() })
  observer.observe(canvas)
  return {
    draw(progress: number, density: number, fragmentDensity?: number): Metrics {
      const before = performance.now()
      layer.update(progress,density,fragmentDensity)
      renderer.render(scene,camera)
      return {cpuMs: performance.now()-before,calls: renderer.info.render.calls,
        triangles:renderer.info.render.triangles,
        points:renderer.info.render.points, pixelRatio:renderer.getPixelRatio()}
    },
    resources() {
      return {geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures}
    },
    quality(next: Quality) {
      if (quality === next) return
      quality = next
      resize()
    },
    theme,
    dispose() {
      observer.disconnect()
      layer.dispose?.()
      disposeScene(scene)
      environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
