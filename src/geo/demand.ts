import {edges,distance,type Network,type PlaceKind,type Coord,type VehicleKind} from './network';
type Weighted={id:string;weight:number};
export type Pool={ids:string[];totals:number[];total:number};
export type DemandModel={pools:Record<PlaceKind,Pool>;all:Pool;places:number};
const kinds:PlaceKind[]=['home','work','shop','school','gateway'];
function pool(values:Weighted[]):Pool{
 const ids:string[]=[],totals:number[]=[];let total=0;
 for(const v of values.sort((a,b)=>a.id.localeCompare(b.id))){if(v.weight<=0)continue;total+=v.weight;ids.push(v.id);totals.push(total);}
 return {ids,totals,total};
}
function pick(p:Pool,r:number){let lo=0,hi=p.ids.length-1;const v=r*p.total;while(lo<hi){const mid=(lo+hi)>>1;if(p.totals[mid]>v)hi=mid;else lo=mid+1;}return p.ids[lo];}
export function makeDemand(n:Network):DemandModel{
 const es=edges(n),out=new Set(es.map(e=>e.from)),inc=new Set(es.map(e=>e.to)),both=[...out].filter(id=>inc.has(id)).sort();
 const ids=both.length>=2?both:[...out].sort(),allowed=new Set(ids);
 const groups:Record<PlaceKind,Map<string,number>>={home:new Map(),work:new Map(),shop:new Map(),school:new Map(),gateway:new Map()};
 const add=(kind:PlaceKind,id:string,w:number)=>{if(allowed.has(id))groups[kind].set(id,(groups[kind].get(id)??0)+w);};
 const cell=.002,grid=new Map<string,string[]>();const key=(x:number,y:number)=>x+':'+y;
 for(const id of ids){const p=n.nodes[id],k=key(Math.floor(p[0]/cell),Math.floor(p[1]/cell)),list=grid.get(k)??[];list.push(id);grid.set(k,list);}
 function nearest(p:Coord){let best='',d=250;const x=Math.floor(p[0]/cell),y=Math.floor(p[1]/cell);const rx=Math.min(12,Math.ceil(250/(111195*Math.max(.1,Math.cos(p[1]*Math.PI/180))*cell))+1);
 for(let i=-rx;i<=rx;i++)for(let j=-2;j<=2;j++)for(const id of grid.get(key(x+i,y+j))??[]){const v=distance(p,n.nodes[id]);if(v<d){d=v;best=id;}}return best;}
 let matched=0;for(const p of n.places??[]){const id=nearest(p.point);if(id){add(p.kind,id,p.weight);matched++;}}
 // Road-class proxies fill gaps where OSM has incomplete land use.
 for(const r of n.roads){if(r.closed)continue;const main=/^(motorway|trunk|primary|secondary)/.test(r.kind);
 for(const id of [r.from,r.to]){if(!allowed.has(id))continue;
 if(/^(residential|living_street|unclassified)/.test(r.kind))add('home',id,.1);
 if(main){add('work',id,.04);add('shop',id,.035);}
 }}
 // Main-road endpoints near the imported area's outside edges approximate regional entry/exit.
 const major=new Set<string>();for(const r of n.roads)if(/^(motorway|trunk|primary|secondary)/.test(r.kind)){major.add(r.from);major.add(r.to);}
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const id of ids){const [x,y]=n.nodes[id];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 for(const id of major){if(!allowed.has(id))continue;const [x,y]=n.nodes[id];if(Math.min((x-minX)/Math.max(.0001,maxX-minX),(maxX-x)/Math.max(.0001,maxX-minX),(y-minY)/Math.max(.0001,maxY-minY),(maxY-y)/Math.max(.0001,maxY-minY))<.12)add('gateway',id,1);}
 const all=pool(ids.map(id=>({id,weight:1})));const pools={} as Record<PlaceKind,Pool>;
 for(const k of kinds){const p=pool([...groups[k]].map(([id,weight])=>({id,weight})));pools[k]=p.total?p:all;}
 return {pools,all,places:matched};
}
export function hourAt(start:number,time:number){return ((start+time/3600)%24+24)%24;}
export function demandFactor(hour:number){
 const h=((hour%24)+24)%24,peak=(center:number,width:number)=>Math.exp(-.5*((h-center)/width)**2);
 return .16+1.65*peak(8,1.35)+1.55*peak(17.4,1.65)+.65*peak(12.5,2.8);
}
export function trip(model:DemandModel,h:number,choice:number,a:number,b:number,vehicle:number){
 let from:PlaceKind,to:PlaceKind;
 if(h>=6&&h<10){[from,to]=choice<.40?['home','work']:choice<.60?['home','school']:choice<.78?['home','gateway']:choice<.90?['gateway','work']:['home','shop'];}
 else if(h>=15&&h<20){[from,to]=choice<.40?['work','home']:choice<.55?['school','home']:choice<.72?['gateway','home']:choice<.90?['home','shop']:['shop','home'];}
 else if(h>=10&&h<15){[from,to]=choice<.38?['home','shop']:choice<.65?['shop','home']:choice<.82?['work','shop']:['gateway','work'];}
 else{[from,to]=choice<.55?['home','gateway']:['gateway','home'];}
 const truck=vehicle<(h>=6&&h<18?.12:.20);if(truck){from=choice<.5?'gateway':'work';to=choice<.5?'work':'gateway';}
 const kind:VehicleKind=truck?'truck':vehicle<.25?'bus':vehicle<.30?'taxi':'car';return {from:pick(model.pools[from],a),to:pick(model.pools[to],b),kind};
}
