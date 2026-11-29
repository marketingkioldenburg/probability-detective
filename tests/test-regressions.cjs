const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Model=require('../js/probability.js');
const incomplete=[{label:'Only',probability:0.3,pointsA:1,pointsB:1}];
function ui(outcomes){
 const elements=new Map();
 const element=key=>{if(!elements.has(key))elements.set(key,{innerHTML:'',value:'10',hidden:false});return elements.get(key);};
 const rows=outcomes.map(o=>({querySelector:selector=>({value:String(o[({'.o-label':'label','.o-p':'probability','.o-a':'pointsA','.o-b':'pointsB'})[selector]])})}));
 const c=vm.createContext({console,document:{readyState:'loading',addEventListener(){},querySelector:element,
  querySelectorAll:selector=>selector==='#outcomeEditor .outcome-row'?rows:[]}});
 c.window=c;
 for(const file of ['rng.js','probability.js','app.js']){
  let source=fs.readFileSync(path.join(__dirname,'../js',file),'utf8');
  if(file==='app.js')source=source.replace(/\}\)\(\);\s*$/,'globalThis.testApi={state,analyzeGameUI,simulateGameUI};})();');
  vm.runInContext(source,c);
 }
 return {api:c.testApi,element};
}
const checks=[
 ['incomplete model is not explained as fair',()=>assert.doesNotMatch(Model.analyzeGame(incomplete).explanation,/game is fair/)],
 ['negative probability is not silently clamped into fairness',()=>assert.equal(Model.analyzeGame([{probability:-1,pointsA:0,pointsB:0},{probability:1,pointsA:0,pointsB:0}]).fair,false)],
 ['incomplete simulation is rejected instead of renormalized',()=>assert.throws(()=>Model.simulateGame(incomplete,10),RangeError)],
 ['empty simulation is rejected deliberately',()=>assert.throws(()=>Model.simulateGame([],10),RangeError)],
 ['nonfinite points make the rules invalid',()=>assert.equal(Model.analyzeGame([{probability:1,pointsA:Infinity,pointsB:0}]).valid,false)],
 ['outcome labels remain text in the analysis table',()=>{const f=ui([{label:'<b>Only</b>',probability:1,pointsA:1,pointsB:1}]);f.api.analyzeGameUI();assert.ok(f.element('#gameTable tbody').innerHTML.includes('&lt;b&gt;Only&lt;/b&gt;'));}],
 ['invalid UI rules do not produce a simulated result',()=>{const f=ui(incomplete);f.api.simulateGameUI();assert.equal(f.api.state.game.lastSim,null);}],
];
let failures=0;
for(const [name,check]of checks)try{check();console.log('PASS '+name);}catch(e){failures++;console.log('FAIL '+name+': '+e.message);}
process.exitCode=failures?1:0;
