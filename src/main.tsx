import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {initial,phase,type Snapshot,type Command} from './model';
import {createScene} from './scene';
import {save,load} from './storage';
import './style.css';
function App(){
 const host=useRef<HTMLDivElement>(null),worker=useRef<Worker|null>(null),scene=useRef<Awaited<ReturnType<typeof createScene>>>(undefined),latest=useRef(initial());
 const [state,setState]=useState<Snapshot>(initial),[speed,setSpeed]=useState(1),[status,setStatus]=useState('Starting engine…');
 function send(m:Command){worker.current?.postMessage(m);}
 useEffect(()=>{
  let alive=true;
  const w=new Worker(new URL('./simulation.worker.ts',import.meta.url),{type:'module'});worker.current=w;
  w.onmessage=(e:MessageEvent<Snapshot>)=>{latest.current=e.data;setState(e.data);};
  w.onerror=()=>setStatus('Simulation worker failed.');
  if(host.current)createScene(host.current,()=>latest.current,()=>alive).then(s=>{if(alive){scene.current=s;setStatus('Simulation ready');}else s?.destroy();}).catch(()=>{if(alive)setStatus('Graphics unavailable on this device.');});
  return()=>{alive=false;w.terminate();worker.current=null;scene.current?.destroy();scene.current=undefined;};
 },[]);
 const clock=new Date(Date.UTC(2026,0,1,8,0,Math.floor(state.time))).toISOString().slice(11,19);
 const p=phase(state.time);
 return <main><header><div><div className="brand">FLOW<span>GRID</span></div><small>TRAFFIC ENGINEERING · v0.1</small></div><div className="clock">{clock}<small>{p===0?'East / west green':p===1?'North / south green':'All red · clearance'}</small></div></header>
 <section className="metrics"><div><small>ACTIVE VEHICLES</small><strong>{state.cars.length}</strong></div><div><small>COMPLETED TRIPS</small><strong>{state.completed}</strong></div><div><small>STOPPED</small><strong>{state.cars.filter(c=>c.speed<.5).length}</strong></div></section>
 <div className="map" ref={host}/><section className="controls"><div className="buttons">{[0,1,2,5,10].map(n=><button key={n} aria-pressed={speed===n} className={speed===n?'selected':''} onClick={()=>{setSpeed(n);send({type:'speed',value:n});}}>{n===0?'Pause':n+'×'}</button>)}<button onClick={()=>scene.current?.fit()}>Fit</button><button onClick={()=>scene.current?.rotate()}>Rotate</button></div>
 <label>Traffic demand <strong>{Math.round(state.demand*100)}%</strong><input type="range" min=".25" max="3" step=".25" value={state.demand} onChange={e=>send({type:'demand',value:Number(e.target.value)})}/></label>
 <div className="buttons"><button onClick={async()=>{try{await save(latest.current);setStatus('World saved locally');}catch{setStatus('Save failed');}}}>Save world</button><button onClick={async()=>{try{const s=await load();if(s){send({type:'load',state:s});setStatus('World loaded');}else setStatus('No saved world');}catch{setStatus('Load failed');}}}>Load world</button><button onClick={()=>{send({type:'reset'});setStatus('Demo reset');}}>Reset demo</button></div><small role="status">{status} · Drag to pan, pinch or scroll to zoom.</small></section></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
