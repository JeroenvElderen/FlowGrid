import {useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {Map as GLMap} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {BRAY,emptyFrame,importArea,nearestNode,distance,mergeNetwork,junctionIndex,ruleFor,signalGreen,direction,availableTurns,movementMask,phaseCount,phaseDuration,activePhase,roadLanes,laneAccess,TURNS,type Lane,type LaneAccess,type Turn,type Rule,type JunctionConfig,type Coord,type Network,type Frame,type Comparison,type Metrics} from './geo/network';
import {makeMap,setup,showNetwork,showTraffic,setReference,setCongestion,setJunctions,showJunctions,showApproaches} from './geo/map';
import {demandFactor,hourAt} from './geo/demand';
import {saveRegion,loadRegion} from './geo/storage';
import './style.css';
function App(){
 const host=useRef<HTMLDivElement>(null),map=useRef<GLMap|null>(null),worker=useRef<Worker|null>(null),world=useRef<Network|null>(null),abort=useRef<AbortController|null>(null),mode=useRef<'select'|'draw'|'curve'>('select'),start=useRef<string|null>(null),bend=useRef<Coord|null>(null),heatRef=useRef(true),baseline=useRef<Network|null>(null),experiment=useRef<Worker|null>(null);
 const [network,setNetwork]=useState<Network|null>(null),[frame,setFrame]=useState<Frame>(emptyFrame),[speed,setSpeed]=useState(1),[demand,setDemand]=useState(1),[side,setSide]=useState<'left'|'right'>('left'),[status,setStatus]=useState('Move the map and import a region.'),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[selected,setSelected]=useState(''),[tool,setTool]=useState<'select'|'draw'|'curve'>('select'),[center,setCenter]=useState<Coord>(BRAY),[reference,setRef]=useState(true),[heat,setHeat]=useState(true),[large,setLarge]=useState(false),[panel,setPanel]=useState<'world'|'traffic'|'build'|'compare'|null>('world'),[nodesVisible,setNodesVisible]=useState(true),[junctionId,setJunctionId]=useState(''),[approachId,setApproachId]=useState(''),[laneIndex,setLaneIndex]=useState(0),[result,setResult]=useState<Comparison|null>(null),[progress,setProgress]=useState<number|null>(null),[duration,setDuration]=useState(600),[startHour,setStartHour]=useState(7.5);
 function clearExperiment(){experiment.current?.terminate();experiment.current=null;setProgress(null);setResult(null);}
 function apply(n:Network){clearExperiment();start.current=null;bend.current=null;world.current=n;setNetwork(n);setSelected('');setJunctionId('');setApproachId('');map.current?.setFilter('junction-selected',['==',['get','id'],'']);map.current?.setFilter('selected-road',['==',['get','id'],'']);if(map.current)showNetwork(map.current,n);worker.current?.postMessage({type:'network',network:n});}
 useEffect(()=>{if(!host.current)return;let m:GLMap;try{m=makeMap(host.current);}catch{setStatus('WebGL unavailable.');return;}map.current=m;const w=new Worker(new URL('./geo/worker.ts',import.meta.url),{type:'module'});worker.current=w;w.onmessage=(e:MessageEvent<Frame>)=>{setFrame(e.data);showTraffic(m,e.data,heatRef.current);};w.onerror=()=>setStatus('Simulation worker error.');
 m.on('load',()=>{setup(m);setReference(m,true);setCongestion(m,true);setReady(true);});m.on('moveend',()=>{const c=m.getCenter();setCenter([c.lng,c.lat]);});
 m.on('click',e=>{const n=world.current;if(!n||!m.getLayer('road-surface'))return;const p:Coord=[e.lngLat.lng,e.lngLat.lat];if(mode.current!=='select'){
 if(mode.current==='curve'&&start.current&&!bend.current){bend.current=p;setStatus('Curve guide set. Tap the end road node.');return;}
 const id=nearestNode(n,p,45);if(!id){setStatus('Tap close to an imported road node.');return;}
 if(!start.current){start.current=id;setStatus(mode.current==='curve'?'Tap a curve guide point.':'Start selected. Tap another road node.');return;}
 const a=start.current,guide=bend.current;start.current=null;bend.current=null;
 if(a===id||distance(n.nodes[a],n.nodes[id])<5){setStatus('Select two distinct road nodes.');return;}
 if(!guide&&n.roads.some(r=>(r.from===a&&r.to===id)||(r.from===id&&r.to===a))){setStatus('A road already connects these nodes.');return;}
 const uid=crypto.randomUUID(),nodes={...n.nodes},roads=[...n.roads],ids=[a];
 if(guide){const p0=nodes[a],p2=nodes[id],count=Math.min(40,Math.max(4,Math.ceil((distance(p0,guide)+distance(guide,p2))/12)));for(let i=1;i<count;i++){const t=i/count,u=1-t,k='custom:'+uid+':node:'+i;nodes[k]=[u*u*p0[0]+2*u*t*guide[0]+t*t*p2[0],u*u*p0[1]+2*u*t*guide[1]+t*t*p2[1]];ids.push(k);}}
 ids.push(id);for(let i=1;i<ids.length;i++)roads.push({id:'custom:'+uid+':'+i,from:ids[i-1],to:ids[i],name:'New connector',kind:'residential',oneway:false,lanes:2,speed:40,closed:false,custom:true});
 apply({...n,nodes,roads});setStatus('Connector added; traffic restarted. Crossings require explicit connections.');return;
 }const box:[[number,number],[number,number]]=[[e.point.x-8,e.point.y-8],[e.point.x+8,e.point.y+8]];
 const pin=m.queryRenderedFeatures(box,{layers:['approach-pins']})[0];
 if(pin){setJunctionId(String(pin.properties.junction));setApproachId(String(pin.properties.id));setSelected('');setPanel(null);setStatus('Choose a control for this incoming road.');return;}
 const hit=m.queryRenderedFeatures(box,{layers:['junction-nodes']})[0];
 if(hit){const id=String(hit.properties.id);setJunctionId(id);setApproachId('');setSelected('');m.setFilter('selected-road',['==',['get','id'],'']);m.setFilter('junction-selected',['==',['get','id'],id]);setPanel(null);setStatus('Tap an incoming road or its sign marker to edit.');const point=n.nodes[id];if(point&&m.getZoom()<18.5)m.easeTo({center:point,zoom:18.5,duration:450});return;}
 const approach=m.queryRenderedFeatures(box,{layers:['approach-hit']})[0];
 if(approach){setJunctionId(String(approach.properties.junction));setApproachId(String(approach.properties.id));setSelected('');setPanel(null);setStatus('Choose a control for this incoming road.');return;}
 setJunctionId('');setApproachId('');m.setFilter('junction-selected',['==',['get','id'],'']);const f=m.queryRenderedFeatures(e.point,{layers:['road-surface']})[0];const id=String(f?.properties?.id??'');setSelected(id);m.setFilter('selected-road',['==',['get','id'],id]);});
 return()=>{abort.current?.abort();experiment.current?.terminate();w.terminate();m.remove();map.current=null;worker.current=null;};},[]);
 async function importHere(expand=false){if(!map.current||busy)return;if(network&&!expand&&!window.confirm('Replace the current region? Save it first if needed.'))return;const c=map.current.getCenter(),p:Coord=[c.lng,c.lat];const controller=new AbortController();abort.current=controller;setBusy(true);setStatus('Importing roads, homes, workplaces and destinations…');const timer=setTimeout(()=>controller.abort(),60000);try{const n=await importArea(p,side,controller.signal,large);const next=expand&&world.current?mergeNetwork(world.current,n):n;baseline.current=structuredClone(next);apply(next);map.current?.jumpTo({center:p,zoom:large?13.7:14.7});setPanel(null);setStatus(expand?'Region expanded. New comparison baseline recorded.':'Traffic running. Tap a junction to improve flow.');}catch(e){setStatus(e instanceof Error?e.message:'Import failed.');}finally{clearTimeout(timer);setBusy(false);}}
 const junctions=useMemo(()=>network?junctionIndex(network):new Map<string,import('./geo/network').Junction>(),[network]);
 const junction=junctions.get(junctionId);
 const approach=junction?.approaches.find(a=>a.id===approachId);
 const selectedLane=approach?.lanes[Math.min(laneIndex,Math.max(0,approach.lanes.length-1))];
 const laneNumber=Math.min(laneIndex,Math.max(0,(approach?.lanes.length??1)-1));
 useEffect(()=>{setLaneIndex(0);},[approachId]);
 useEffect(()=>{if(map.current&&ready)showApproaches(map.current,network,junction,approachId);},[network,junction,approachId,ready]);
 function updateJunction(change:(c:JunctionConfig)=>JunctionConfig){
  const n=world.current;if(!n||!junctionId)return;
  const config=n.junctions??{},current=config[junctionId]??{rules:{},green:25};
  const next={...config,[junctionId]:change(current)},updated={...n,junctions:next};
  clearExperiment();world.current=updated;setNetwork(updated);if(map.current)showJunctions(map.current,updated);worker.current?.postMessage({type:'controls',config:next});setStatus('Junction updated live. Save region to retain changes.');
 }
 function editLane(roadId:string,reverse:boolean,index:number,patch:Partial<Lane>){
  const n=world.current;if(!n)return;const road=n.roads.find(r=>r.id===roadId);if(!road)return;
  const lanes=roadLanes(road,reverse);if(!lanes[index])return;lanes[index]={...lanes[index],...patch};
  // Lane access follows the whole imported OSM way; turn arrows apply to the selected segment only.
  const way=road.id.startsWith('osm:')?road.id.split(':').slice(0,2).join(':')+':':null;
  const updated={...n,roads:n.roads.map(r=>{
   if(r.id!==roadId&&(!way||!r.id.startsWith(way)||(!('access' in patch)&&!('schedule' in patch))))return r;
   const data=roadLanes(r,reverse);if(!data[index])return r;
   data[index]=r.id===roadId?lanes[index]:{...data[index],...('access' in patch?{access:patch.access!}:{}),...('schedule' in patch?{schedule:patch.schedule}:{})};
   return {...r,...(reverse?{backwardLaneData:data}:{forwardLaneData:data})};
  })};
  clearExperiment();world.current=updated;setNetwork(updated);if(map.current)showNetwork(map.current,updated);worker.current?.postMessage({type:'network',network:updated});setStatus('Lane updated. Traffic restarted with the new lane layout.');
 }
 function toggleNodes(){const v=!nodesVisible;setNodesVisible(v);if(map.current)setJunctions(map.current,v);if(!v){setJunctionId('');setApproachId('');map.current?.setFilter('junction-selected',['==',['get','id'],'']);}}
 const road=network?.roads.find(r=>r.id===selected);
 function edit(patch:Partial<NonNullable<typeof road>>){if(!network||!road)return;apply({...network,roads:network.roads.map(r=>r.id===road.id?{...r,...patch}:r)});setSelected(road.id);map.current?.setFilter('selected-road',['==',['get','id'],road.id]);setStatus('Road updated; traffic simulation restarted.');}
 function chooseTool(t:'select'|'draw'|'curve'){if(t!=='select'){setJunctionId('');setApproachId('');map.current?.setFilter('junction-selected',['==',['get','id'],'']);}mode.current=t;start.current=null;bend.current=null;setTool(t);setStatus(t==='select'?'Tap a road to edit.':t==='draw'?'Tap two existing road nodes.':'Tap start node, guide point, then end node.');}
 function changeRef(){if(map.current)setReference(map.current,!reference);setRef(!reference);}
 function changeHeat(){heatRef.current=!heat;setHeat(!heat);if(map.current)setCongestion(map.current,!heat);}
 const laneLabels:Record<LaneAccess,string>={general:'General traffic',bus:'Bus only',busTaxi:'Bus and taxi',bicycle:'Bicycle only',closed:'Closed'};
 const turnLabels:Record<Turn,string>={left:'↰ Left',straight:'↑ Straight',right:'↱ Right',uturn:'↶ U-turn'};
 const ruleLabels:Record<Rule,string>={auto:'None (uncontrolled)',yield:'Give way',priority:'Priority',stop:'Stop sign',signal:'Traffic lights',roundabout:'Roundabout yield'};
 function compare(){
  const before=baseline.current,after=world.current;
  if(!before||!after)return;
  clearExperiment();
  const w=new Worker(new URL('./geo/experiment.worker.ts',import.meta.url),{type:'module'});experiment.current=w;setProgress(0);setStatus('Running two identical-demand traffic experiments…');
  w.onmessage=(e:MessageEvent<{type:string;value?:number;result?:Comparison;message?:string}>)=>{
   if(experiment.current!==w)return;
   if(e.data.type==='progress')setProgress(e.data.value??0);
   else {experiment.current=null;w.terminate();setProgress(null);if(e.data.type==='result'&&e.data.result){setResult(e.data.result);setStatus('Comparison finished. Both scenarios used identical trip requests.');}else setStatus(e.data.message??'Comparison failed.');}
  };
  w.onerror=()=>{if(experiment.current===w){experiment.current=null;w.terminate();setProgress(null);setStatus('Comparison worker failed.');}};
  w.postMessage({before,after,demand,duration,seed:20261128,startHour});
 }
 const fmt=(v:number|null,d=1)=>v===null?'—':v.toFixed(d);
 const percent=(v:Metrics)=>v.requested?100*v.completed/v.requested:0;
 const idle=(v:Metrics)=>v.vehicleSeconds?100*v.stoppedSeconds/v.vehicleSeconds:0;
 const clock=new Date(Date.UTC(2026,0,1,0,0,Math.floor(startHour*3600+frame.time))).toISOString().slice(11,19);
 const hour=hourAt(startHour,frame.time),factor=demandFactor(hour);
 const changeHour=(v:number)=>{clearExperiment();setStartHour(v);worker.current?.postMessage({type:'hour',value:v});setStatus('Traffic restarted at selected time of day.');};
 return <main>
 <div className="map" ref={host}/>
 <header><div><div className="brand">FLOW<span>GRID</span></div><small>TRAFFIC SANDBOX · v0.9</small></div><div className="clock">{clock}<small>SIMULATION TIME</small></div></header>
 <section className="metrics"><div><small>AVG SPEED</small><strong>{fmt(frame.metrics.avgSpeed,0)} <span>km/h</span></strong></div><div><small>STOPPED / ACTIVE</small><strong>{frame.metrics.stopped}/{frame.metrics.active}</strong></div><div><small>COMPLETED TRIPS</small><strong>{frame.completed}</strong></div></section>
 <div className="map-tools"><button disabled={!ready} onClick={changeRef}>{reference?'Hide labels':'Show labels'}</button><button disabled={!network} className={heat?'selected':''} onClick={changeHeat}>Traffic heat</button><button disabled={!network} className={nodesVisible?'selected':''} onClick={toggleNodes}>{nodesVisible?'Hide junctions':'Show junctions'}</button></div>
 <section className="dock">
 <div className="timebar">{[0,1,2,5,10].map(n=><button key={n} aria-pressed={speed===n} className={speed===n?'selected':''} onClick={()=>{setSpeed(n);worker.current?.postMessage({type:'speed',value:n});}}>{n===0?'Ⅱ':n+'×'}</button>)}<span className="time-label">{frame.metrics.stopped} stopped · {frame.metrics.pending} waiting to enter</span></div>
 <nav>{(['world','traffic','build','compare'] as const).map(t=><button key={t} className={panel===t?'selected':''} onClick={()=>setPanel(panel===t?null:t)}>{t==='world'?'Map':t==='traffic'?'Traffic':t==='build'?'Roads':'Compare'}</button>)}<button onClick={()=>setPanel(null)}>Hide</button></nav>
 {panel&&<div className="panel">
 {panel==='world'&&<>
 <div className="buttons"><button disabled={!ready||busy} onClick={()=>importHere(false)}>{busy?'Importing…':'Import map centre'}</button><button disabled={!ready||busy||!network} onClick={()=>importHere(true)}>Expand here</button><button disabled={!ready} onClick={()=>map.current?.flyTo({center:BRAY,zoom:14.7})}>Bray</button></div>
 <div className="buttons"><button className={!large?'selected':''} onClick={()=>setLarge(false)}>1.8 km</button><button className={large?'selected':''} onClick={()=>setLarge(true)}>3.6 km</button><button disabled={!ready} onClick={()=>{const c=prompt('Latitude, longitude (decimal degrees)');if(!c)return;const parts=c.split(',').map(Number),[lat,lon]=parts;if(parts.length!==2||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>84||Math.abs(lon)>180){setStatus('Enter valid latitude and longitude.');return;}map.current?.flyTo({center:[lon,lat],zoom:14.7});}}>Coordinates</button></div>
 <small>{network?network.roads.length+' road segments · '+junctions.size+' junction nodes':center[1].toFixed(4)+', '+center[0].toFixed(4)} · simulated traffic, not live traffic</small>
 <div className="buttons"><button disabled={!network||busy} onClick={async()=>{try{if(world.current)await saveRegion(world.current);setStatus('Region and edits saved locally.');}catch{setStatus('Save failed.');}}}>Save region</button><button disabled={!ready||busy} onClick={async()=>{try{const n=await loadRegion();if(!n){setStatus('No saved region.');return;}if(world.current&&!window.confirm('Replace current region with saved region?'))return;setSide(n.side);baseline.current=structuredClone(n);apply(n);map.current?.jumpTo({center:n.center,zoom:14.7});setPanel(null);setStatus('Saved region loaded as a new comparison baseline.');}catch{setStatus('Load failed.');}}}>Load region</button></div>
 </>}
 {panel==='traffic'&&<><strong>Time of day</strong><div className="buttons">{[{h:7.5,label:'Morning'},{h:12,label:'Midday'},{h:17,label:'Evening'},{h:23,label:'Night'}].map(p=><button key={p.h} className={startHour===p.h?'selected':''} onClick={()=>changeHour(p.h)}>{p.label}</button>)}</div><label>Start time <strong>{Math.floor(startHour).toString().padStart(2,'0')}:{Math.round((startHour%1)*60).toString().padStart(2,'0')}</strong><input type="range" min="0" max="23.5" step=".5" value={startHour} onChange={e=>changeHour(Number(e.target.value))}/></label><small>Current demand profile: {factor.toFixed(2)}× base rate · {network?.places?.length??0} imported destinations and residential features. Changing start time resets traffic.</small><label>Traffic demand <strong>{Math.round(demand*100)}%</strong><input type="range" min=".25" max="3" step=".25" value={demand} onChange={e=>{const v=Number(e.target.value);clearExperiment();setDemand(v);worker.current?.postMessage({type:'demand',value:v});}}/></label><button disabled={busy} onClick={()=>{const s=side==='left'?'right':'left';setSide(s);if(network)apply({...network,side:s});}}>{side==='left'?'Left-hand traffic':'Right-hand traffic'}</button><small>Traffic heat: green = moving, red = slow/stopped; unoccupied roads have no measured speed.</small></>}
 {panel==='compare'&&<div className="compare-panel">
 <strong>Does your change improve traffic?</strong>
 <small>Baseline = imported or loaded network. Both tests start empty with the same trip requests, demand and seed.</small>
 <div className="buttons"><button disabled={!network||progress!==null} onClick={()=>{if(!world.current)return;baseline.current=structuredClone(world.current);clearExperiment();setStatus('Current network recorded as baseline.');}}>Set current as baseline</button><button disabled={!network||progress!==null} onClick={()=>{if(baseline.current&&window.confirm('Restore the comparison baseline and discard current edits?')){setSide(baseline.current.side);apply(structuredClone(baseline.current));setStatus('Baseline restored.');}}}>Restore baseline</button></div>
 <div className="buttons">{[300,600,900].map(s=><button key={s} disabled={progress!==null} className={duration===s?'selected':''} onClick={()=>{setDuration(s);setResult(null);}}>{s/60} min</button>)}<button className="selected" disabled={!network||progress!==null} onClick={compare}>Run comparison</button></div>
 <small>Start: {Math.floor(startHour).toString().padStart(2,'0')}:{Math.round(startHour%1*60).toString().padStart(2,'0')} · Demand: {Math.round(demand*100)}% · experiment runs faster than live time when the device allows.</small>
 {progress!==null&&<><progress value={progress} max={1}/><div className="buttons"><span>{Math.floor(progress*100)}% complete</span><button onClick={()=>{clearExperiment();setStatus('Comparison cancelled.');}}>Cancel</button></div></>}
 {result&&<><table className="results"><thead><tr><th>Metric</th><th>Before</th><th>After</th></tr></thead><tbody>
 {[
 ['Trip requests',String(result.before.requested),String(result.after.requested)],
 ['Completed',String(result.before.completed),String(result.after.completed)],
 ['Completion rate',fmt(percent(result.before))+'%',fmt(percent(result.after))+'%'],
 ['Rejected trips',String(result.before.failed),String(result.after.failed)],
 ['Still travelling',String(result.before.active),String(result.after.active)],
 ['Waiting to enter',String(result.before.pending),String(result.after.pending)],
 ['Mean completed trip',fmt(result.before.avgTrip)+' s',fmt(result.after.avgTrip)+' s'],
 ['Mean driving speed',fmt(result.before.avgSpeed)+' km/h',fmt(result.after.avgSpeed)+' km/h'],
 ['Stopped time share',fmt(idle(result.before))+'%',fmt(idle(result.after))+'%'],
 ['Stopped vehicle-minutes',fmt(result.before.stoppedSeconds/60),fmt(result.after.stoppedSeconds/60)]
 ].map(([name,b,a])=><tr key={name}><td>{name}</td><td>{b}</td><td>{a}</td></tr>)}
 </tbody></table><small>Compare completion and rejected trips alongside speed and waiting; unfinished trips are excluded from mean completed trip time. Demand is estimated from OSM destinations and generic daily profiles, not observed traffic counts. Stopped time includes entry queues.</small></>}
 </div>}
 {panel==='build'&&<><div className="buttons">{(['select','draw','curve'] as const).map(t=><button key={t} disabled={!network} className={tool===t?'selected':''} onClick={()=>chooseTool(t)}>{t==='select'?'Inspect':t==='draw'?'Straight':'Curved'}</button>)}</div><small>Snap to existing road nodes. Curves use one guide point.</small></>}
 </div>}
 {junction&&network&&<div className="road-panel junction-panel">
 <div className="buttons"><strong>Junction · {junction.branches} branches</strong><button onClick={()=>{setJunctionId('');setApproachId('');map.current?.setFilter('junction-selected',['==',['get','id'],'']);}}>Close</button></div>
 <small>Tap a highlighted incoming road or its sign marker on the map.</small>
 <div className="buttons approach-choices">{junction.approaches.map(a=><button key={a.id} className={a.id===approachId?'selected':''} onClick={()=>setApproachId(a.id)}>{direction(a.bearing)} · {a.name}<small>{ruleLabels[ruleFor(network,junction,a)]}</small></button>)}</div>
 {approach&&<div className="approach-editor">
 <strong>{direction(approach.bearing)} · {approach.name}</strong>
 <small>{approach.lanes.length} physical lanes · {approach.lanes.filter(l=>laneAccess(l,hour)==='general').length} general traffic lanes · numbered left to right facing travel direction</small>
 <div className="buttons lane-choices">{approach.lanes.map((l,i)=><button key={i} className={i===laneNumber?'selected':''} onClick={()=>setLaneIndex(i)}>Lane {i+1}<small>{laneLabels[laneAccess(l,hour)]}</small></button>)}</div>
 {selectedLane&&<div className="lane-editor"><strong>Lane {laneNumber+1}</strong><label>Lane access<select value={selectedLane.access} onChange={e=>editLane(approach.road,approach.reverse,laneNumber,{access:e.target.value as LaneAccess,schedule:e.target.value==='general'?undefined:selectedLane.schedule})}>{(Object.keys(laneLabels) as LaneAccess[]).map(k=><option key={k} value={k}>{laneLabels[k]}</option>)}</select></label>
 {selectedLane.access!=='general'&&<><label>Daily timed restriction<input type="checkbox" checked={!!selectedLane.schedule} onChange={e=>editLane(approach.road,approach.reverse,laneNumber,{schedule:e.target.checked?{start:7,end:19}:undefined})}/></label>{selectedLane.schedule&&<div className="buttons">{(['start','end'] as const).map(k=><label key={k}>{k}<input type="time" value={String(Math.floor(selectedLane.schedule![k])).padStart(2,'0')+':'+String(Math.round(selectedLane.schedule![k]%1*60)).padStart(2,'0')} onChange={e=>{const [h,min]=e.target.value.split(':').map(Number);if(Number.isFinite(h)&&Number.isFinite(min))editLane(approach.road,approach.reverse,laneNumber,{schedule:{...selectedLane.schedule!,[k]:h+min/60}});}}/></label>)}</div>}</>}
 <small>Permitted turns for this lane</small><div className="buttons"><button className={!selectedLane.turns?'selected':''} onClick={()=>editLane(approach.road,approach.reverse,laneNumber,{turns:undefined})}>Any turn</button>{availableTurns(network,junction,approach).map(t=><button key={t} className={selectedLane.turns?.includes(t)?'selected':''} onClick={()=>{const old=selectedLane.turns??[];editLane(approach.road,approach.reverse,laneNumber,{turns:old.includes(t)?old.filter(x=>x!==t):[...old,t]});}}>{turnLabels[t]}</button>)}</div></div>}
 <div className="buttons">{(Object.keys(ruleLabels) as Rule[]).map(r=><button key={r} className={ruleFor(network,junction,approach)===r?'selected':''} onClick={()=>updateJunction(c=>({...c,rules:{...c.rules,[approach.id]:r}}))}>{ruleLabels[r]}</button>)}</div>
 {ruleFor(network,junction,approach)==='signal'&&<>
 <small>Lane {laneNumber+1} signals: choose the phases in which each allowed turn receives green. Unchecked in every phase means always red.</small>
 {availableTurns(network,junction,approach).filter(t=>!selectedLane?.turns||selectedLane.turns.includes(t)).map(turn=><div className="movement" key={turn}>
 <div><strong>{turn==='left'?'↰ Left':turn==='right'?'↱ Right':turn==='straight'?'↑ Straight':'↶ U-turn'}</strong><span className={signalGreen(network,junction,approach,frame.time,turn,laneNumber)?'signal-green':'signal-red'}>{signalGreen(network,junction,approach,frame.time,turn,laneNumber)?'GREEN':'RED'}</span></div>
 <div className="buttons">{Array.from({length:phaseCount(network,junction)},(_,p)=>{const checked=Boolean(movementMask(network,junction,approach,turn,laneNumber)&(1<<p));return <button key={p} aria-pressed={checked} className={checked?'selected':''} onClick={()=>{const mask=movementMask(network,junction,approach,turn,laneNumber)^(1<<p);updateJunction(c=>({...c,laneMovements:{...c.laneMovements,[approach.id]:{...c.laneMovements?.[approach.id],[laneNumber]:{...c.laneMovements?.[approach.id]?.[laneNumber],[turn]:mask}}}}));}}>{'ABCD'[p]}</button>;})}</div></div>)}
 </>}
 </div>}
 <div className="buttons"><button onClick={()=>updateJunction(c=>({...c,rules:Object.fromEntries(junction.approaches.map(a=>[a.id,'signal' as Rule]))}))}>Add lights to all roads</button><button onClick={()=>updateJunction(()=>({rules:{},green:25}))}>Remove all controls</button></div>
 {junction.approaches.some(a=>ruleFor(network,junction,a)==='signal')&&<div className="phase-editor"><strong>Signal phases · {activePhase(network,junction,frame.time)<0?'All red':'Phase '+'ABCD'[activePhase(network,junction,frame.time)]}</strong>
 <div className="buttons">{[2,3,4].map(count=><button key={count} className={phaseCount(network,junction)===count?'selected':''} onClick={()=>updateJunction(c=>({...c,phaseCount:count}))}>{count} phases</button>)}</div>
 {Array.from({length:phaseCount(network,junction)},(_,p)=><label key={p}>Phase {'ABCD'[p]} green <strong>{phaseDuration(network,junction,p)}s</strong><input type="range" min="5" max="120" step="1" value={phaseDuration(network,junction,p)} onChange={e=>{const seconds=Array.from({length:4},(_,i)=>phaseDuration(network,junction,i));seconds[p]=Number(e.target.value);updateJunction(c=>({...c,phaseSeconds:seconds}));}}/></label>)}
 <small>4-second all-red interval between phases. Avoid assigning conflicting turns to the same phase; junction clearance is simplified.</small></div>}
 <button onClick={async()=>{try{if(world.current)await saveRegion(world.current);setStatus('Junction settings saved.');}catch{setStatus('Save failed.');}}}>Save changes</button>
 </div>}
 {road&&<div className="road-panel"><div className="buttons"><strong>{road.name}</strong><button onClick={()=>{setSelected('');map.current?.setFilter('selected-road',['==',['get','id'],'']);}}>Close</button></div><small>{road.kind} · {road.oneway?'One way':'Two way'} · {road.speed.toFixed(0)} km/h</small>{([false,true] as const).filter(reverse=>!reverse||!road.oneway).map(reverse=><div key={String(reverse)} className="road-lanes"><small>{reverse?'Backward':'Forward'} · {roadLanes(road,reverse).filter(l=>laneAccess(l,hour)==='general').length} general / {roadLanes(road,reverse).length} physical</small>{roadLanes(road,reverse).map((l,i)=><label key={i}>Lane {i+1}<select value={l.access} onChange={e=>editLane(road.id,reverse,i,{access:e.target.value as LaneAccess,schedule:undefined})}>{(Object.keys(laneLabels) as LaneAccess[]).map(k=><option key={k} value={k}>{laneLabels[k]}</option>)}</select></label>)}</div>)}<div className="buttons"><button onClick={()=>edit({closed:!road.closed})}>{road.closed?'Reopen':'Close'} road</button><button onClick={()=>edit({oneway:!road.oneway,forwardLanes:undefined,backwardLanes:undefined,forwardLaneData:undefined,backwardLaneData:undefined})}>One-way toggle</button><button onClick={()=>edit({lanes:Math.max(road.oneway?1:2,road.lanes-1),forwardLanes:undefined,backwardLanes:undefined,forwardLaneData:undefined,backwardLaneData:undefined})}>− lane</button><span>{road.lanes}</span><button onClick={()=>edit({lanes:Math.min(12,road.lanes+1),forwardLanes:undefined,backwardLanes:undefined,forwardLaneData:undefined,backwardLaneData:undefined})}>+ lane</button><button onClick={()=>edit({speed:Math.max(10,road.speed-10)})}>− speed</button><button onClick={()=>edit({speed:Math.min(130,road.speed+10)})}>+ speed</button>{road.custom&&<button onClick={()=>apply({...network!,roads:network!.roads.filter(r=>r.id!==road.id)})}>Remove segment</button>}</div></div>}
 <small className="status" role="status">{status}</small>
 </section></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
