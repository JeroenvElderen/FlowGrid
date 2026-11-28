import {GeoEngine} from './engine';
import {makeDemand} from './demand';
import {type Network,type Comparison} from './network';
export type ExperimentRequest={before:Network;after:Network;demand:number;duration:number;seed:number;startHour:number};
export function runExperiment(input:ExperimentRequest,progress?:(done:number)=>void):Comparison{
 const {before,after,duration,seed,demand,startHour}=input;
 const model=makeDemand(before);
 if(model.all.ids.length<2)throw Error('Import a connected road network first.');
 const base=new GeoEngine(before,seed,model,startHour),changed=new GeoEngine(after,seed,model,startHour);
 base.demand=changed.demand=demand;
 const ticks=Math.round(duration*10);
 for(let i=0;i<ticks;i++){base.step(.1);changed.step(.1);if(i%300===0)progress?.(i/ticks);}
 return {before:base.metrics(),after:changed.metrics(),duration,demand,seed,startHour};
}
