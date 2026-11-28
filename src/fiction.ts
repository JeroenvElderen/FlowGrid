import type {Coord,Network,Road,Place} from './geo/network';
export const WIDTH=360,HEIGHT=440,M=111195;
export const toCoord=(x:number,y:number):Coord=>[x/M,-y/M];
export const toXY=(p:Coord):[number,number]=>[p[0]*M,-p[1]*M];
type Link=[string,string,string,number?];
type Scenario={id:string;name:string;description:string;points:Record<string,[number,number]>;links:Link[];demand:number};
export const scenarios:Scenario[]=[
 {id:'cross',name:'The crossroads',description:'Four busy approaches compete for one intersection.',demand:1,points:{N:[180,18],S:[180,422],W:[18,220],E:[342,220],J:[180,220]},links:[['N','J','North Avenue',4],['J','S','South Avenue',4],['W','J','West Road',2],['J','E','East Road',2]]},
 {id:'corridor',name:'The commuter corridor',description:'Two neighbouring junctions share a busy main road.',demand:1.1,points:{N1:[105,20],S1:[105,420],N2:[255,20],S2:[255,420],W:[12,220],E:[348,220],A:[105,220],B:[255,220]},links:[['N1','A','North Street'],['A','S1','South Street'],['N2','B','Park Road'],['B','S2','Station Road'],['W','A','Main Avenue',4],['A','B','Main Avenue',4],['B','E','Main Avenue',4]]},
 {id:'grid',name:'Downtown grid',description:'Four intersections. Can you coordinate the signals?',demand:1.2,points:{A:[100,140],B:[260,140],C:[100,300],D:[260,300],N1:[100,15],N2:[260,15],S1:[100,425],S2:[260,425],W1:[12,140],W2:[12,300],E1:[348,140],E2:[348,300]},links:[['N1','A','Oak Street'],['N2','B','Pine Street'],['A','C','Oak Street'],['B','D','Pine Street'],['C','S1','Oak Street'],['D','S2','Pine Street'],['W1','A','Central Avenue',4],['A','B','Central Avenue',4],['B','E1','Central Avenue',4],['W2','C','Market Street'],['C','D','Market Street'],['D','E2','Market Street']]}
];
export function createScenario(id:string):Network{
 const s=scenarios.find(x=>x.id===id)??scenarios[0];
 const nodes=Object.fromEntries(Object.entries(s.points).map(([k,[x,y]])=>[k,toCoord(x,y)]));
 const roads:Road[]=s.links.map(([from,to,name,lanes],i)=>({id:s.id+':'+i,from,to,name,kind:lanes===4?'primary':'residential',oneway:false,lanes:lanes??2,speed:lanes===4?50:30,closed:false}));
 const degree=new Map<string,number>();for(const r of roads)for(const k of [r.from,r.to])degree.set(k,(degree.get(k)??0)+1);
 const places:Place[]=[];for(const [k,p] of Object.entries(nodes))if(degree.get(k)===1){for(const kind of ['home','work','shop','school','gateway'] as const)places.push({id:k+':'+kind,point:p,kind,weight:kind==='gateway'?8:3});}
 return {version:1,center:toCoord(WIDTH/2,HEIGHT/2),nodes,roads,side:'left',places,junctions:{}};
}
