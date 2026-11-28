import {Application,Container,Graphics} from 'pixi.js';
import {routes,phase,type Snapshot} from './model';
export async function createScene(host:HTMLDivElement,read:()=>Snapshot,alive:()=>boolean){
 const app=new Application();
 await app.init({resizeTo:host,background:0xa9b99a,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});
 if(!alive()){app.destroy(true,{children:true});return;}
 host.appendChild(app.canvas);
 const world=new Container();app.stage.addChild(world);
 const base=new Graphics();
 base.rect(-325,-25,650,50).fill(0xcccfc3).rect(-25,-325,50,650).fill(0xcccfc3);
 base.rect(-325,-15,650,30).fill(0x494e50).rect(-15,-325,30,650).fill(0x494e50);
 for(let i=-300;i<300;i+=14){if(Math.abs(i)<25)continue;base.rect(i,-.5,7,1).fill(0xe8e4d4).rect(-.5,i,1,7).fill(0xe8e4d4);}
 for(const [x,y,w,h] of [[-24,0,1,15],[24,-15,1,15],[-15,-24,15,1],[0,24,15,1]])base.rect(x,y,w,h).fill(0xffffff);
 for(let i=0;i<48;i++){const x=(i*137%580)-290,y=(i*213%580)-290;if(Math.abs(x)<40||Math.abs(y)<40)continue;base.circle(x+2,y+3,7).fill(0x87977d).circle(x,y,7).fill(0x557951).circle(x-2,y-2,3).fill(0x71946a);}
 world.addChild(base);
 const vehicles=new Graphics(), lights=new Graphics();world.addChild(vehicles,lights);
 let zoom=1,angle=0,panX=0,panY=0;
 const pointers=new Map<number,{x:number;y:number}>();
 function fit(){zoom=Math.max(.2,Math.min(app.screen.width,app.screen.height)/670);panX=panY=angle=0;}
 fit();
 const canvas=app.canvas;
 const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});};
 const up=(e:PointerEvent)=>pointers.delete(e.pointerId);
 function move(e:PointerEvent){const p=pointers.get(e.pointerId);if(!p)return;
  const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
  if(other){const before=Math.hypot(p.x-other.x,p.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>2)zoom=Math.max(.15,Math.min(8,zoom*after/before));}
  else {panX+=e.clientX-p.x;panY+=e.clientY-p.y;}
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 }
 function wheel(e:WheelEvent){e.preventDefault();zoom=Math.max(.15,Math.min(8,zoom*Math.exp(-e.deltaY*.001)));}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('wheel',wheel,{passive:false});
 app.ticker.add(()=>{
  world.position.set(app.screen.width/2+panX,app.screen.height/2+panY);world.scale.set(zoom);world.rotation=angle;
  const state=read(),p=phase(state.time);vehicles.clear();lights.clear();
  for(const c of state.cars){const r=routes[c.lane],x=r.x+c.s*r.dx,y=r.y+c.s*r.dy;const w=r.dx?4.8:2.4,h=r.dx?2.4:4.8;vehicles.roundRect(x-w/2+.6,y-h/2+.7,w,h,.4).fill(0x353e3b).roundRect(x-w/2,y-h/2,w,h,.4).fill(c.color);if(c.speed<1)vehicles.circle(x-r.dx*2,y-r.dy*2,.45).fill(0xff4444);}
  for(let i=0;i<4;i++){const r=routes[i],x=r.x+270*r.dx-r.dy*8,y=r.y+270*r.dy+r.dx*8;lights.circle(x,y,3.2).fill(0x252e2d).circle(x,y,2).fill(p===Math.floor(i/2)?0x48d57c:0xf05c50);}
 });
 return {fit,rotate:()=>{angle+=Math.PI/2;},destroy:()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('wheel',wheel);app.destroy(true,{children:true});}};
}
