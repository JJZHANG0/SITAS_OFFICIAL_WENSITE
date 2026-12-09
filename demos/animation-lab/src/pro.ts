import * as T from 'three'
import { cameraBasis, mix, model, ramp, rig, stable, studioShadow, urls, type Layer, type View } from './stage'

const strands=55
const segments=18
type Options = { basic?: T.Group; pro?: Promise<[T.Object3D,T.Object3D]>; shadow?: ReturnType<typeof studioShadow>; fitAboveText?: boolean }
export async function proReveal({scene,camera,rim}: View, options: Options = {}): Promise<Layer> {
  const [basic,[ivory,graphite]]=await Promise.all([
    options.basic ?? model(urls.black).then(asset=>rig(scene,asset.scene)),
    options.pro ?? Promise.all([model(urls.ivory).then(asset=>asset.scene),model(urls.graphite).then(asset=>asset.scene)]),
  ])
  const primary=rig(scene,ivory)
  const secondary=rig(scene,graphite)
  for (const product of [ivory,graphite]) {
    // Detached reference accessory stays out of the two-device presentation.
    product.traverse(node=>{if (node.name.includes('Detached_Optical_Adapter_Ring')) node.visible=false})
  }
  const shadow=options.shadow ?? studioShadow(scene), heroShadow=studioShadow(scene), secondShadow=studioShadow(scene)
  const coords=new Float32Array(strands*segments*6)
  const tone=new Float32Array(strands*segments*6)
  const geometry=new T.BufferGeometry()
  const positions=new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(tone,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('color',colors)
  const material=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false})
  const lines=new T.LineSegments(geometry,material)
  lines.frustumCulled=false
  scene.add(lines)
  let basis=cameraBasis(camera)
  let halfWidth=1
  const motion=new T.Vector3()
  const point=new T.Vector3()
  const center=new T.Vector3(0,.42,0)
  let rimBase=2.2
  function resize(){
    basis=cameraBasis(camera)
    halfWidth=camera.position.distanceTo(new T.Vector3(0,.56,0))*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.aspect
  }
  resize()
  function position(root: T.Group, x: number, h: number, depth: number) {
    root.position.copy(motion.set(0,h,0)).addScaledVector(basis.right,x).addScaledVector(basis.back,depth)
  }
  function contact(target: ReturnType<typeof studioShadow>, root:T.Group,opacity:number) {
    target.position.x=root.position.x
    target.position.z=root.position.z
    target.material.opacity=opacity
  }
  return {
    resize,
    theme(mode) {
      rimBase=mode==='light'?1.5:2.2
      const ink = new T.Color(mode==='light'?'#5f8070':'#a5bdb0')
      for(let i=0;i<tone.length;i+=6){
        ink.clone().multiplyScalar(.68+stable(i)*.27).toArray(tone,i)
        ink.clone().multiplyScalar(.62+stable(i+1)*.30).toArray(tone,i+3)
      }
      colors.needsUpdate=true
    },
    update(p,density) {
      const leave=ramp(.19,.57,p)
      const arrival=ramp(.34,.87,p)
      const echo=ramp(.43,.94,p)
      const edge=ramp(.30,.65,p)*(1-ramp(.75,.98,p))
      const narrow=camera.aspect<1.15
      const stacked=camera.aspect<.8&&options.fitAboveText
      const heroX=halfWidth*(stacked?-.22:narrow?.10:.29)
      const secondX=halfWidth*(stacked?.36:narrow?.49:.67)
      const raise=stacked?.14:0
      position(basic,-(halfWidth+.70)*leave,.13,0)
      position(primary,mix(halfWidth+.60,heroX,arrival),mix(.064,.12+raise,arrival),mix(-.28,.07,arrival))
      position(secondary,mix(halfWidth+1.15,secondX,echo),mix(.20,.265+raise,echo),mix(-.55,-.38,echo))
      basic.visible=p<.57
      primary.visible=p>=.34
      secondary.visible=p>=.43
      primary.rotation.y=mix(-.52,.02,ramp(.47,.96,p))
      secondary.rotation.y=mix(-.69,.11,ramp(.51,.97,p))
      contact(shadow,basic,.48*(1-leave))
      contact(heroShadow,primary,arrival*.46)
      contact(secondShadow,secondary,echo*.33)
      rim.intensity=rimBase+(p>=.20?edge*2.05:0)
      material.opacity=ramp(.205,.35,p)*(1-ramp(.62,.95,p))*.40
      lines.visible=material.opacity>.006
      const count=Math.ceil(strands*density)
      geometry.setDrawRange(0,count*segments*2)
      if (!lines.visible) return
      const length=ramp(.22,.70,p)
      for(let i=0;i<count;i++){
        const y=(stable(i+347)-.5)*.58
        const z=(stable(i+471)-.53)*.47
        const start=-(halfWidth*.70)*(1-ramp(.44,.91,p))
        const reach=halfWidth*(.3+stable(i+256)*.65)*length
        for(let j=0;j<segments;j++){
          for(let endPoint=0;endPoint<2;endPoint++){
            const t=(j+endPoint)/segments
            const x=mix(start,reach,t)+(stable(i+587)-.5)*.23
            point.copy(center).addScaledVector(basis.right,x).addScaledVector(basis.up,
              y*(.24+t*.76)+Math.sin(t*Math.PI+.42)*(.045+stable(i)*.13))
              .addScaledVector(basis.back,z+.17*Math.sin(t*2.3))
            point.toArray(coords,(i*segments+j)*6+endPoint*3)
          }
        }
      }
      positions.needsUpdate=true
    },
  }
}
