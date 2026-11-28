import maplibregl,{type GeoJSONSource,type Map as GLMap} from 'maplibre-gl';
import type {FeatureCollection,LineString,Point,Polygon} from 'geojson';
import {BRAY,laneCounts,type Network,type Frame} from './network';
const blank:FeatureCollection={type:'FeatureCollection',features:[]};
const attrib='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
export function makeMap(host:HTMLDivElement){return new maplibregl.Map({container:host,center:BRAY,zoom:14.7,minZoom:3,maxZoom:21,maxPitch:0,attributionControl:{compact:false},style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:attrib}},layers:[{id:'ground',type:'background',paint:{'background-color':'#c4d3ae'}},{id:'base',type:'raster',source:'osm',paint:{'raster-saturation':-.4,'raster-opacity':.9}}]}});}
function vehicleImage(truck:boolean,color:string){
 const c=document.createElement('canvas');c.width=24;c.height=48;const g=c.getContext('2d')!;
 const y=truck?2:12,h=truck?44:26;
 g.fillStyle='#0005';g.fillRect(5,y+2,17,h);g.fillStyle='#272d2d';g.fillRect(3,y+3,3,6);g.fillRect(18,y+3,3,6);g.fillRect(3,y+h-8,3,6);g.fillRect(18,y+h-8,3,6);
 g.fillStyle=color;g.beginPath();g.roundRect(5,y,14,h,truck?2:4);g.fill();
 g.fillStyle='#334a52';g.fillRect(7,y+5,10,5);g.fillStyle=truck?'#d1d5cc':'#b9c4c8';g.fillRect(7,y+12,10,truck?25:7);g.fillStyle='#3e4c53';if(!truck)g.fillRect(7,y+h-7,10,4);
 g.fillStyle='#fff3b5';g.fillRect(6,y+1,3,2);g.fillRect(15,y+1,3,2);g.fillStyle='#be3830';g.fillRect(6,y+h-3,3,2);g.fillRect(15,y+h-3,3,2);
 return g.getImageData(0,0,c.width,c.height);
}
export function setup(m:GLMap){
 m.addSource('land',{type:'geojson',data:blank,attribution:attrib});m.addSource('roads',{type:'geojson',data:blank});m.addSource('markings',{type:'geojson',data:blank});m.addSource('traffic',{type:'geojson',data:blank});
 m.addLayer({id:'green',type:'fill',source:'land',filter:['==',['get','kind'],'green'],paint:{'fill-color':'#95b57e','fill-opacity':.9}});
 m.addLayer({id:'water',type:'fill',source:'land',filter:['==',['get','kind'],'water'],paint:{'fill-color':'#7fb4c3'}});
 m.addLayer({id:'buildings',type:'fill',source:'land',minzoom:14,filter:['==',['get','kind'],'building'],paint:{'fill-color':'#d2bda4','fill-outline-color':'#aa9782'}});
 m.addLayer({id:'road-casing',type:'line',source:'roads',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#a3a7a1','line-width':['interpolate',['exponential',2],['zoom'],12,['+',['*',['get','width'],.0523],.8],16,['+',['*',['get','width'],.837],1.4],19,['+',['*',['get','width'],6.698],4],21,['+',['*',['get','width'],26.79],12]]}});
 m.addLayer({id:'road-surface',type:'line',source:'roads',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['case',['get','closed'],'#ad645b',['get','custom'],'#596c74','#454b50'],'line-width':['interpolate',['exponential',2],['zoom'],12,['max',1,['*',['get','width'],.0523]],16,['*',['get','width'],.837],19,['*',['get','width'],6.698],21,['*',['get','width'],26.79]]}});
 m.addLayer({id:'lane-lines',type:'line',source:'markings',minzoom:16.5,paint:{'line-color':'#dedbd1','line-width':['interpolate',['linear'],['zoom'],16.5,.45,19,1.1,21,2.5],'line-dasharray':[3,3],'line-opacity':['case',['>=',['coalesce',['feature-state','load'],-1],0],.8,0]5}});
 m.addLayer({id:'congestion',type:'line',source:'roads',layout:{visibility:'none','line-cap':'round'},paint:{'line-color':['interpolate',['linear'],['coalesce',['feature-state','load'],0],0,'#55c17b',.5,'#e7c354',1,'#e25548'],'line-width':['interpolate',['linear'],['zoom'],12,2,18,5,21,10],'line-opacity':.8}});
 m.addLayer({id:'selected-road',type:'line',source:'roads',filter:['==',['get','id'],''],paint:{'line-color':'#f7c759','line-width':6}});
 const palette=['#e6e5df','#698aa7','#bd6054','#cda45c','#62776b'];
 for(const kind of ['car','truck'])for(let i=0;i<palette.length;i++)m.addImage(kind+i,vehicleImage(kind==='truck',palette[i]),{pixelRatio:2});
 m.addLayer({id:'cars',type:'symbol',source:'traffic',minzoom:11,layout:{'icon-image':['get','sprite'],'icon-rotate':['get','bearing'],'icon-rotation-alignment':'map','icon-pitch-alignment':'map','icon-allow-overlap':true,'icon-ignore-placement':true,'icon-size':['interpolate',['exponential',2],['zoom'],11,.20,16,['*',['get','scale'],.30],19,['*',['get','scale'],2.4],21,['*',['get','scale'],9.6]]}});
}
export function setReference(m:GLMap,reference:boolean){m.setLayoutProperty('base','visibility',reference?'visible':'none');for(const id of ['green','water','buildings'])if(m.getLayer(id))m.setLayoutProperty(id,'visibility',reference?'none':'visible');}
export function setCongestion(m:GLMap,show:boolean){if(m.getLayer('congestion'))m.setLayoutProperty('congestion','visibility',show?'visible':'none');}
function offset(p:[number,number],q:[number,number],meters:number):[number,number]{const cos=Math.max(.1,Math.cos((p[1]+q[1])/2*Math.PI/180)),dx=(q[0]-p[0])*cos,dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,k=meters/111195;return [p[0]-dy/l*k/cos,p[1]+dx/l*k];}
export function showNetwork(m:GLMap,n:Network|null){
 const data:FeatureCollection<LineString>={type:'FeatureCollection',features:[]},marks:FeatureCollection<LineString>={type:'FeatureCollection',features:[]},land:FeatureCollection<Polygon>={type:'FeatureCollection',features:[]};
 if(n){for(const r of n.roads){const p=n.nodes[r.from],q=n.nodes[r.to];if(!p||!q)continue;const [f,b]=laneCounts(r),lanes=f+b;
 data.features.push({type:'Feature',id:r.id,geometry:{type:'LineString',coordinates:[p,q]},properties:{id:r.id,closed:r.closed,custom:!!r.custom,name:r.name,lanes,width:lanes*3.2/Math.max(.1,Math.cos((p[1]+q[1])/2*Math.PI/180))}});
 if(!r.closed)for(let i=1;i<lanes;i++){const d=(i-lanes/2)*3.2;marks.features.push({type:'Feature',geometry:{type:'LineString',coordinates:[offset(p,q,d),offset(q,p,-d)]},properties:{}});}
 }for(const x of n.land??[])land.features.push({type:'Feature',geometry:{type:'Polygon',coordinates:[x.ring]},properties:{kind:x.kind}});}
 (m.getSource('roads') as GeoJSONSource|undefined)?.setData(data);(m.getSource('markings') as GeoJSONSource|undefined)?.setData(marks);(m.getSource('land') as GeoJSONSource|undefined)?.setData(land);
}
let lastLoads=new Set<string>();
export function showTraffic(m:GLMap,f:Frame,heat=false){
 const data:FeatureCollection<Point>={type:'FeatureCollection',features:f.cars.map(c=>({type:'Feature',geometry:{type:'Point',coordinates:c.position},properties:{id:c.id,speed:c.speed,bearing:c.bearing,sprite:c.kind+c.color,scale:1/Math.max(.1,Math.cos(c.position[1]*Math.PI/180))}}))};(m.getSource('traffic') as GeoJSONSource|undefined)?.setData(data);
 if(!heat||!m.getSource('roads'))return;
 const loads=new Map<string,number>();for(const c of f.cars){const id=c.edge.slice(0,-2);loads.set(id,Math.max(loads.get(id)??0,c.speed<1?1:c.speed<4?.65:c.speed<9?.35:.12));}
 for(const id of lastLoads)if(!loads.has(id))m.removeFeatureState({source:'roads',id},'load');
 for(const [id,load] of loads)m.setFeatureState({source:'roads',id},{load});lastLoads=new Set(loads.keys());
}
