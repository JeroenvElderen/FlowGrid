import {runExperiment,type ExperimentRequest} from './experiment';
onmessage=(e:MessageEvent<ExperimentRequest>)=>{
 try{const result=runExperiment(e.data,value=>postMessage({type:'progress',value}));postMessage({type:'result',result});}
 catch(err){postMessage({type:'error',message:err instanceof Error?err.message:'Comparison failed.'});}
};
