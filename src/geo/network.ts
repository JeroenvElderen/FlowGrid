export type Coord=[number,number];
export type Road={id:string;from:string;to:string;kind:string;name:string;oneway:boolean;lanes:number;speed:number;closed:boolean;custom?:boolean;forwardLanes?:number;backwardLanes?:number};
export type Land={kind:'building'|'water'|'green';ring:Coord[]};
export type Rule='auto'|'yield'|'priority'|'stop'|'signal'|'roundabout';
export type JunctionConfig={rules:Record<string,Rule>;green:number;groups?:Record<string,number>};
export type PlaceKind='home'|'work'|'shop'|'school'|'gateway';
export type Place={id:string;point:Coord;kind:PlaceKind;weight:number};
export type Network={version:1;center:Coord;nodes:Record<string,Coord>;roads:Road[];side:'left'|'right';land?:Land[];junctions?:Record<string,JunctionConfig>;nodeControls?:Record<string,Rule>;places?:Place[]};
export type Edge={id:string;road:string;from:string;to:string;length:number;speed:number;lanes:number;reverse:boolean;oppositeLanes:number};
export type Car={id:number;edge:string;position:Coord;speed:number;bearing:number;kind:'car'|'truck';color:number;lane:number};
export type Metrics={time:number;requested:number;admitted:number;completed:number;failed:number;pending:number;active:number;stopped:number;avgTrip:number|null;stoppedSeconds:number;vehicleSeconds:number;avgSpeed:number|null};
export type Frame={time:number;completed:number;cars:Car[];failed:number;metrics:Metrics};
export type Comparison={before:Metrics;after:Metrics;duration:number;demand:number;seed:number;startHour:number};
export const emptyMetrics:Metrics={time:0,requested:0,admitted:0,completed:0,failed:0,pending:0,active:0,stopped:0,avgTrip:null,stoppedSeconds:0,vehicleSeconds:0,avgSpeed:null};
export const BRAY:Coord=[-6.106,53.201];
export const emptyFrame:Frame={time:0,completed:0,cars:[],failed:0,metrics:emptyMetrics};
export function distance(a:Coord,b:Coord){const r=Math.PI/180;return 6371000*2*Math.asin(Math.min(1,Math.sqrt(Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2)));}
export function laneCounts(r:Road):[number,number]{
 if(r.oneway)return [Math.max(1,r.lanes),0];
 const total=Math.max(2,r.lanes);
 const forward=Math.max(1,Math.min(total-1,r.forwardLanes??(r.backwardLanes?total-r.backwardLanes:Math.ceil(total/2))));
 return [forward,total-forward];
}
export function edges(n:Network):Edge[]{return n.roads.flatMap(r=>{
 if(r.closed||!n.nodes[r.from]||!n.nodes[r.to])return [];
 const length=distance(n.nodes[r.from],n.nodes[r.to]);if(length<.3)return [];
 const [f,b]=laneCounts(r);const e:Edge={id:r.id+':f',road:r.id,from:r.from,to:r.to,length,speed:r.speed/3.6,lanes:f,reverse:false,oppositeLanes:b};
 return r.oneway?[e]:[e,{...e,id:r.id+':r',from:r.to,to:r.from,lanes:b,reverse:true,oppositeLanes:f}];
});}
type Osm={type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};nodes?:number[];geometry?:{lon:number;lat:number}[];tags?:Record<string,string>};
const roadKinds='motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|service';
const defaultSpeed:Record<string,number>={motorway:120,motorway_link:60,trunk:80,primary:60,secondary:50,tertiary:50,residential:30,living_street:10,service:20};
export function parseOsm(elements:Osm[],center:Coord,side:Network['side']):Network{
 const nodes:Record<string,Coord>={},roads:Road[]=[],land:Land[]=[],nodeControls:Record<string,Rule>={},places:Place[]=[];
 for(const w of elements){const t=w.tags??{};
 const point=w.center?[w.center.lon,w.center.lat]:w.type==='node'?[w.lon,w.lat]:undefined;
 const building=t.building??'',amenity=t.amenity??'',landuse=t.landuse??'';
 const kind:PlaceKind|undefined=['school','college','university','kindergarten'].includes(amenity)||building==='school'?'school':t.shop||['marketplace','restaurant','cafe'].includes(amenity)||['retail','supermarket'].includes(building)||landuse==='retail'?'shop':t.office||['office','commercial','industrial','warehouse'].includes(building)||['commercial','industrial'].includes(landuse)||['hospital','clinic'].includes(amenity)?'work':['house','apartments','residential','detached','terrace','semidetached_house','bungalow'].includes(building)||landuse==='residential'?'home':undefined;
 if(kind&&point&&point.every(v=>typeof v==='number'&&Number.isFinite(v))&&places.length<12000)places.push({id:w.type+':'+w.id,point:point as Coord,kind,weight:landuse?8:building==='apartments'?4:kind==='school'?6:kind==='work'?3:1});
 if(w.type==='node'){if(t.highway==='traffic_signals')nodeControls['osm:'+w.id]='signal';else if(t.highway==='stop')nodeControls['osm:'+w.id]='stop';else if(t.highway==='give_way')nodeControls['osm:'+w.id]='yield';continue;}
 if(w.type==='way'&&w.geometry&&w.geometry.length>=4&&w.nodes&&w.nodes[0]===w.nodes.at(-1)&&land.length<15000){
 const kind=t.building&&t.building!=='no'?'building':t.natural==='water'||t.waterway==='riverbank'?'water':['wood','scrub','grassland'].includes(t.natural??'')||['forest','grass','meadow','recreation_ground','village_green'].includes(t.landuse??'')||t.leisure==='park'?'green':null;
 if(kind){const ring:Coord[]=w.geometry.map(g=>[g.lon,g.lat]);if(ring.every(p=>p.every(Number.isFinite)))land.push({kind,ring});}
 }
 if(w.type!=='way'||!w.nodes||!w.geometry||!t.highway||!new RegExp('^('+roadKinds+')$').test(t.highway)||['private','no'].includes(t.motor_vehicle??t.motorcar??t.access??''))continue;
 const reverse=t.oneway==='-1';const oneway=reverse||['yes','1','true'].includes(t.oneway??'')||(!t.oneway&&(t.junction==='roundabout'||t.highway==='motorway'));
 let speed=parseFloat(t.maxspeed??'');if(t.maxspeed?.includes('mph'))speed*=1.609344;if(!Number.isFinite(speed)||speed<5||speed>150)speed=defaultSpeed[t.highway]??40;
 const lanes=Math.min(12,Math.max(1,parseInt(t.lanes??'',10)||(oneway?1:2)));
 for(let i=0;i<w.nodes.length;i++){const g=w.geometry[i];if(g&&Number.isFinite(g.lon)&&Number.isFinite(g.lat))nodes['osm:'+w.nodes[i]]=[g.lon,g.lat];}
 for(let i=1;i<w.nodes.length;i++){const a='osm:'+w.nodes[i-1],b='osm:'+w.nodes[i];if(a===b||!nodes[a]||!nodes[b]||distance(nodes[a],nodes[b])<.3)continue;roads.push({id:'osm:'+w.id+':'+i,from:reverse?b:a,to:reverse?a:b,kind:t.highway,name:t.name??t.ref??t.highway.replaceAll('_',' '),oneway,lanes,speed,closed:false,forwardLanes:parseInt(t[reverse?'lanes:backward':'lanes:forward']??'',10)||undefined,backwardLanes:parseInt(t[reverse?'lanes:forward':'lanes:backward']??'',10)||undefined});}
 }
 if(!roads.length)throw Error('No drivable roads found. Choose another area.');
 if(roads.length>30000)throw Error('Road network too large for this prototype.');
 return {version:1,center,nodes,roads,side,land,nodeControls,places};
}
export async function importArea(center:Coord,side:Network['side'],signal:AbortSignal,large=false){
 const dy=large ? .016 : .008,dx=dy/Math.max(.25,Math.cos(center[1]*Math.PI/180));
 const [x,y]=center;const bbox=[Math.max(-85,y-dy),Math.max(-180,x-dx),Math.min(85,y+dy),Math.min(180,x+dx)].join(',');
 const query='[out:json][timeout:40];(way["highway"~"^('+roadKinds+')$"]('+bbox+');node["highway"~"^(traffic_signals|stop|give_way)$"]('+bbox+'););out geom;(nwr["building"~"^(house|apartments|residential|detached|terrace|semidetached_house|bungalow|office|commercial|industrial|warehouse|school|retail|supermarket)$"]('+bbox+');nwr["landuse"~"^(residential|commercial|industrial|retail)$"]('+bbox+');nwr["amenity"~"^(school|college|university|kindergarten|hospital|clinic|marketplace|restaurant|cafe)$"]('+bbox+');nwr["shop"]('+bbox+');nwr["office"]('+bbox+'););out center;';
 const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),signal});
 if(!r.ok)throw Error('Map import failed (HTTP '+r.status+'). Try again later.');
 const json=await r.json();if(!Array.isArray(json.elements))throw Error('Invalid map response.');
 return parseOsm(json.elements,center,side);
}
export function nearestNode(n:Network,p:Coord,max=35){let best='',d=max;for(const [id,c] of Object.entries(n.nodes)){const v=distance(c,p);if(v<d){best=id;d=v;}}return best||null;}

export function mergeNetwork(old:Network,incoming:Network):Network{
 const roads=new Map(incoming.roads.map(r=>[r.id,r]));for(const r of old.roads)roads.set(r.id,r);
 if(roads.size>30000)throw Error('Combined region exceeds 30,000 road segments.');
 const land=new Map<string,Land>();for(const x of [...(old.land??[]),...(incoming.land??[])])land.set(x.kind+':'+x.ring[0]?.join(',')+':'+x.ring.length,x);
 return {...old,center:incoming.center,nodes:{...incoming.nodes,...old.nodes},roads:[...roads.values()],land:[...land.values()].slice(0,20000),nodeControls:{...incoming.nodeControls,...old.nodeControls},junctions:{...incoming.junctions,...old.junctions},places:[...new Map([...(old.places??[]),...(incoming.places??[])].map(p=>[p.id,p])).values()].slice(0,20000)};
}
export function offsetPoint(p:Coord,q:Coord,t:number,meters:number):Coord{
 const lat=(p[1]+q[1])/2*Math.PI/180,cos=Math.max(.1,Math.cos(lat)),dx=(q[0]-p[0])*cos,dy=q[1]-p[1],len=Math.hypot(dx,dy)||1,k=meters/111195;
 return [p[0]+(q[0]-p[0])*t-dy/len*k/cos,p[1]+(q[1]-p[1])*t+dx/len*k];
}

export type Approach={id:string;road:string;from:string;name:string;bearing:number;rank:number};
export type Junction={id:string;point:Coord;approaches:Approach[];branches:number};
const rank=(kind:string)=>kind.startsWith('motorway')?6:kind.startsWith('trunk')?5:kind.startsWith('primary')?4:kind.startsWith('secondary')?3:kind.startsWith('tertiary')?2:kind==='service'?0:1;
export function junctionIndex(n:Network):Map<string,Junction>{
 const neighbors=new Map<string,Set<string>>(),incoming=new Map<string,Approach[]>(),roads=new Map(n.roads.map(r=>[r.id,r]));
 for(const r of n.roads){if(r.closed||!n.nodes[r.from]||!n.nodes[r.to])continue;for(const [a,b] of [[r.from,r.to],[r.to,r.from]]){const s=neighbors.get(a)??new Set<string>();s.add(b);neighbors.set(a,s);}}
 for(const e of edges(n)){const r=roads.get(e.road)!,p=n.nodes[e.from],q=n.nodes[e.to],bearing=(Math.atan2((p[0]-q[0])*Math.cos(q[1]*Math.PI/180),p[1]-q[1])*180/Math.PI+360)%360;const list=incoming.get(e.to)??[];list.push({id:e.id,road:e.road,from:e.from,name:r.name,bearing,rank:rank(r.kind)});incoming.set(e.to,list);}
 const out=new Map<string,Junction>();for(const [id,near] of neighbors){const approaches=incoming.get(id)??[];if(approaches.length&&(near.size>=3||n.nodeControls?.[id]||n.junctions?.[id]))out.set(id,{id,point:n.nodes[id],approaches:approaches.sort((a,b)=>a.bearing-b.bearing),branches:near.size});}return out;
}
// All imported approaches are uncontrolled until the player installs a control.
export function defaultRule(_n:Network,_j:Junction,_a:Approach):Rule{return 'auto';}
export function ruleFor(n:Network,j:Junction,a:Approach):Rule{return n.junctions?.[j.id]?.rules[a.id]??defaultRule(n,j,a);}
export function signalGroup(n:Network,j:Junction,a:Approach):number{return n.junctions?.[j.id]?.groups?.[a.id]??Math.floor(((a.bearing+45)%180)/90);}
export function signalGreen(n:Network,j:Junction,a:Approach,time:number){const green=Math.max(8,Math.min(90,n.junctions?.[j.id]?.green??25));const half=green+4;const t=time%(half*2);return signalGroup(n,j,a)===Math.floor(t/half)&&t%half<green;}
export function direction(b:number){return ['N','NE','E','SE','S','SW','W','NW'][Math.round(b/45)%8];}
