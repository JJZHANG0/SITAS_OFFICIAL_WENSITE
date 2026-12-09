import * as T from 'three'
import { fragments } from '../../animation-lab/src/fragments'
import { materialization } from '../../animation-lab/src/materialization'
import { proReveal } from '../../animation-lab/src/pro'
import { model, MODEL_LIFT, rig, studioShadow, type Layer, type Theme, type View } from '../../animation-lab/src/stage'
import { introduceAsset, introduceAssets } from './assets'
import { bounds, dataTime, ease, fragmentTime, framing, portion, proTime, remap, scenes } from './timeline'

type Variants = {
  extensions?: {KHR_materials_variants?: {variants: {name:string}[]}}
  meshes: {primitives:{extensions?:{KHR_materials_variants?:{
    mappings:{material:number; variants:number[]}[]
  }}}[]}[]
}
async function readModel(url:string) {
  return model(url, await (await introduceAsset(url)).arrayBuffer())
}

async function readAsset(url:string) {
  return new Response(await introduceAsset(url))
}

// The second finish shares every geometry buffer. Only the authored glTF variant materials change.
async function cloneVariant(asset:Awaited<ReturnType<typeof model>>,name:string) {
  const parser=asset.parser
  const doc=parser.json as Variants
  const variant=doc.extensions?.KHR_materials_variants?.variants.findIndex(item=>item.name===name)
  if(variant==null||variant<0) throw new Error('Missing material variant: '+name)
  const copy=asset.scene.clone(true)
  const originals:T.Mesh[]=[], clones:T.Mesh[]=[]
  asset.scene.traverse(node=>{if(node instanceof T.Mesh)originals.push(node)})
  copy.traverse(node=>{if(node instanceof T.Mesh)clones.push(node)})
  let mapped=0
  await Promise.all(originals.map(async (original,i)=>{
    const reference=parser.associations.get(original)
    if(reference?.meshes==null)return
    const primitive=doc.meshes[reference.meshes].primitives[reference.primitives??0]
    const mapping=primitive.extensions?.KHR_materials_variants?.mappings.find(item=>item.variants.includes(variant))
    if(!mapping)return
    const material=await parser.getDependency('material',mapping.material) as T.Material
    if(material instanceof T.MeshPhysicalMaterial && !original.geometry.hasAttribute('uv') && !original.geometry.hasAttribute('tangent')){
      material.anisotropy=0
    }
    clones[i].material=material
    mapped++
  }))
  if(!mapped)throw new Error('No mapped GLB surfaces for '+name)
  return copy
}

export async function sequence(view:View):Promise<Layer> {
  const {scene,camera,rim}=view
  const world=new T.Group()
  world.name='SITAS | continuous experience'
  scene.add(world)
  const opticalField=new T.Group(), tiles=new T.Group(), revealStage=new T.Group()
  world.add(opticalField,tiles,revealStage)
  const focus=new T.Vector3()
  const exploded=new T.Vector3(...framing.exploded), assembled=new T.Vector3(...framing.assembled)
  const offset=new T.Vector3(...framing.offset), up=new T.Vector3(0,1,0)
  let last=-1
  let previousAssembly=-1
  let mode:Theme='dark'
  function setCamera(p:number) {
    const dolly=ease(p,...bounds.framing)
    const profile=Math.sin(Math.PI*portion(p,.49,.63))**2
    focus.copy(exploded).lerp(assembled,dolly)
    focus.x-=profile*.10
    const scale=Math.max(1,.9/camera.aspect)*(1.25-.25*dolly-.045*profile)
    camera.position.copy(offset).applyAxisAngle(up,-profile*.15).multiplyScalar(scale).add(focus)
    camera.userData.focus=focus
    camera.fov=framing.fov
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  setCamera(0)
  const [basicData,samples,proData,metadata,vertices]=await Promise.all([
    readModel(introduceAssets.assembly),
    readAsset(introduceAssets.samples),
    readModel(introduceAssets.pro),
    readAsset(introduceAssets.fragments),
    readAsset(introduceAssets.vertices),
  ])
  const white=rig(world,basicData.scene)
  const black=rig(world,await cloneVariant(basicData,'Black Edition'))
  const shadow=studioShadow(world)
  const proModels=cloneVariant(proData,'B_GraphiteBody_IvoryCrown')
    .then((graphite):[T.Object3D,T.Object3D]=>[proData.scene,graphite])
  const [fragmentLayer,proLayer]=await Promise.all([
    fragments({...view,scene:tiles},{
      white,black,shadow,metadata,vertices,colorProgress:p=>ease(p,.519,.730),
    }),
    proReveal({...view,scene:revealStage},{basic:black,pro:proModels,shadow,fitAboveText:true}),
  ])
  const dataLayer=await materialization({...view,scene:opticalField},{model:basicData,samples,root:white,shadow,softOrigin:true})
  const nextPose=()=> {
    // At the file's assembled endpoint, the animated White and the untouched Black variant
    // have exactly the same local transform hierarchy.
    dataLayer.seekAssembly(1)
    white.updateMatrixWorld(true)
    black.updateMatrixWorld(true)
    white.traverse(node=>{
      if(!(node instanceof T.Mesh))return
      const match=black.getObjectByName(node.name)
      if(!(match instanceof T.Mesh)||match.geometry!==node.geometry||
        match.matrixWorld.elements.some((value,i)=>Math.abs(value-node.matrixWorld.elements[i])>1e-5)) {
        throw new Error('Basic pose/geometry handoff mismatch: '+node.name)
      }
    })
  }
  nextPose()
  dataLayer.seekAssembly(0)
  function resize() {
    setCamera(0)
    dataLayer.resize?.()
    setCamera(1)
    proLayer.resize?.()
    setCamera(Math.max(0,last))
  }
  resize()
  return {
    resize,
    theme(theme) {
      mode=theme
      dataLayer.theme?.(theme)
      proLayer.theme?.(theme)
    },
    update(p,density,fragmentDensity=density) {
      setCamera(p)
      const assemblyTime=portion(p,...bounds.assembly)
      if(assemblyTime!==previousAssembly) {
        dataLayer.seekAssembly(assemblyTime)
        previousAssembly=assemblyTime
      }
      const assemblyStart=scenes[2].start
      const fragmentStart=scenes[4].start
      const proStart=scenes[5].start
      const inData=p<assemblyStart
      const inFragments=p>=fragmentStart&&p<proStart
      const inPro=p>=proStart
      const [showLines,fullLines,releaseLines,hideLines]=bounds.whiteDetail
      const residue=ease(p,showLines,fullLines)*(1-ease(p,releaseLines,hideLines))
      opticalField.visible=inData||residue>0
      tiles.visible=inFragments
      revealStage.visible=inPro

      shadow.position.set(0,-.015,.44*(1-ease(p,...bounds.framing)))
      black.position.set(0,MODEL_LIFT,0)
      rim.intensity=(mode==='light'?1.5:2.2)+ease(p,.77,.812)*(1-ease(p,.825,.83))*.23
      if(last>=fragmentStart&&p<fragmentStart) fragmentLayer.update(0,fragmentDensity)

      if(inData) {
        const origin=portion(p,...bounds.origin)
        dataLayer.origin(origin<1?Math.sin(Math.PI*origin)**2:0)
        dataLayer.update(remap(p,dataTime),density)
        black.visible=false
      } else {
        if(last<assemblyStart)dataLayer.update(1,density)
        if(residue>0)dataLayer.residue(residue,portion(p,showLines,hideLines))
        if(inFragments) fragmentLayer.update(remap(p,fragmentTime),fragmentDensity)
        else if(inPro) {
          white.visible=false
          proLayer.update(remap(p,proTime),density)
        } else {
          white.visible=true
          black.visible=false
          shadow.material.opacity=.48+.07*(1-ease(p,.43,.53))
        }
      }
      last=p
    },
    dispose() {
      dataLayer.dispose?.()
      fragmentLayer.dispose?.()
      proLayer.dispose?.()
    },
  }
}
