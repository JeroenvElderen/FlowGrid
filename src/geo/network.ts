export type Coord=[number,number];
export type Road={id:string;from:string;to:string;kind:string;name:string;oneway:boolean;lanes:number;speed:number;closed:boolean;custom?:boolean};
export type Network={version:1;center:Coord;nodes:Record<string,Coord>;roads:Road[];side:'left'|'right'};
export type Edge={id:string;road:string;from:string;to:string;length:number;speed:number};
export type Car={id:number;edge:string;position:Coord;speed:number};
export type Frame={time:number;completed:number;cars:Car[];failed:number};
export const BRAY:Coord=[-6.106,53.201];
export const emptyFrame:Frame={time:0,completed:0,cars:[],failed:0};
export function distance(a:Coord,b:Coord){const r=Math.PI/180;return 6371000*2*Math.asin(Math.min(1,Math.sqrt(Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2)));}
export function edges(n:Network):Edge[]{return n.roads.flatMap(r=>{if(r.closed||!n.nodes[r.from]||!n.nodes[r.to])return [];const length=distance(n.nodes[r.from],n.nodes[r.to]);if(length<.3)return [];const e={id:r.id+':f',road:r.id,from:r.from,to:r.to,length,speed:r.speed/3.6};return r.oneway?[e]:[e,{...e,id:r.id+':r',from:r.to,to:r.from}];});}
type Osm={type:string;id:number;nodes?:number[];geometry?:{lon:number;lat:number}[];tags?:Record<string,string>};
const roadKinds='motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|service';
const defaultSpeed:Record<string,number>={motorway:120,motorway_link:60,trunk:80,primary:60,secondary:50,tertiary:50,residential:30,living_street:10,service:20};
export function parseOsm(elements:Osm[],center:Coord,side:Network['side']):Network{
 const nodes:Record<string,Coord>={},roads:Road[]=[];
 for(const w of elements){const t=w.tags??{};if(w.type!=='way'||!w.nodes||!w.geometry||!t.highway||!new RegExp('^('+roadKinds+')$').test(t.highway)||['private','no'].includes(t.motor_vehicle??t.motorcar??t.access??''))continue;
 const reverse=t.oneway==='-1';const oneway=reverse||['yes','1','true'].includes(t.oneway??'')||(!t.oneway&&(t.junction==='roundabout'||t.highway==='motorway'));
 let speed=parseFloat(t.maxspeed??'');if(t.maxspeed?.includes('mph'))speed*=1.609344;if(!Number.isFinite(speed)||speed<5||speed>150)speed=defaultSpeed[t.highway]??40;
 const lanes=Math.min(12,Math.max(1,parseInt(t.lanes??'',10)||(oneway?1:2)));
 for(let i=0;i<w.nodes.length;i++){const g=w.geometry[i];if(g&&Number.isFinite(g.lon)&&Number.isFinite(g.lat))nodes['osm:'+w.nodes[i]]=[g.lon,g.lat];}
 for(let i=1;i<w.nodes.length;i++){const a='osm:'+w.nodes[i-1],b='osm:'+w.nodes[i];if(a===b||!nodes[a]||!nodes[b]||distance(nodes[a],nodes[b])<.3)continue;roads.push({id:'osm:'+w.id+':'+i,from:reverse?b:a,to:reverse?a:b,kind:t.highway,name:t.name??t.ref??t.highway.replaceAll('_',' '),oneway,lanes,speed,closed:false});}
 }
 if(!roads.length)throw Error('No drivable roads found. Choose another area.');
 if(roads.length>30000)throw Error('Road network too large for this prototype.');
 return {version:1,center,nodes,roads,side};
}
export async function importArea(center:Coord,side:Network['side'],signal:AbortSignal){
 const dy=.008,dx=dy/Math.max(.25,Math.cos(center[1]*Math.PI/180));
 const [x,y]=center;const bbox=[Math.max(-85,y-dy),Math.max(-180,x-dx),Math.min(85,y+dy),Math.min(180,x+dx)].join(',');
 const query='[out:json][timeout:25];way["highway"~"^('+roadKinds+')$"]('+bbox+');out geom;';
 const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),signal});
 if(!r.ok)throw Error('Map import failed (HTTP '+r.status+'). Try again later.');
 const json=await r.json();if(!Array.isArray(json.elements))throw Error('Invalid map response.');
 return parseOsm(json.elements,center,side);
}
export function nearestNode(n:Network,p:Coord,max=35){let best='',d=max;for(const [id,c] of Object.entries(n.nodes)){const v=distance(c,p);if(v<d){best=id;d=v;}}return best||null;}
