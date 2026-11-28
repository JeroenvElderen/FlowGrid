import maplibregl,{type GeoJSONSource,type Map as GLMap} from 'maplibre-gl';
import type {FeatureCollection,LineString,Point} from 'geojson';
import {BRAY,junctionIndex,ruleFor,type Network,type Frame} from './network';
const blank:FeatureCollection={type:'FeatureCollection',features:[]};
const attrib='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
export function makeMap(host:HTMLDivElement){return new maplibregl.Map({container:host,center:BRAY,zoom:14.7,minZoom:3,maxZoom:21,maxPitch:0,attributionControl:{compact:false},style:'https://tiles.openfreemap.org/styles/liberty'});}
function vehicleImage(truck:boolean,color:string){
 const c=document.createElement('canvas');c.width=24;c.height=48;const g=c.getContext('2d')!;
 const y=truck?2:12,h=truck?44:26;
 g.fillStyle='#0005';g.fillRect(5,y+2,17,h);g.fillStyle='#272d2d';g.fillRect(3,y+3,3,6);g.fillRect(18,y+3,3,6);g.fillRect(3,y+h-8,3,6);g.fillRect(18,y+h-8,3,6);
 g.fillStyle=color;g.beginPath();g.roundRect(5,y,14,h,truck?2:4);g.fill();
 g.fillStyle='#334a52';g.fillRect(7,y+5,10,5);g.fillStyle=truck?'#d1d5cc':'#b9c4c8';g.fillRect(7,y+12,10,truck?25:7);g.fillStyle='#3e4c53';if(!truck)g.fillRect(7,y+h-7,10,4);
 g.fillStyle='#fff3b5';g.fillRect(6,y+1,3,2);g.fillRect(15,y+1,3,2);g.fillStyle='#be3830';g.fillRect(6,y+h-3,3,2);g.fillRect(15,y+h-3,3,2);
 return g.getImageData(0,0,c.width,c.height);
}

const nativeLabels=new Map<string,string>();
export function setup(m:GLMap){
 for(const l of m.getStyle().layers??[]){if(l.type==='symbol')nativeLabels.set(l.id,m.getLayoutProperty(l.id,'visibility')==='none'?'none':'visible');}
 setReference(m,false);
 m.addSource('roads',{type:'geojson',data:blank,attribution:attrib});m.addSource('traffic',{type:'geojson',data:blank});m.addSource('junctions',{type:'geojson',data:blank});
 // An invisible hit-test layer, not a second rendering of the road network.
 m.addLayer({id:'road-surface',type:'line',source:'roads',paint:{'line-width':14,'line-opacity':0}});
 m.addLayer({id:'custom-roads',type:'line',source:'roads',filter:['all',['==',['get','custom'],true],['==',['get','closed'],false]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#a7a5a0','line-width':['interpolate',['exponential',2],['zoom'],12,1,16,2,19,12,21,48]}});
 m.addLayer({id:'closed-roads',type:'line',source:'roads',filter:['==',['get','closed'],true],paint:{'line-color':'#bd433c','line-width':3,'line-dasharray':[2,2]}});
 m.addLayer({id:'congestion',type:'line',source:'roads',layout:{visibility:'none','line-cap':'round'},paint:{'line-color':['interpolate',['linear'],['coalesce',['feature-state','load'],0],0,'#55c17b',.5,'#e7c354',1,'#e25548'],'line-width':['interpolate',['linear'],['zoom'],12,2,18,5,21,10],'line-opacity':['case',['>=',['coalesce',['feature-state','load'],-1],0],.8,0]}});
 m.addLayer({id:'selected-road',type:'line',source:'roads',filter:['==',['get','id'],''],paint:{'line-color':'#f7c759','line-width':4}});
 const palette=['#e6e5df','#698aa7','#bd6054','#cda45c','#62776b'];for(const kind of ['car','truck'])for(let i=0;i<palette.length;i++)m.addImage(kind+i,vehicleImage(kind==='truck',palette[i]),{pixelRatio:2});
 m.addLayer({id:'cars',type:'symbol',source:'traffic',minzoom:11,layout:{'icon-image':['get','sprite'],'icon-rotate':['get','bearing'],'icon-rotation-alignment':'map','icon-pitch-alignment':'map','icon-allow-overlap':true,'icon-ignore-placement':true,'icon-size':['interpolate',['exponential',2],['zoom'],11,.2,16,.5,19,2,21,8]}});
 m.addLayer({id:'junction-nodes',type:'circle',source:'junctions',minzoom:13,paint:{'circle-radius':['interpolate',['linear'],['zoom'],13,2.5,16,5,19,8],'circle-color':['match',['get','kind'],'signal','#397bdc','stop','#d84d45','yield','#dba641','priority','#8d6ab8','roundabout','#399c83','#628176'],'circle-stroke-width':1.5,'circle-stroke-color':'#ffffff'}});
 m.addLayer({id:'junction-selected',type:'circle',source:'junctions',filter:['==',['get','id'],''],paint:{'circle-radius':11,'circle-color':'#3d7cdb','circle-opacity':.25,'circle-stroke-color':'#2661bc','circle-stroke-width':2}});
}
export function setReference(m:GLMap,reference:boolean){for(const [id,visibility] of nativeLabels)if(m.getLayer(id))m.setLayoutProperty(id,'visibility',reference?visibility:'none');}
export function setCongestion(m:GLMap,show:boolean){if(m.getLayer('congestion'))m.setLayoutProperty('congestion','visibility',show?'visible':'none');}
export function setJunctions(m:GLMap,show:boolean){for(const id of ['junction-nodes','junction-selected'])if(m.getLayer(id))m.setLayoutProperty(id,'visibility',show?'visible':'none');}
export function showJunctions(m:GLMap,n:Network|null){
 const data:FeatureCollection<Point>={type:'FeatureCollection',features:[]};if(n)for(const j of junctionIndex(n).values()){
 const rules=j.approaches.map(a=>ruleFor(n,j,a));const kind=['signal','stop','yield','priority','roundabout'].find(r=>rules.some(x=>x===r))??'auto';
 data.features.push({type:'Feature',geometry:{type:'Point',coordinates:j.point},properties:{id:j.id,kind}});
 }
 (m.getSource('junctions') as GeoJSONSource|undefined)?.setData(data);
}
export function showNetwork(m:GLMap,n:Network|null){
 const data:FeatureCollection<LineString>={type:'FeatureCollection',features:[]};if(n)for(const r of n.roads){const p=n.nodes[r.from],q=n.nodes[r.to];if(!p||!q)continue;data.features.push({type:'Feature',id:r.id,geometry:{type:'LineString',coordinates:[p,q]},properties:{id:r.id,closed:r.closed,custom:!!r.custom,name:r.name}});}
 (m.getSource('roads') as GeoJSONSource|undefined)?.setData(data);showJunctions(m,n);
}
let lastLoads=new Set<string>();
export function showTraffic(m:GLMap,f:Frame,heat=false){
 const data:FeatureCollection<Point>={type:'FeatureCollection',features:f.cars.map(c=>({type:'Feature',geometry:{type:'Point',coordinates:c.position},properties:{id:c.id,speed:c.speed,bearing:c.bearing,sprite:c.kind+c.color,scale:1/Math.max(.1,Math.cos(c.position[1]*Math.PI/180))}}))};(m.getSource('traffic') as GeoJSONSource|undefined)?.setData(data);
 if(!heat||!m.getSource('roads'))return;
 const loads=new Map<string,number>();for(const c of f.cars){const id=c.edge.slice(0,-2);loads.set(id,Math.max(loads.get(id)??0,c.speed<1?1:c.speed<4?.65:c.speed<9?.35:.12));}
 for(const id of lastLoads)if(!loads.has(id))m.removeFeatureState({source:'roads',id},'load');
 for(const [id,load] of loads)m.setFeatureState({source:'roads',id},{load});lastLoads=new Set(loads.keys());
}

