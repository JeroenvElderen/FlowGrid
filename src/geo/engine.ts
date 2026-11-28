import {makeDemand,demandFactor,hourAt,trip,type DemandModel} from './demand';
import {edges,offsetPoint,junctionIndex,ruleFor,signalGreen,classifyTurn,laneAllows,type VehicleKind,type Turn,type JunctionConfig,type Junction,type Approach,type Network,type Edge,type Frame,type Car,type Metrics} from './network';
type Pending={route:Edge[];kind:VehicleKind;born:number;color:number};
type Agent={id:number;route:Edge[];index:number;s:number;speed:number;lane:number;kind:VehicleKind;color:number;stopEdge?:string;stopSince?:number;born:number};
class Heap{a:{node:string;cost:number}[]=[];push(v:{node:string;cost:number}){let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(this.a[p].cost<=v.cost)break;this.a[i]=this.a[p];i=p;}this.a[i]=v;}pop(){const top=this.a[0],last=this.a.pop();if(this.a.length&&last){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].cost<this.a[c].cost)c++;if(this.a[c].cost>=last.cost)break;this.a[i]=this.a[c];i=c;}this.a[i]=last;}return top;}}

const length=(a:Agent)=>a.kind==='truck'||a.kind==='bus'?10:4.5;
const gap=(a:Agent)=>length(a)+2;
const key=(e:Edge,lane:number)=>e.id+':'+lane;
export class GeoEngine{
 time=0;completed=0;failed=0;demand=1;agents:Agent[]=[];nextId=1;spawn=0;adj=new Map<string,Edge[]>();origins:string[]=[];all:Edge[]=[];degree=new Map<string,number>();controls:Map<string,Junction>;requested=0;admitted=0;tripSeconds=0;stoppedSeconds=0;vehicleSeconds=0;speedSeconds=0;randomState:number;model:DemandModel;startHour=7.5;pending:Pending[]=[];retry=0;locks=new Map<string,{until:number;edge:string}>();
 constructor(public network:Network,seed=20261128,model?:DemandModel,startHour=7.5){this.randomState=seed>>>0;this.model=model??makeDemand(network);this.startHour=startHour;this.controls=junctionIndex(network);this.all=edges(network);for(const e of this.all){const a=this.adj.get(e.from)??[];a.push(e);this.adj.set(e.from,a);}for(const r of network.roads){if(r.closed)continue;for(const id of [r.from,r.to])this.degree.set(id,(this.degree.get(id)??0)+1);}this.origins=this.model.all.ids;}
 random(){this.randomState=(Math.imul(1664525,this.randomState)+1013904223)>>>0;return this.randomState/4294967296;}
 metrics():Metrics{return {time:this.time,requested:this.requested,admitted:this.admitted,completed:this.completed,failed:this.failed,pending:this.pending.length,active:this.agents.length,stopped:this.agents.filter(a=>a.speed<.5).length,avgTrip:this.completed?this.tripSeconds/this.completed:null,stoppedSeconds:this.stoppedSeconds,vehicleSeconds:this.vehicleSeconds,avgSpeed:this.vehicleSeconds?this.speedSeconds/this.vehicleSeconds*3.6:null};}
 updateControls(config:Record<string,JunctionConfig>){this.network={...this.network,junctions:config};this.controls=junctionIndex(this.network);}
 permitted(a:Agent,e:Edge,next:Edge,waiting:Map<string,Map<string,Set<Turn>>>,atStop:boolean,lane=a.lane){
  const j=this.controls.get(e.to);if(!j)return true;
  const p=j.approaches.find(x=>x.id===e.id);if(!p)return true;
  const r=ruleFor(this.network,j,p);
  if(r==='signal')return signalGreen(this.network,j,p,this.time,classifyTurn(this.network,e.from,e.to,next.to),lane);
  if(r==='stop'){
   if(atStop&&a.speed<.15){if(a.stopEdge!==e.id){a.stopEdge=e.id;a.stopSince=this.time;}}
   if(a.stopEdge!==e.id||this.time-(a.stopSince??this.time)<1)return false;
  }
  if(r==='yield'||r==='roundabout'||r==='stop'||r==='auto'){
   const rank=(x:Approach)=>{const v=ruleFor(this.network,j,x);return v==='priority'?100:v==='signal'?([...(waiting.get(j.id)?.get(x.id)??[])].some(t=>x.lanes.some((_,l)=>signalGreen(this.network,j,x,this.time,t,l)))?100:-100):v==='auto'?20:v==='yield'||v==='roundabout'?10:0;};
   const own=rank(p);if(j.approaches.some(x=>x.id!==p.id&&waiting.get(j.id)?.has(x.id)&&rank(x)>own))return false;
  }
  return true;
 }
 eligible(e:Edge,next:Edge|undefined,kind:VehicleKind,hour=hourAt(this.startHour,this.time)){
  const turn=next&&this.controls.has(e.to)?classifyTurn(this.network,e.from,e.to,next.to):undefined;
  return e.laneData.flatMap((l,i)=>laneAllows(l,kind,hour,turn)?[i]:[]);
 }
 route(from:string,to:string,kind:VehicleKind){
  const heap=new Heap(),cost=new Map<string,number>(),prev=new Map<string,string>(),byId=new Map<string,Edge>();
  const hour=hourAt(this.startHour,this.time);
  for(const e of this.adj.get(from)??[]){if(!this.eligible(e,undefined,kind,hour).length)continue;const c=e.length/e.speed;cost.set(e.id,c);byId.set(e.id,e);heap.push({node:e.id,cost:c});}
  let visited=0;
  while(heap.a.length&&visited++<80000){const v=heap.pop();if(v.cost!==cost.get(v.node))continue;const current=byId.get(v.node)!;
   if(current.to===to){const result:Edge[]=[];let id:string|undefined=v.node;while(id!==undefined){result.push(byId.get(id)!);id=prev.get(id);}return result.reverse();}
   for(const e of this.adj.get(current.to)??[]){if(e.to===current.from)continue;if(!this.eligible(current,e,kind,hour).length||!this.eligible(e,undefined,kind,hour).length)continue;const c=v.cost+e.length/e.speed;if(c<(cost.get(e.id)??Infinity)){cost.set(e.id,c);prev.set(e.id,v.node);byId.set(e.id,e);heap.push({node:e.id,cost:c});}}
  }return [];
 }

 step(dt:number){
 this.time+=dt;this.spawn-=dt;
 const occupied=new Map<string,Agent[]>();
 const add=(a:Agent)=>{const k=key(a.route[a.index],a.lane),l=occupied.get(k)??[];l.push(a);occupied.set(k,l);};
 const remove=(a:Agent)=>{const l=occupied.get(key(a.route[a.index],a.lane));if(l){const i=l.indexOf(a);if(i>=0)l.splice(i,1);}};
 for(const a of this.agents)add(a);
 const free=(e:Edge,lane:number,min:number,skip?:Agent)=>!(occupied.get(key(e,lane))??[]).some(v=>v!==skip&&v.s<min);
 // Same seeded request stream for both experiments; entry congestion queues rather than deleting demand.
 const hour=hourAt(this.startHour,this.time);
 if(this.spawn<=1e-8&&this.origins.length>1){
  this.spawn+=Math.max(.12,.7/(this.demand*demandFactor(hour)));
  const request=trip(this.model,hour,this.random(),this.random(),this.random(),this.random());
  this.requested++;
  const r=request.from!==request.to?this.route(request.from,request.to,request.kind):[];
  if(!r.length||r.reduce((s,edge)=>s+edge.length,0)<100||this.pending.length>=2000){this.failed++;}
  else this.pending.push({route:r,kind:request.kind,born:this.time,color:this.requested%5});
 }
 this.retry-=dt;
 if(this.retry<=0&&this.pending.length){this.retry=.5;const attempts=Math.min(60,this.pending.length);
  for(let i=0;i<attempts&&this.agents.length<1000;i++){
   const p=this.pending.shift()!,first=p.route[0];
   const lane=this.eligible(first,p.route[1],p.kind).find(j=>free(first,j,12));
   if(lane===undefined){this.pending.push(p);continue;}
   const id=this.nextId++,agent:Agent={id,route:p.route,index:0,s:0,speed:0,lane,kind:p.kind,color:p.color,born:p.born};
   this.agents.push(agent);add(agent);this.admitted++;
  }
 }
 const ordered=[...occupied.values()].flatMap(l=>[...l].sort((a,b)=>b.s-a.s));
 const done=new Set<number>(), waiting=new Map<string,Map<string,Set<Turn>>>();
 for(const a of this.agents){let remaining=0;for(let i=a.index;i<Math.min(a.route.length,a.index+45);i++){const ed=a.route[i];remaining+=ed.length-(i===a.index?a.s:0);if(remaining>20)break;if(this.controls.has(ed.to)&&i<a.route.length-1){const byApproach=waiting.get(ed.to)??new Map<string,Set<Turn>>(),turns=byApproach.get(ed.id)??new Set<Turn>();turns.add(classifyTurn(this.network,ed.from,ed.to,a.route[i+1].to));byApproach.set(ed.id,turns);waiting.set(ed.to,byApproach);break;}}}
 for(const [id,lock] of this.locks)if(lock.until<=this.time)this.locks.delete(id);
 const available=(a:Agent,e:Edge,lane:number)=>{let room=Infinity;for(const v of occupied.get(key(e,lane))??[]){if(v!==a&&v.s>=a.s)room=Math.min(room,Math.max(0,v.s-a.s-gap(v)));}return room;};
 for(const a of ordered){
  let e=a.route[a.index],room=available(a,e,a.lane);
  const legal=this.eligible(e,a.route[a.index+1],a.kind);
  // Move to a legal turn lane before reaching the stop line. Never cross from an incompatible lane.
  if(!legal.includes(a.lane)&&legal.length){const candidates=[...legal].sort((x,y)=>Math.abs(x-a.lane)-Math.abs(y-a.lane));for(const l of candidates){if(Math.abs(l-a.lane)>1)continue;if((occupied.get(key(e,l))??[]).some(v=>Math.abs(v.s-a.s)<Math.max(gap(v),gap(a))+2))continue;remove(a);a.lane=l;add(a);room=available(a,e,l);break;}}
  // Conservative lane changes: only if adjacent lane has enough space both ahead and behind.
  if(room<12&&e.lanes>1&&e.length-a.s>8){
   for(const l of [a.lane-1,a.lane+1]){if(l<0||l>=e.lanes||!legal.includes(l))continue;const list=occupied.get(key(e,l))??[];if(list.some(v=>Math.abs(v.s-a.s)<Math.max(gap(v),gap(a))+4))continue;const better=available(a,e,l);if(better>room+6){remove(a);a.lane=l;add(a);room=better;break;}}
  }
  // Look ahead over short OSM geometry edges to anticipate queues.
  let look=e.length-a.s;
  for(let i=a.index+1;i<a.route.length&&look<Math.max(45,a.speed*a.speed/6+15)&&i<a.index+45;i++){
   const next=a.route[i],options=this.eligible(next,a.route[i+1],a.kind),l=options.reduce((best,v)=>Math.abs(v-a.lane)<Math.abs(best-a.lane)?v:best,options[0]??-1);if(l<0){room=Math.min(room,Math.max(0,look-.1));break;}
   for(const v of occupied.get(key(next,l))??[]){if(v!==a)room=Math.min(room,Math.max(0,look+v.s-gap(v)));}
   look+=next.length;
  }
  if(a.index<a.route.length-1){
   let dist=0;
   for(let i=a.index;i<Math.min(a.route.length-1,a.index+45);i++){
    const ed=a.route[i];dist+=ed.length-(i===a.index?a.s:0);
    if(dist>Math.max(45,a.speed*a.speed/6+15))break;
    if(this.controls.has(ed.to)){
     const atStop=i===a.index&&dist<=.75;
     const options=this.eligible(ed,a.route[i+1],a.kind);const lane=i===a.index?a.lane:options.reduce((best,v)=>Math.abs(v-a.lane)<Math.abs(best-a.lane)?v:best,options[0]??-1);
     if(!options.includes(lane)||!this.permitted(a,ed,a.route[i+1],waiting,atStop,lane))room=Math.min(room,Math.max(0,dist-.1));
     break;
    }
   }
  }
  let turnLimit=Infinity;
  // Slow for meaningful direction changes rather than every tiny geometry segment.
  let ahead=e.length-a.s;
  for(let i=a.index;i<Math.min(a.route.length-1,a.index+30)&&ahead<55;i++){
   const cur=a.route[i],next=a.route[i+1],p=this.network.nodes[cur.from],q=this.network.nodes[cur.to],r=this.network.nodes[next.to];
   const cos=Math.cos(q[1]*Math.PI/180),x=(q[0]-p[0])*cos,y=q[1]-p[1],u=(r[0]-q[0])*cos,v=r[1]-q[1];
   const angle=Math.abs(Math.atan2(x*v-y*u,x*u+y*v));
   if(angle>.65){const speed=angle>2.4?3:angle>1.1?5.5:8.5;turnLimit=Math.min(turnLimit,Math.sqrt(speed*speed+5*Math.max(0,ahead)));break;}
   ahead+=next.length;
  }
  const maxSpeed=Math.min(e.speed,a.kind==='truck'||a.kind==='bus'?23:36,turnLimit),target=Math.min(maxSpeed,Math.sqrt(2*3*room));
  a.speed=Math.max(0,Math.min(target,a.speed+(a.kind==='truck'||a.kind==='bus'?1.2:2.3)*dt));
  let move=Math.min(room,a.speed*dt);let transitions=0;
  while(move>0&&transitions++<64){
   e=a.route[a.index];const rest=Math.max(0,e.length-a.s);
   if(move<rest){a.s+=move;break;}
   const next=a.route[a.index+1];if(!next){remove(a);done.add(a.id);this.completed++;this.tripSeconds+=this.time-a.born;break;}
   const options=this.eligible(next,a.route[a.index+2],a.kind).sort((x,y)=>Math.abs(x-a.lane)-Math.abs(y-a.lane));const lane=options.find(l=>free(next,l,gap(a),a));
   const controlled=this.controls.has(e.to), reservation=this.locks.get(e.to);
   if(lane===undefined||!this.eligible(e,next,a.kind).includes(a.lane)||(controlled&&(!this.permitted(a,e,next,waiting,true)||(reservation!==undefined&&reservation.edge!==e.id)))){a.s=Math.max(a.s,e.length-.05);a.speed=0;break;}
   if(controlled)this.locks.set(e.to,{edge:e.id,until:this.time+1.5});a.stopEdge=undefined;a.stopSince=undefined;
   remove(a);move-=rest;a.index++;a.lane=lane;a.s=0;add(a);
  }
 }
 this.vehicleSeconds+=this.pending.length*dt;this.stoppedSeconds+=this.pending.length*dt;
 for(const a of this.agents){this.vehicleSeconds+=dt;this.speedSeconds+=a.speed*dt;if(a.speed<.5)this.stoppedSeconds+=dt;}
 this.agents=this.agents.filter(a=>!done.has(a.id));
 }
 frame():Frame{return {time:this.time,completed:this.completed,failed:this.failed,metrics:this.metrics(),cars:this.agents.map((a):Car=>{
 const e=a.route[a.index],p=this.network.nodes[e.from],q=this.network.nodes[e.to],t=Math.min(1,a.s/e.length);
 const meters=(e.oppositeLanes===0?e.lanes/2-.5-a.lane:this.network.side==='left'?e.lanes-.5-a.lane:-.5-a.lane)*3.2;
 const position=offsetPoint(p,q,t,meters);
 const bearing=Math.atan2((q[0]-p[0])*Math.cos((p[1]+q[1])/2*Math.PI/180),q[1]-p[1])*180/Math.PI;
 return {id:a.id,edge:e.id,position,speed:a.speed,bearing,kind:a.kind,color:a.color,lane:a.lane};
 })};}
}
