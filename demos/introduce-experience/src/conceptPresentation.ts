import * as T from 'three'
import { ConvexHull } from 'three/addons/math/ConvexHull.js'
import type { Concept } from './concepts'

type ConceptBounds = {x:number;y:number;height:number}
type Composition = Partial<Record<Concept,ConceptBounds>>
export type PresentConcepts = (bounds?:Composition,weight?:number)=>void

// Keep the photography aligned with its 3D product even when the viewport or camera changes.
export function productHull(root:T.Group) {
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const vertices:T.Vector3[]=[]
  root.traverseVisible(node=>{
    if(!(node instanceof T.Mesh))return
    const position=node.geometry.getAttribute('position')
    const matrix=inverse.clone().multiply(node.matrixWorld)
    for(let i=0;i<position.count;i++)vertices.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix))
  })
  const outline=new Set<T.Vector3>()
  for(const face of new ConvexHull().setFromPoints(vertices).faces) {
    outline.add(face.edge.head().point)
    outline.add(face.edge.next.head().point)
    outline.add(face.edge.prev.head().point)
  }
  return outline
}

export function conceptBounds(outline:Set<T.Vector3>,root:T.Group,camera:T.PerspectiveCamera):ConceptBounds {
  root.updateWorldMatrix(true,false)
  const matrix=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(root.matrixWorld)
  const vertex=new T.Vector3()
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
  for(const point of outline) {
    vertex.copy(point).applyMatrix4(matrix)
    left=Math.min(left,vertex.x)
    right=Math.max(right,vertex.x)
    top=Math.max(top,vertex.y)
    bottom=Math.min(bottom,vertex.y)
  }
  return {x:50+25*(left+right),y:50-25*(top+bottom),height:50*(top-bottom)}
}
