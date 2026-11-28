import {edges,type Network,type Edge,type Frame,type Coord} from './network';
type Agent={id:number;route:Edge[];index:number;s:number;speed:number};
class Heap{a:{node:string;cost:number}[]=[];push(v:{node:string;cost:number}){let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(this.a[p].cost<=v.cost)break;this.a[i]=this.a[p];i=p;}this.a[i]=v;}pop(){const top=this.a[0],last=this.a.pop();if(this.a.length&&last){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].cost<this.a[c].cost)c++;if(this.a[c].cost>=last.cost)break;this.a[i]=this.a[c];i=c;}this.a[i]=last;}return top;}}
export class GeoEngine{
 time=0;completed=0;failed=0;demand=1;agents:Agent[]=[];nextId=1;spawn=0;adj=new Map<string,Edge[]>();origins:string[]=[];all:Edge[]=[];
 constructor(public network:Network){this.all=edges(network);for(const e of this.all){const a=this.adj.get(e.from)??[];a.push(e);this.adj.set(e.from,a);}this.origins=[...this.adj.keys()];}
 route(from:string,to:string){const heap=new Heap(),cost=new Map<string,number>([[from,0]]),prev=new Map<string,Edge>();heap.push({node:from,cost:0});let visited=0;while(heap.a.length&&visited++<30000){const v=heap.pop();if(v.cost!==cost.get(v.node))continue;if(v.node===to){const out:Edge[]=[];let at=to;while(at!==from){const e=prev.get(at);if(!e)return [];out.push(e);at=e.from;}return out.reverse();}for(const e of this.adj.get(v.node)??[]){const c=v.cost+e.length/e.speed;if(c<(cost.get(e.to)??Infinity)){cost.set(e.to,c);prev.set(e.to,e);heap.push({node:e.to,cost:c});}}}return [];}
 step(dt:number){this.time+=dt;this.spawn-=dt;
 const occupied=new Map<string,Agent[]>();for(const a of this.agents){const k=a.route[a.index].id;const list=occupied.get(k)??[];list.push(a);occupied.set(k,list);}
 if(this.spawn<=0&&this.agents.length<350&&this.origins.length>1){this.spawn=2/this.demand;let added=false;for(let i=0;i<3&&!added;i++){const from=this.origins[Math.floor(Math.random()*this.origins.length)],to=this.origins[Math.floor(Math.random()*this.origins.length)];if(from===to)continue;const r=this.route(from,to);if(!r.length||r.reduce((s,e)=>s+e.length,0)<100)continue;if((occupied.get(r[0].id)??[]).some(a=>a.s<8))continue;const a={id:this.nextId++,route:r,index:0,s:0,speed:0};this.agents.push(a);const list=occupied.get(r[0].id)??[];list.push(a);occupied.set(r[0].id,list);added=true;}if(!added)this.failed++;}
 const done=new Set<number>();
 // Snapshot traversal groups so a car entering another edge cannot be stepped twice.
 const groups=[...occupied.values()].map(list=>[...list].sort((a,b)=>b.s-a.s));
 const nearEntry=(edge:Edge,agent:Agent)=>(occupied.get(edge.id)??[]).some(v=>v!==agent&&!done.has(v.id)&&v.route[v.index].id===edge.id&&v.s<7);
 for(const list of groups){for(let i=0;i<list.length;i++){
  const a=list[i],e=a.route[a.index],lead=list[i-1];
  const gap=lead&&!done.has(lead.id)&&lead.route[lead.index].id===e.id?Math.max(0,lead.s-a.s-7):Infinity;
  const next=a.route[a.index+1];const blocked=next&&nearEntry(next,a);
  const room=Math.min(gap,blocked?Math.max(0,e.length-a.s-1):Infinity);
  const target=Math.min(e.speed,Math.sqrt(2*3*room));a.speed=Math.min(target,a.speed+2*dt);a.s+=Math.min(room,a.speed*dt);
  if(a.s>=e.length){if(!next){done.add(a.id);this.completed++;}else if(nearEntry(next,a)){a.s=e.length;a.speed=0;}else{a.index++;a.s=0;const nextList=occupied.get(next.id)??[];if(!occupied.has(next.id))occupied.set(next.id,nextList);nextList.push(a);}}
 }}

 this.agents=this.agents.filter(a=>!done.has(a.id));
 }
 frame():Frame{return {time:this.time,completed:this.completed,failed:this.failed,cars:this.agents.map(a=>{const e=a.route[a.index],p=this.network.nodes[e.from],q=this.network.nodes[e.to],t=Math.min(1,a.s/e.length),lat=(p[1]+q[1])/2*Math.PI/180;const dx=(q[0]-p[0])*Math.cos(lat),dy=q[1]-p[1],len=Math.hypot(dx,dy)||1,k=(this.network.side==='left'?1:-1)*.000018;const position:Coord=[p[0]+(q[0]-p[0])*t-dy/len*k/Math.max(.1,Math.cos(lat)),p[1]+(q[1]-p[1])*t+dx/len*k];return {id:a.id,edge:e.id,position,speed:a.speed};})};}
}
