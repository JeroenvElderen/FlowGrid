export type Vehicle = {id:number; lane:number; s:number; speed:number; color:number};
export type Snapshot = {version:1; time:number; cars:Vehicle[]; completed:number; nextId:number; demand:number; spawn:number[]};
export type Command = {type:'speed'|'demand';value:number}|{type:'reset'|'snapshot'}|{type:'load';state:Snapshot};
export const LENGTH=600;
export const STOP=276;
export const routes = [
 {x:-300,y:7,dx:1,dy:0},{x:300,y:-7,dx:-1,dy:0},
 {x:-7,y:-300,dx:0,dy:1},{x:7,y:300,dx:0,dy:-1}
] as const;
export function phase(time:number){const t=time%60;return t<27?0:t<30?-1:t<57?1:-1;}
export function initial():Snapshot{return {version:1,time:0,cars:[],completed:0,nextId:1,demand:1,spawn:[0,1,2,3]};}
export function valid(s:unknown):s is Snapshot {
 if(!s || typeof s!=='object')return false;
 const v=s as Snapshot;
 return v.version===1 && Number.isFinite(v.time) && v.time>=0 && Number.isInteger(v.completed) && v.completed>=0 && Number.isInteger(v.nextId) && v.nextId>0 && Number.isFinite(v.demand) && v.demand>=0.25 && v.demand<=3 && Array.isArray(v.spawn) && v.spawn.length===4 && v.spawn.every(x=>Number.isFinite(x)&&x>=0&&x<=30) && Array.isArray(v.cars) && v.cars.length<=400 && v.cars.every(c=>Number.isInteger(c.id)&&c.id>0&&Number.isInteger(c.lane)&&c.lane>=0&&c.lane<4&&Number.isFinite(c.s)&&c.s>=0&&c.s<=LENGTH&&Number.isFinite(c.speed)&&c.speed>=0&&c.speed<=15&&Number.isInteger(c.color)&&c.color>=0&&c.color<=0xffffff);
}
