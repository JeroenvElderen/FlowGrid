import maplibregl,{type GeoJSONSource,type Map as GLMap} from 'maplibre-gl';
import type {FeatureCollection,LineString,Point} from 'geojson';
import {BRAY,junctionIndex,ruleFor,distance,type Junction,type Coord,type Network,type Frame} from './network';
const blank:FeatureCollection={type:'FeatureCollection',features:[]};
const attrib='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
export function makeMap(host:HTMLDivElement){return new maplibregl.Map({container:host,center:BRAY,zoom:14.7,minZoom:3,maxZoom:21,maxPitch:0,attributionControl:{compact:false},style:'https://tiles.openfreemap.org/styles/liberty'});}
const base=import.meta.env.BASE_URL+'assets/';
const paints=['arkona-white','firmament-blue','grenadine-red','mythos-black','floret-silver'];
function loadSprite(path:string,truck:boolean):Promise<ImageData>{
 return new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>{
   try{
    const canvas=document.createElement('canvas');canvas.width=48;canvas.height=96;
    const g=canvas.getContext('2d');if(!g)throw Error('Canvas unavailable');
    g.translate(24,48);
    if(truck)g.rotate(-Math.PI/2); // TravelEmpire delivery truck points east.
    const maxW=truck?90:42,maxH=truck?42:46;
    const scale=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    g.drawImage(img,-w/2,-h/2,w,h);
    resolve(g.getImageData(0,0,48,96));
   }catch(error){reject(error);}
  };img.onerror=()=>reject(Error('Cannot load '+path));img.src=base+path;
 });
}
function registerVehicle(m:GLMap,id:string,path:string,truck:boolean){
 m.addImage(id,{width:48,height:96,data:new Uint8Array(48*96*4)},{pixelRatio:2});
 void loadSprite(path,truck).then(data=>{if(m.hasImage(id))m.updateImage(id,data);}).catch(()=>{
  if(!truck)void loadSprite('car_topview.svg',false).then(data=>{if(m.hasImage(id))m.updateImage(id,data);}).catch(()=>{});
 });
}
const nativeLabels=new Map<string,string>();
export function setup(m:GLMap){
 for(const l of m.getStyle().layers??[]){if(l.type==='symbol')nativeLabels.set(l.id,m.getLayoutProperty(l.id,'visibility')==='none'?'none':'visible');}
 setReference(m,false);
 m.addSource('roads',{type:'geojson',data:blank,attribution:attrib});m.addSource('traffic',{type:'geojson',data:blank});m.addSource('junctions',{type:'geojson',data:blank});m.addSource('approach-lines',{type:'geojson',data:blank});m.addSource('approach-pins',{type:'geojson',data:blank});
 // An invisible hit-test layer, not a second rendering of the road network.
 m.addLayer({id:'road-surface',type:'line',source:'roads',paint:{'line-width':14,'line-opacity':0}});
 m.addLayer({id:'custom-roads',type:'line',source:'roads',filter:['all',['==',['get','custom'],true],['==',['get','closed'],false]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#a7a5a0','line-width':['interpolate',['exponential',2],['zoom'],12,1,16,2,19,12,21,48]}});
 m.addLayer({id:'closed-roads',type:'line',source:'roads',filter:['==',['get','closed'],true],paint:{'line-color':'#bd433c','line-width':3,'line-dasharray':[2,2]}});
 m.addLayer({id:'congestion',type:'line',source:'roads',layout:{visibility:'none','line-cap':'round'},paint:{'line-color':['interpolate',['linear'],['coalesce',['feature-state','load'],0],0,'#55c17b',.5,'#e7c354',1,'#e25548'],'line-width':['interpolate',['linear'],['zoom'],12,2,18,5,21,10],'line-opacity':['case',['>=',['coalesce',['feature-state','load'],-1],0],.8,0]}});
 m.addLayer({id:'selected-road',type:'line',source:'roads',filter:['==',['get','id'],''],paint:{'line-color':'#f7c759','line-width':4}});
 for(let i=0;i<paints.length;i++)registerVehicle(m,'car'+i,'vehicles/audi-a5-avant/'+paints[i]+'.png',false);
 registerVehicle(m,'truck','delivery_truck.svg',true);
 const bus=document.createElement('canvas');bus.width=48;bus.height=96;const bg=bus.getContext('2d')!;bg.fillStyle='#e9d86a';bg.beginPath();bg.roundRect(13,6,22,84,5);bg.fill();bg.fillStyle='#284553';bg.fillRect(16,10,16,11);bg.fillRect(16,75,16,10);for(let y=25;y<72;y+=10){bg.fillRect(14,y,4,7);bg.fillRect(30,y,4,7);}bg.fillStyle='#f7f1dc';bg.fillRect(19,25,10,45);m.addImage('bus',bg.getImageData(0,0,48,96),{pixelRatio:2});
 m.addLayer({id:'cars',type:'symbol',source:'traffic',minzoom:11,layout:{'icon-image':['get','sprite'],'icon-rotate':['get','bearing'],'icon-rotation-alignment':'map','icon-pitch-alignment':'map','icon-allow-overlap':true,'icon-ignore-placement':true,'icon-size':['interpolate',['exponential',2],['zoom'],11,.2,16,.45,19,1,21,4]}});
 m.addLayer({id:'junction-nodes',type:'circle',source:'junctions',minzoom:13,paint:{'circle-radius':['interpolate',['linear'],['zoom'],13,2.5,16,5,19,8],'circle-color':['match',['get','kind'],'signal','#397bdc','stop','#d84d45','yield','#dba641','priority','#8d6ab8','roundabout','#399c83','#628176'],'circle-stroke-width':1.5,'circle-stroke-color':'#ffffff'}});
 m.addLayer({id:'junction-selected',type:'circle',source:'junctions',filter:['==',['get','id'],''],paint:{'circle-radius':11,'circle-color':'#3d7cdb','circle-opacity':.25,'circle-stroke-color':'#2661bc','circle-stroke-width':2}});
 m.addLayer({id:'approach-hit',type:'line',source:'approach-lines',paint:{'line-color':'#3586d9','line-width':22,'line-opacity':0}});
 m.addLayer({id:'approach-highlight',type:'line',source:'approach-lines',paint:{'line-color':['case',['get','selected'],'#2470d0','#6b9dcf'],'line-width':['case',['get','selected'],6,3],'line-opacity':.85}});
 const signs=[['auto','#64748b'],['yield','#d49b2d'],['priority','#a17cc8'],['stop','#cf423c'],['signal','#397bdc'],['roundabout','#399c83']];
 for(const [kind,color] of signs){const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d')!;g.translate(32,32);g.fillStyle=color;g.strokeStyle='white';g.lineWidth=4;g.beginPath();g.arc(0,0,29,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='white';g.strokeStyle='white';g.lineWidth=4;
 if(kind==='yield'){g.beginPath();g.moveTo(-14,-10);g.lineTo(14,-10);g.lineTo(0,15);g.closePath();g.stroke();}
 else if(kind==='priority'){g.rotate(Math.PI/4);g.fillRect(-12,-12,24,24);}
 else if(kind==='stop'){g.font='bold 15px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',0,1);}
 else if(kind==='signal'){g.fillStyle='#26313b';g.fillRect(-10,-21,20,42);for(const [i,col] of ['#ff5b50','#ffd54f','#61db81'].entries()){g.beginPath();g.fillStyle=col;g.arc(0,-13+i*13,5,0,Math.PI*2);g.fill();}}
 else{g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(kind==='roundabout'?'↻':'+',0,0);}
 m.addImage('control-'+kind,g.getImageData(0,0,64,64),{pixelRatio:2});}
 m.addLayer({id:'approach-pins',type:'symbol',source:'approach-pins',layout:{'icon-image':['concat','control-',['get','kind']],'icon-size':['case',['get','selected'],1,.85],'icon-allow-overlap':true,'icon-ignore-placement':true}});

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
 const data:FeatureCollection<Point>={type:'FeatureCollection',features:f.cars.map(c=>({type:'Feature',geometry:{type:'Point',coordinates:c.position},properties:{id:c.id,speed:c.speed,bearing:c.bearing,sprite:c.kind==='truck'?'truck':c.kind==='bus'?'bus':c.kind==='taxi'?'car4':'car'+c.color,scale:1/Math.max(.1,Math.cos(c.position[1]*Math.PI/180))}}))};(m.getSource('traffic') as GeoJSONSource|undefined)?.setData(data);
 if(!heat||!m.getSource('roads'))return;
 const loads=new Map<string,number>();for(const c of f.cars){const id=c.edge.slice(0,-2);loads.set(id,Math.max(loads.get(id)??0,c.speed<1?1:c.speed<4?.65:c.speed<9?.35:.12));}
 for(const id of lastLoads)if(!loads.has(id))m.removeFeatureState({source:'roads',id},'load');
 for(const [id,load] of loads)m.setFeatureState({source:'roads',id},{load});lastLoads=new Set(loads.keys());
}


export function showApproaches(m:GLMap,n:Network|null,j:Junction|undefined,selected:string){
 const lines:FeatureCollection<LineString>={type:'FeatureCollection',features:[]},pins:FeatureCollection<Point>={type:'FeatureCollection',features:[]};
 if(n&&j){
 const adjacency=new Map<string,string[]>();
 for(const r of n.roads){if(r.closed)continue;for(const [a,b] of [[r.from,r.to],[r.to,r.from]]){const list=adjacency.get(a)??[];if(!list.includes(b))list.push(b);adjacency.set(a,list);}}
 for(const a of j.approaches){const path:Coord[]=[j.point];let prev=j.id,at=a.from,remaining=32;
 for(let i=0;i<30&&remaining>0;i++){const p=n.nodes[prev],q=n.nodes[at];if(!p||!q)break;const d=distance(p,q);if(d>=remaining&&d>0){const t=remaining/d;path.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);break;}
 path.push(q);remaining-=d;const neighbors=adjacency.get(at)??[];if(neighbors.length!==2)break;const next=neighbors.find(x=>x!==prev);if(!next||next===j.id)break;prev=at;at=next;}
 if(path.length<2)continue;const properties={id:a.id,junction:j.id,kind:ruleFor(n,j,a),selected:a.id===selected};
 lines.features.push({type:'Feature',geometry:{type:'LineString',coordinates:path},properties});
 pins.features.push({type:'Feature',geometry:{type:'Point',coordinates:path[path.length-1]},properties});
 }}
 (m.getSource('approach-lines') as GeoJSONSource|undefined)?.setData(lines);(m.getSource('approach-pins') as GeoJSONSource|undefined)?.setData(pins);
}
