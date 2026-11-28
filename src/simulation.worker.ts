import {Engine} from './engine';
import {initial,valid,type Command} from './model';
const engine=new Engine();
let speed=1,acc=0,last=performance.now();
const emit=()=>postMessage(engine.state);
onmessage=(event:MessageEvent<Command>)=>{
 const m=event.data;
 switch(m.type){
 case 'speed':speed=Math.max(0,Math.min(10,m.value));acc=0;break;
 case 'demand':engine.state.demand=Math.max(.25,Math.min(3,m.value));break;
 case 'reset':engine.state=initial();acc=0;break;
 case 'load':if(valid(m.state)){engine.state=structuredClone(m.state);acc=0;}break;
 case 'snapshot':break;
 }
 emit();
};
setInterval(()=>{
 const now=performance.now();
 acc+=Math.min(.25,(now-last)/1000)*speed;last=now;
 while(acc>=.05){engine.step(.05);acc-=.05;}
 emit();
},50);
