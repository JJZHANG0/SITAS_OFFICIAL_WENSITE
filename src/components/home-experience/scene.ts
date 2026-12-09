import * as T from 'three'
import { materialization } from '../../../demos/animation-lab/src/materialization'
import { asset, model, rig, studioShadow, urls, type Layer, type View } from '../../../demos/animation-lab/src/stage'
import { bounds, dataTime, ease, framing, portion, remap } from '../../../demos/introduce-experience/src/timeline'
import { introduceAsset, introduceAssets, studioProAsset } from '../../../demos/introduce-experience/src/assets'
import { beyondSurface, dissolveSurface, sampleSurface, surfaceFragments, surfaceMeshes } from './surfaceTransition'
import { homeTimelineProgress, homeTimelineStart, introduceProductProgress, productProgress, productStart, productTiming } from './timeline'
import { productArtwork } from './artwork'
import { loadProductPhotos, productPhoto } from './photoSurfaces'

const basicAsset = new URL('../../../demos/introduce-experience/assets/basic-home.glb', import.meta.url).href
const fragmentCount = 2000
const productEye = new T.Vector3(-2.18,1.02,2.43)
const across = new T.Vector3().crossVectors(new T.Vector3(0,1,0),productEye).normalize()
const vertical = new T.Vector3().crossVectors(productEye,across).normalize()
const productFov = 14

type VariantData = {
  extensions: { KHR_materials_variants: { variants: { name: string }[] } }
  meshes: { primitives: { extensions?: { KHR_materials_variants?: { mappings: {material:number; variants:number[]}[] } } }[] }[]
}

async function edition(asset: Awaited<ReturnType<typeof model>>, name: string) {
  const doc = asset.parser.json as VariantData
  const variant = doc.extensions.KHR_materials_variants.variants.findIndex(entry=>entry.name===name)
  if (variant < 0) throw new Error('Missing SITAS material variant: '+name)
  const copy = asset.scene.clone(true)
  const from = surfaceMeshes(asset.scene)
  const to = surfaceMeshes(copy)
  await Promise.all(from.map(async (mesh,index) => {
    const reference = asset.parser.associations.get(mesh)
    if (reference?.meshes == null) return
    const primitive = doc.meshes[reference.meshes].primitives[reference.primitives??0]
    const mapping = primitive.extensions?.KHR_materials_variants?.mappings.find(entry=>entry.variants.includes(variant))
    if (mapping) {
      to[index].material = await asset.parser.getDependency('material',mapping.material) as T.MeshStandardMaterial
      asset.parser.assignFinalMaterial(to[index])
    }
  }))
  return copy
}

function removeAccessory(product: T.Object3D) {
  product.getObjectByProperty('name','Pro_Detached_Optical_Adapter_Ring')?.removeFromParent()
}

function outline(product:T.Group) {
  const bounds = new T.Box2()
  const vertex = new T.Vector3()
  const projected = new T.Vector2()
  for(const mesh of surfaceMeshes(product)) {
    const positions=mesh.geometry.attributes.position
    for(let i=0;i<positions.count;i++) {
      vertex.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld)
      bounds.expandByPoint(projected.set(vertex.dot(across),vertex.dot(vertical)))
    }
  }
  return bounds
}

function fitPro(pro: T.Group, target: T.Box2) {
  const source = outline(pro)
  const scale = (target.max.y-target.min.y)/(source.max.y-source.min.y)
  const center = target.getCenter(new T.Vector2()).x
  const sourceCenter = source.getCenter(new T.Vector2()).x
  pro.scale.multiplyScalar(scale)
  pro.position.multiplyScalar(scale)
    .addScaledVector(across,center-sourceCenter*scale)
    .addScaledVector(vertical,target.min.y-source.min.y*scale)
}

function screenLights(product:T.Group) {
  const tick:T.MeshStandardMaterial[] = []
  const signed:T.MeshStandardMaterial[] = []
  const glass:T.MeshStandardMaterial[] = []
  for(const mesh of surfaceMeshes(product)){
    const label = mesh.name
    const signals = /Green_Signature_Mark/.test(label) ? tick : /Display_SIGNED/.test(label) ? signed : undefined
    if (signals) {
      mesh.material.transparent = true
      mesh.material.depthWrite = false
      signals.push(mesh.material)
    }
    if (/Display_Cover_Glass/.test(label)) glass.push(mesh.material)
  }
  if (!tick.length || !signed.length || !glass.length) throw new Error('Missing SITAS Pro screen components')
  return (progress:number) => {
    for(const material of glass){
      material.emissive.setRGB(.20,.29,.24)
      material.emissiveIntensity = ease(progress,...productTiming.glass) * .06
    }
    for(const material of tick) material.opacity = ease(progress,...productTiming.tick)
    for(const material of signed) material.opacity = ease(progress,...productTiming.signed)
  }
}

async function productScene(view: View, experience: 'home' | 'introduce'): Promise<Layer> {
  const { scene, camera, rim } = view
  const introduce = experience==='introduce'
  const sceneStart = introduce ? 0 : homeTimelineStart
  async function loadModel(url:string) {
    return introduce ? model(url,await (await introduceAsset(url)).arrayBuffer()) : model(url)
  }
  const [basic,pro,samples,photos] = await Promise.all([
    loadModel(introduce ? introduceAssets.assembly : basicAsset),
    loadModel(studioProAsset),
    introduce ? introduceAsset(urls.samples).then(blob=>new Response(blob)) : asset(urls.samples),
    loadProductPhotos(),
  ])
  const [blackEdition,graphiteEdition] = await Promise.all([
    edition(basic,'Black Edition'),
    edition(pro,'B_GraphiteBody_IvoryCrown'),
  ])
  const left = new T.Group()
  const right = new T.Group()
  const origin = new T.Group()
  left.name = 'White Basic → ivory-body Pro'
  right.name = 'Black Basic → graphite-body Pro'
  scene.add(left,right,origin)
  const white = rig(left,basic.scene)
  const black = rig(right,blackEdition)
  removeAccessory(pro.scene)
  removeAccessory(graphiteEdition)
  const ivory = rig(left,pro.scene)
  const graphite = rig(right,graphiteEdition)
  const oldShadow = studioShadow(origin)
  const leftContact = studioShadow(left)
  const rightContact = studioShadow(right)
  const front = await materialization({...view, scene:origin}, {
    model:basic, samples, root:white, shadow:oldShadow, softOrigin:introduce,
    terminalCenter:introduce ? framing.exploded : undefined,
  })
  front.seekAssembly(1)
  scene.updateMatrixWorld(true)
  const assembledBox = new T.Box3().setFromObject(white,true)
  const assembledCenter = assembledBox.getCenter(new T.Vector3())
  const basicOutline = outline(white)
  const imageCenter = basicOutline.getCenter(new T.Vector2())
  assembledCenter.addScaledVector(across,imageCenter.x-assembledCenter.dot(across))
  assembledCenter.addScaledVector(vertical,imageCenter.y-assembledCenter.dot(vertical))
  const body = {bottom:assembledBox.min.y,height:assembledBox.getSize(new T.Vector3()).y}
  for(const item of [ivory,graphite]) fitPro(item,basicOutline)
  for(const shadow of [leftContact,rightContact]){
    shadow.scale.set(.61,.57,1)
    shadow.position.set(assembledCenter.x,assembledBox.min.y-.012,assembledCenter.z)
  }
  scene.updateMatrixWorld(true)

  const outerBasic = /Outer_Housing|Exterior_Cover|Display_Glass|Switch_Face|Switch_Metal_Body|Button_Face|Button_Metal_Body|Flush_Cover_Inserts/
  const leftParticles = surfaceFragments(left,
    sampleSurface(left,surfaceMeshes(white).filter(mesh=>outerBasic.test(mesh.name)),body,fragmentCount,381),
    sampleSurface(left,surfaceMeshes(ivory),body,fragmentCount,1169), 441)
  const rightParticles = surfaceFragments(right,
    sampleSurface(right,surfaceMeshes(black).filter(mesh=>outerBasic.test(mesh.name)),body,fragmentCount,521),
    sampleSurface(right,surfaceMeshes(graphite),body,fragmentCount,1559), 795)
  const whiteFront = dissolveSurface(left,white,body,true)
  const blackFront = dissolveSurface(right,black,body,false)
  const ivoryFront = dissolveSurface(left,ivory,body,false)
  const graphiteFront = dissolveSurface(right,graphite,body,false)
  const illuminate = [screenLights(ivory),screenLights(graphite)]
  const artwork = photos ? {
    white: productPhoto(left,white,productArtwork.white,photos.basic,body,whiteFront),
    black: productPhoto(right,black,productArtwork.black,photos.basic,body,blackFront),
    ivory: productPhoto(left,ivory,productArtwork.ivory,photos.pro,body,ivoryFront),
    graphite: productPhoto(right,graphite,productArtwork.graphite,photos.pro,body,graphiteFront),
  } : null
  front.seekAssembly(0)

  const exploded = new T.Vector3(...framing.exploded)
  const offset = new T.Vector3(...framing.offset)
  const showFocus = new T.Vector3()
  const startPosition = new T.Vector3()
  const showPosition = new T.Vector3()
  const focus = new T.Vector3()
  const leftPosition = new T.Vector3()
  const rightPosition = new T.Vector3()
  let last = -1
  let previousAssembly = -1
  let light = false

  function positionCamera(progress:number){
    const shortLandscape = camera.aspect>=1.6 && window.innerHeight<=520
    const compact = !shortLandscape && (introduce
      ? camera.aspect<=1 || window.innerWidth<=700
      : camera.aspect<=1.25 || window.innerWidth<=900)
    const tallIntroduce = introduce && camera.aspect<=.75
    const shortPhone = tallIntroduce ? 1-ease(window.innerHeight,580,760) : 0
    const compactWidth = tallIntroduce ? 1.49+.22*shortPhone : 1.72
    const pairWidth = compact ? Math.max(compactWidth,camera.aspect*2.06) : Math.max(3.42,camera.aspect*2.10)
    const pairHeight = pairWidth/camera.aspect
    const stageDepth = pairHeight/(2*Math.tan(T.MathUtils.degToRad(productFov/2)))
    const dolly = ease(progress,...bounds.framing)
    const compactLift = tallIntroduce ? -.07-.12*shortPhone : introduce ? -.135 : .12
    const lift = compact ? pairHeight*compactLift : .025
    showFocus.copy(assembledCenter).addScaledVector(vertical,lift)
    showPosition.copy(showFocus).addScaledVector(productEye,stageDepth/productEye.length())
    startPosition.copy(exploded).addScaledVector(offset,1.25*Math.max(1,.9/camera.aspect))
    camera.position.copy(startPosition).lerp(showPosition,dolly)
    focus.copy(exploded).lerp(showFocus,dolly)
    camera.fov=T.MathUtils.lerp(framing.fov,productFov,dolly)
    camera.userData.focus=focus
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    leftPosition.copy(across).multiplyScalar(pairWidth*(compact?-.24:.047))
    rightPosition.copy(across).multiplyScalar(pairWidth*(compact?.24:.292))
    left.position.copy(leftPosition).multiplyScalar(dolly)
    right.position.copy(rightPosition)
  }

  function resize(){
    if(artwork){
      // Project the original assembled meshes with the locked product camera.
      // The matching photographs keep those centers and bottom edges at every viewport size.
      front.seekAssembly(1)
      positionCamera(productStart)
      scene.updateMatrixWorld(true)
      artwork.white.align(camera)
      artwork.black.align(camera)
      artwork.ivory.align(camera,introduce?white:ivory)
      artwork.graphite.align(camera,introduce?black:graphite)
      front.seekAssembly(Math.max(0,previousAssembly))
    }
    positionCamera(sceneStart)
    front.resize?.()
    positionCamera(Math.max(sceneStart,last))
  }
  resize()

  return {
    resize,
    theme(mode){
      light=mode==='light'
      front.theme?.(mode)
      leftParticles.theme(light)
      rightParticles.theme(light)
    },
    update(scrollProgress,density,detail=density){
      const progress = introduce ? scrollProgress : homeTimelineProgress(scrollProgress)
      positionCamera(progress)
      const assembly=portion(progress,...bounds.assembly)
      if(assembly!==previousAssembly){
        front.seekAssembly(assembly)
        previousAssembly=assembly
      }
      if(progress<.30) {
        if(introduce)front.origin(Math.sin(Math.PI*portion(progress,...bounds.origin))**2)
        front.update(remap(progress,dataTime),density)
      } else {
        if(last<.30)front.update(1,density)
        if(introduce) {
          const [show,full,release,hide] = bounds.whiteDetail
          if ((progress>=show && progress<=hide) || (last>=show && last<=hide)) {
            front.residue(ease(progress,show,full)*(1-ease(progress,release,hide)),portion(progress,show,hide))
          }
        }
        white.visible=true
      }

      const q = introduce ? introduceProductProgress(progress) : productProgress(progress)
      const blackBirth = portion(q,...productTiming.black)
      const released = ease(q,...productTiming.release)
      const assembled = ease(q,...productTiming.assemble)
      const transport = portion(q,...productTiming.transfer)
      const revealFront = -.07 + (beyondSurface+.07)*assembled
      const releaseFront = -.07 + (beyondSurface+.07)*released
      const birthFront = -.07 + (beyondSurface+.07)*ease(q,...productTiming.black)
      // The target surface grows in the region the source has already released.
      const build = Math.min(revealFront, releaseFront-.028)
      const target = assembled>=1 ? beyondSurface : build
      whiteFront.release.value=blackFront.release.value=releaseFront
      blackFront.reveal.value=birthFront
      ivoryFront.reveal.value=graphiteFront.reveal.value=target
      const atProducts=progress>=productStart
      black.visible=atProducts && blackBirth>0 && released<1
      if(progress>=.30)white.visible=released<1
      ivory.visible=graphite.visible=atProducts&&assembled>0
      for(const updateLight of illuminate)updateLight(q)
      if(artwork){
        whiteFront.photo.value=ease(progress,productStart,.525)
        blackFront.photo.value=ivoryFront.photo.value=graphiteFront.photo.value=1
        artwork.white.show(whiteFront.photo.value>0&&white.visible)
        artwork.black.show(black.visible)
        artwork.ivory.show(ivory.visible)
        artwork.graphite.show(graphite.visible)
        const tick=ease(q,...productTiming.tick)
        const signed=ease(q,...productTiming.signed)
        const glow=ease(q,...productTiming.glass)*(1-signed)*.055
        artwork.ivory.illuminate(tick,signed,glow)
        artwork.graphite.illuminate(tick,signed,glow)
        white.visible=white.visible&&whiteFront.photo.value<1
        black.visible=ivory.visible=graphite.visible=false
      }
      const maxDensity=atProducts ? detail : 0
      leftParticles.update(-1,releaseFront,target,transport,maxDensity)
      rightParticles.update(blackBirth>0&&blackBirth<1?blackBirth*1.12:-1,releaseFront,target,transport,maxDensity)
      const float = ease(progress,.455,.50)
      if(introduce)oldShadow.position.z=.44*(1-ease(progress,...bounds.framing))
      leftContact.material.opacity=.46*float
      rightContact.material.opacity=.46*ease(q,.16,.30)
      if(progress>=.30)oldShadow.material.opacity=.55*(1-float)
      const baseRim = introduce ? (light?1.5:2.2) : (light?1.55:2.35)
      rim.intensity=baseRim+.18*float
      last=progress
    },
    dispose(){
      front.dispose?.()
      leftParticles.dispose()
      rightParticles.dispose()
      photos?.basic.dispose()
      photos?.pro.dispose()
    },
  }
}

export function homeScene(view:View):Promise<Layer> {
  return productScene(view,'home')
}

export function introduceScene(view:View):Promise<Layer> {
  return productScene(view,'introduce')
}
