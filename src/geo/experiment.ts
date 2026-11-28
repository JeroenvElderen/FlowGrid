import {GeoEngine} from './engine';
import {edges,type Network,type Comparison} from './network';
export type ExperimentRequest={before:Network;after:Network;demand:number;duration:number;seed:number};
export function runExperiment(input:ExperimentRequest,progress?:(done:number)=>void):Comparison{
 const {before,after,duration,seed,demand}=input;
 const pool=[...new Set(edges(before).map(e=>e.from))].sort();
 if(pool.length<2)throw Error('Import a connected road network first.');
 const base=new GeoEngine(before,seed,pool),changed=new GeoEngine(after,seed,pool);
 base.demand=changed.demand=demand;
 const ticks=Math.round(duration*10);
 for(let i=0;i<ticks;i++){base.step(.1);changed.step(.1);if(i%300===0)progress?.(i/ticks);}
 return {before:base.metrics(),after:changed.metrics(),duration,demand,seed};
}
