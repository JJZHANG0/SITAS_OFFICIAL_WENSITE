import white from '../assets/packshots/basic-white.webp'
import black from '../assets/packshots/basic-black.webp'
import ivory from '../assets/packshots/pro-ivory.webp'
import graphite from '../assets/packshots/pro-graphite.webp'
import sizes from '../assets/packshots/sizes.json'

export type Concept = 'white' | 'black' | 'ivory' | 'graphite'

const packshots = {
  white:{src:white,size:sizes['basic-white']},
  black:{src:black,size:sizes['basic-black']},
  ivory:{src:ivory,size:sizes['pro-ivory']},
  graphite:{src:graphite,size:sizes['pro-graphite']},
} satisfies Record<Concept,{src:string;size:number[]}>

export function ConceptArt({variant,alt}:{variant:Concept;alt:string}){
  const {src,size:[width,height]}=packshots[variant]
  return <img className="phase04-concept-art" src={src} width={width} height={height} alt={alt} decoding="async" />
}

export function ConceptLayer(){
  const order=['white','black','graphite','ivory'] as const
  return <div className="phase04-concepts" aria-hidden="true">
    {order.map(variant=>{
      const {size:[width,height]}=packshots[variant]
      return <div key={variant} className="phase04-concept" data-concept={variant} style={{aspectRatio:width/height}}>
        <ConceptArt variant={variant} alt="" />
      </div>
    })}
  </div>
}
