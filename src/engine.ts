import {initial,LENGTH,STOP,phase,type Snapshot,type Vehicle} from './model';
const colors=[0xd9e4ef,0x547fa6,0xc46e58,0xe2bd74,0x9db1a3,0x424b54];
export class Engine {
 state:Snapshot=initial();
 step(dt:number){
  const st=this.state;
  st.time+=dt;
  const signal=phase(st.time);
  const crossing=st.cars.some(c=>c.s>STOP+0.01&&c.s<324&&(signal<0||Math.floor(c.lane/2)!==signal));
  for(let lane=0;lane<4;lane++){
   const cars=st.cars.filter(c=>c.lane===lane).sort((a,b)=>b.s-a.s);
   let lead:Vehicle|undefined;
   for(const c of cars){
    let limit=LENGTH+10;
    if(lead)limit=lead.s-7;
    if(c.s<=STOP&&(signal!==Math.floor(lane/2)||crossing))limit=Math.min(limit,STOP);
    const gap=Math.max(0,limit-c.s);
    const target=Math.min(14,Math.sqrt(2*4*gap));
    c.speed=Math.max(0,Math.min(target,c.speed+2.4*dt));
    c.s+=Math.min(gap,c.speed*dt);
    lead=c;
   }
   st.spawn[lane]=Math.max(0,st.spawn[lane]-dt);
   if(st.spawn[lane]===0&&(!lead||lead.s>12)){
    st.cars.push({id:st.nextId++,lane,s:0,speed:8,color:colors[st.nextId%colors.length]});
    st.spawn[lane]=(3+Math.random()*2)/st.demand;
   }
  }
  const before=st.cars.length;
  st.cars=st.cars.filter(c=>c.s<LENGTH);
  st.completed+=before-st.cars.length;
 }
}
