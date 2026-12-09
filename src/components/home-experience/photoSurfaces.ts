import * as T from 'three'
import { productArtwork, type ProductArtwork } from './artwork'
import { feather, fieldShader, surfaceMeshes, type SurfaceFrame } from './surfaceTransition'

export async function loadProductPhotos() {
  const loader = new T.TextureLoader()
  const results = await Promise.allSettled([
    loader.loadAsync(productArtwork.white.image.src),
    loader.loadAsync(productArtwork.ivory.image.src),
  ])
  const [basic,pro] = results
  if (basic.status!=='fulfilled'||pro.status!=='fulfilled') {
    for(const result of results) if(result.status==='fulfilled') result.value.dispose()
    return null
  }
  for(const texture of [basic.value,pro.value]) {
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
  }
  return {basic:basic.value,pro:pro.value}
}

type Frontier = {reveal:{value:number};release:{value:number};photo:{value:number}}
const emptyRect = [0,0,0,0] as const

export function productPhoto(
  anchor:T.Group, product:T.Group, artwork:ProductArtwork, sheet:T.Texture, frame:SurfaceFrame, frontier:Frontier,
) {
  const [left,top,right,bottom] = artwork.crop
  const cropWidth = right-left
  const cropHeight = bottom-top
  const positions = new T.BufferAttribute(new Float32Array(12),3)
  const geometry = new T.PlaneGeometry(1,1)
  geometry.setAttribute('position',positions)
  const tick = {value:1}
  const signed = {value:1}
  const glow = {value:0}
  const material = new T.ShaderMaterial({
    uniforms: {
      uImage: {value:sheet},
      uPixels: {value:new T.Vector2(artwork.image.width,artwork.image.height)},
      uCrop: {value:new T.Vector4(left,top,right,bottom)},
      uSurfaceBand: {value:new T.Vector2(frame.bottom,frame.height)},
      uSurfaceReveal: frontier.reveal,
      uSurfaceRelease: frontier.release,
      uPhotoMix: frontier.photo,
      uTickRect: {value:new T.Vector4(...(artwork.tick??emptyRect))},
      uSignedRect: {value:new T.Vector4(...(artwork.signed??emptyRect))},
      uTick: tick,
      uSigned: signed,
      uGlow: glow,
    },
    toneMapped: false,
    transparent: true,
    vertexShader: `
      varying vec2 vImageUv;
      varying vec3 vLocalSurface;
      void main() {
        vImageUv=uv;
        vLocalSurface=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uImage;
      uniform vec2 uPixels,uSurfaceBand;
      uniform vec4 uCrop,uTickRect,uSignedRect;
      uniform float uSurfaceReveal,uSurfaceRelease,uPhotoMix,uTick,uSigned,uGlow;
      varying vec2 vImageUv;
      varying vec3 vLocalSurface;
      ${fieldShader}
      float insideRect(vec2 p,vec4 r) {
        if(r.z<=r.x) return 0.0;
        return smoothstep(r.x,r.x+2.0,p.x)*(1.0-smoothstep(r.z-2.0,r.z,p.x))
          *smoothstep(r.y,r.y+2.0,p.y)*(1.0-smoothstep(r.w-2.0,r.w,p.y));
      }
      void main() {
        vec2 pixels=mix(uCrop.xy,uCrop.zw,vec2(vImageUv.x,1.0-vImageUv.y));
        vec4 ink=texture2D(uImage,vec2(pixels.x/uPixels.x,1.0-pixels.y/uPixels.y));
        float rank=surfaceField(vLocalSurface,uSurfaceBand);
        float appear=uSurfaceReveal-rank, disappear=uSurfaceRelease-rank;
        float coverage=smoothstep(-${feather},${feather},appear)*(1.0-smoothstep(-${feather},${feather},disappear));
        float dither=surfaceDither();
        if(dither>=uPhotoMix || dither>=coverage || ink.a<=.003) discard;
        float atTick=insideRect(pixels,uTickRect), atSigned=insideRect(pixels,uSignedRect);
        float peak=max(ink.r,max(ink.g,ink.b));
        float glyph=smoothstep(.038,.15,peak);
        float hide=max(atTick*(1.0-uTick),atSigned*(1.0-uSigned));
        ink.rgb=mix(ink.rgb,min(ink.rgb,vec3(.015)),hide*glyph);
        ink.rgb+=vec3(.21,.32,.24)*max(atTick,atSigned)*uGlow;
        float edge=1.0-smoothstep(0.0,.055,min(abs(appear),abs(disappear)));
        ink.rgb=mix(ink.rgb,vec3(.36,.42,.375),edge*.21);
        gl_FragColor=vec4(ink.rgb,ink.a);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry,material)
  mesh.name = `Supplied photograph · ${product.parent?.name??'SITAS'}`
  mesh.frustumCulled = false
  anchor.add(mesh)

  return {
    align(camera:T.PerspectiveCamera, reference=product) {
      const outline=new T.Box2()
      const vertex=new T.Vector3()
      const normalized=new T.Vector2()
      for(const part of surfaceMeshes(reference)) {
        const source=part.geometry.attributes.position
        for(let i=0;i<source.count;i++) {
          vertex.fromBufferAttribute(source,i).applyMatrix4(part.matrixWorld).project(camera)
          outline.expandByPoint(normalized.set(vertex.x,vertex.y))
        }
      }
      const center=outline.getCenter(normalized)
      const spanY=outline.max.y-outline.min.y
      const spanX=spanY/camera.aspect*(cropWidth/cropHeight)
      const depth=new T.Box3().setFromObject(reference,true).getCenter(vertex).project(camera).z
      const inverse=new T.Matrix4().copy(anchor.matrixWorld).invert()
      const x0=center.x-spanX/2,x1=center.x+spanX/2
      const [y0,y1]=[outline.min.y,outline.max.y]
      // Plane vertex order is top-left, top-right, bottom-left, bottom-right.
      const corners=[[x0,y1],[x1,y1],[x0,y0],[x1,y0]]
      corners.forEach(([x,y],i)=>{
        vertex.set(x,y,depth).unproject(camera).applyMatrix4(inverse)
        positions.setXYZ(i,vertex.x,vertex.y,vertex.z)
      })
      positions.needsUpdate=true
    },
    show(visible:boolean) { mesh.visible=visible },
    illuminate(mark:number,label:number,glass:number) {
      tick.value=mark
      signed.value=label
      glow.value=glass
    },
  }
}
