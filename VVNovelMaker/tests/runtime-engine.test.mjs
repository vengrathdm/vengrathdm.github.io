import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url),ts=require("typescript");
async function sourceModule(path, replacements={}) {
  let source=await readFile(new URL(path,import.meta.url),"utf8");
  let compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  for (const [from,to] of Object.entries(replacements)) compiled=compiled.replaceAll(from,to);
  return "data:text/javascript;base64,"+Buffer.from(compiled).toString("base64");
}
const conditionUrl=await sourceModule("../src/condition-engine.ts");
const stateUrl=await sourceModule("../src/state-engine.ts");
const runtimeUrl=await sourceModule("../src/runtime-engine.ts",{
  '"./condition-engine"':JSON.stringify(conditionUrl),
  '"./state-engine"':JSON.stringify(stateUrl)
});
const {startRuntime,selectRuntimeChoice,advanceRuntime,evaluateChoiceAvailability}=await import(runtimeUrl);
const effect=(id,targetId,operation,value)=>({id,targetType:"variable",targetId,operation,value});
const sub=(id,type="dialogue",effects=[],options=[])=>({id,type,title:id,speaker:"Narrator",text:id,musicMode:"keep",effects,options});
const scene=(id,subscenes)=>({id,name:id,subscenes});
const project={
  schemaVersion:1,name:"Runtime test",assets:[],characters:[{id:"anna",name:"Anna",disposition:50,notes:""}],
  variables:[{id:"trust",name:"trust",type:"number",initialValue:0},{id:"met",name:"met",type:"boolean",initialValue:false}],
  scenes:[scene("start",[sub("opening","dialogue",[effect("e1","trust","add",1)]),sub("choice","choice",[],[{id:"yes",text:"Yes",effects:[effect("e2","trust","add",4),effect("e3","met","set",true)]},{id:"no",text:"No"}])]),scene("goodbye",[sub("arrival","dialogue",[effect("e4","trust","add",2)])]),scene("empty",[])],
  connections:[{id:"branch",fromSceneId:"start",toSceneId:"goodbye",condition:"met == true && trust >= 5",priority:1},{id:"end",fromSceneId:"goodbye",toSceneId:"END",condition:"",priority:1,fallback:true}]
};
test("starts at the requested scene and applies first Sub-scene effects once",()=>{
  const step=startRuntime(project,"start");
  assert.equal(step.kind,"scene"); assert.equal(step.sceneId,"start"); assert.equal(step.subsceneId,"opening");
  assert.equal(step.state.variables.trust,1);
});
test("advances in Sub-scene order and applies each entry effect once",()=>{
  const first=startRuntime(project,"start");
  const second=advanceRuntime(project,"start",0,first.state);
  assert.equal(second.kind,"scene"); assert.equal(second.subsceneId,"choice"); assert.equal(second.state.variables.trust,1);
});
test("choice effects and recorded choice influence the next Game Scene route",()=>{
  const first=startRuntime(project,"start");
  const selected=selectRuntimeChoice(project,first.state,"choice","yes");
  assert.equal(selected.variables.trust,5); assert.equal(selected.variables.met,true); assert.equal(selected.selectedChoices.choice,"yes");
  const second=advanceRuntime(project,"start",1,selected);
  assert.equal(second.kind,"scene"); assert.equal(second.sceneId,"goodbye"); assert.equal(second.subsceneId,"arrival");
  assert.equal(second.state.variables.trust,7);
});
test("a selected Choice direct destination takes precedence over Storyboard connections",()=>{
  const direct=structuredClone(project);
  direct.scenes[0].subscenes[1].options[0].targetSceneId="empty";
  const first=startRuntime(direct,"start");
  const selected=selectRuntimeChoice(direct,first.state,"choice","yes");
  const result=advanceRuntime(direct,"start",1,selected);
  assert.equal(result.kind,"scene");
  assert.equal(result.sceneId,"empty");
  assert.equal(result.subsceneId,undefined);
});
test("a later selected Choice without a direct target defers back to Storyboard routing",()=>{
  const direct=structuredClone(project);
  direct.scenes[0].subscenes[1].options[0].targetSceneId="empty";
  direct.scenes[0].subscenes.push(sub("later-choice","choice",[],[{id:"defer",text:"Use graph"}]));
  direct.connections.push({id:"fallback",fromSceneId:"start",toSceneId:"goodbye",condition:"",priority:99,fallback:true});
  const first=startRuntime(direct,"start");
  const selectedFirst=selectRuntimeChoice(direct,first.state,"choice","yes");
  const selectedLatest=selectRuntimeChoice(direct,selectedFirst,"later-choice","defer");
  const result=advanceRuntime(direct,"start",2,selectedLatest);
  assert.equal(result.kind,"scene");
  assert.equal(result.sceneId,"goodbye");
});
test("a removed direct Choice destination fails explicitly instead of silently routing elsewhere",()=>{
  const direct=structuredClone(project);
  direct.scenes[0].subscenes[1].options[0].targetSceneId="missing";
  const first=startRuntime(direct,"start");
  const selected=selectRuntimeChoice(direct,first.state,"choice","yes");
  const result=advanceRuntime(direct,"start",1,selected);
  assert.equal(result.kind,"stopped");
  if(result.kind==="stopped") assert.equal(result.reason,"missing-destination");
});
test("rejects invalid or repeated choice selection without mutating runtime state",()=>{
  const first=startRuntime(project,"start");
  assert.throws(()=>selectRuntimeChoice(project,first.state,"opening","yes"),/not a Choice/);
  assert.throws(()=>selectRuntimeChoice(project,first.state,"choice","missing"),/does not exist/);
  const selected=selectRuntimeChoice(project,first.state,"choice","yes");
  assert.throws(()=>selectRuntimeChoice(project,selected,"choice","no"),/already been selected/);
  assert.equal(first.state.variables.trust,1);
});
test("returns explicit End Game, no-route, route-error, and missing-scene outcomes",()=>{
  const arrived=advanceRuntime(project,"goodbye",0,startRuntime(project,"goodbye").state);
  assert.equal(arrived.kind,"end");
  const noRoute=advanceRuntime(project,"empty",0,startRuntime(project,"empty").state);
  assert.equal(noRoute.kind,"stopped"); if(noRoute.kind==="stopped") assert.equal(noRoute.reason,"no-route");
  const broken={...project,connections:[{id:"bad",fromSceneId:"start",toSceneId:"goodbye",condition:"missing == true",priority:1}]};
  const initial=startRuntime(broken,"start");
  const selected=selectRuntimeChoice(broken,initial.state,"choice","yes");
  const invalid=advanceRuntime(broken,"start",1,selected);
  assert.equal(invalid.kind,"stopped"); if(invalid.kind==="stopped") assert.equal(invalid.reason,"route-error");
  const missing=advanceRuntime(project,"absent",0,startRuntime(project,"start").state);
  assert.equal(missing.kind,"stopped"); if(missing.kind==="stopped") assert.equal(missing.reason,"missing-scene");
});
test("routes into empty Game Scenes without inventing a Sub-scene",()=>{
  const emptyDestination={...project,connections:[{id:"empty-route",fromSceneId:"start",toSceneId:"empty",condition:"",priority:1,fallback:true}]};
  const initial=startRuntime(emptyDestination,"start");
  const selected=selectRuntimeChoice(emptyDestination,initial.state,"choice","yes");
  const step=advanceRuntime(emptyDestination,"start",1,selected);
  assert.equal(step.kind,"scene"); assert.equal(step.sceneId,"empty"); assert.equal(step.subsceneId,undefined); assert.equal(step.subsceneIndex,0);
});
test("rejects invalid Sub-scene indices",()=>{
  const state=startRuntime(project,"start").state;
  const invalid=advanceRuntime(project,"start",9,state);
  assert.equal(invalid.kind,"stopped"); if(invalid.kind==="stopped") assert.equal(invalid.reason,"missing-scene");
});

test("Choice availability conditions hide unavailable options and update with runtime state",()=>{
  const conditional=structuredClone(project);
  conditional.scenes[0].subscenes[1].options[0].condition="trust >= 5";
  conditional.scenes[0].subscenes[1].options[1].condition="met == false";
  const first=startRuntime(conditional,"start");
  const initial=evaluateChoiceAvailability(conditional,conditional.scenes[0].subscenes[1],first.state);
  assert.equal(initial.kind,"ok");
  if(initial.kind==="ok") assert.deepEqual(initial.available.map(option=>option.id),["no"]);
  assert.throws(()=>selectRuntimeChoice(conditional,first.state,"choice","yes"),/unavailable/);
  const raised={...first.state,variables:{...first.state.variables,trust:5}};
  const after=evaluateChoiceAvailability(conditional,conditional.scenes[0].subscenes[1],raised);
  assert.equal(after.kind,"ok");
  if(after.kind==="ok") assert.deepEqual(after.available.map(option=>option.id),["yes","no"]);
});
test("a Choice with no available options can advance without a selection",()=>{
  const conditional=structuredClone(project);
  conditional.scenes[0].subscenes[1].options.forEach(option=>option.condition="false");
  conditional.connections.push({id:"continue-fallback",fromSceneId:"start",toSceneId:"goodbye",condition:"",priority:99,fallback:true});
  const first=startRuntime(conditional,"start");
  const result=advanceRuntime(conditional,"start",1,first.state);
  assert.equal(result.kind,"scene");
  assert.equal(result.sceneId,"goodbye");
});
test("a Choice with available options cannot advance without selecting one",()=>{
  const first=startRuntime(project,"start");
  const result=advanceRuntime(project,"start",1,first.state);
  assert.equal(result.kind,"stopped");
  if(result.kind==="stopped") assert.equal(result.reason,"choice-required");
});
test("invalid Choice conditions fail explicitly in the evaluator and selection path",()=>{
  const conditional=structuredClone(project);
  conditional.scenes[0].subscenes[1].options[0].condition="missingVariable > 1";
  const first=startRuntime(conditional,"start");
  const result=evaluateChoiceAvailability(conditional,conditional.scenes[0].subscenes[1],first.state);
  assert.equal(result.kind,"error");
  assert.throws(()=>selectRuntimeChoice(conditional,first.state,"choice","yes"),/Unknown variable/);
});


test("branch debugger start state overrides are applied before scene entry effects",()=>{
  const scenario=structuredClone(project);
  scenario.scenes[0].subscenes[0].effects=[{id:"entry",targetType:"variable",targetId:"trust",operation:"add",value:2}];
  const initial={variables:{trust:5,met:false},dispositions:{anna:50},selectedChoices:{}};
  const step=startRuntime(scenario,"start",initial);
  assert.equal(step.kind,"scene");
  assert.equal(step.state.variables.trust,7);
});
