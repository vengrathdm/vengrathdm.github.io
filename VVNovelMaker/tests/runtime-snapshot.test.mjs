import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url),ts=require("typescript");
const source=await readFile(new URL("../src/runtime-snapshot.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const moduleUrl="data:text/javascript;base64,"+Buffer.from(compiled).toString("base64");
const {createRuntimeSnapshot,restoreRuntimeSnapshot}=await import(moduleUrl);
const project={
  schemaVersion:1,projectId:"project-1",name:"Save test",assets:[],connections:[],
  characters:[{id:"anna",name:"Anna",disposition:50,notes:""}],
  variables:[{id:"trust",name:"trust",type:"number",initialValue:0},{id:"met",name:"met",type:"boolean",initialValue:false},{id:"route",name:"route",type:"enum",initialValue:"village"}],
  scenes:[{id:"scene-1",name:"Opening",subscenes:[{id:"dialogue",type:"dialogue",title:"Start",speaker:"Narrator",text:"Hello",musicMode:"keep",options:[]},{id:"choice",type:"choice",title:"Choose",speaker:"Narrator",text:"Pick",musicMode:"keep",options:[{id:"yes",text:"Yes"},{id:"no",text:"No"}]}]},{id:"empty",name:"Empty",subscenes:[]}]
};
const state={variables:{trust:8,met:true,route:"library"},dispositions:{anna:72},selectedChoices:{choice:"yes"}};
test("creates and restores a JSON-safe runtime snapshot with scene position and state",()=>{
  const snapshot=createRuntimeSnapshot(project,"scene-1",1,state,"2026-12-04T20:00:00.000Z");
  const restored=restoreRuntimeSnapshot(project,JSON.parse(JSON.stringify(snapshot)));
  assert.equal(restored.sceneId,"scene-1"); assert.equal(restored.subsceneId,"choice"); assert.equal(restored.subsceneIndex,1);
  assert.deepEqual(restored.state,state); assert.equal(restored.savedAt,snapshot.savedAt);
});
test("supports a valid empty Game Scene position",()=>{
  const empty=createRuntimeSnapshot(project,"empty",0,{variables:{trust:0,met:false,route:"village"},dispositions:{anna:50},selectedChoices:{}});
  const restored=restoreRuntimeSnapshot(project,empty);
  assert.equal(restored.sceneId,"empty"); assert.equal(restored.subsceneId,undefined); assert.equal(restored.subsceneIndex,0);
});
test("rejects saves from another project, unsupported formats, and invalid timestamps",()=>{
  const snapshot=createRuntimeSnapshot(project,"scene-1",0,{variables:{trust:0,met:false,route:"village"},dispositions:{anna:50},selectedChoices:{}});
  assert.throws(()=>restoreRuntimeSnapshot({...project,projectId:"other"},snapshot),/different project/);
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,version:2}),/Unsupported/);
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,savedAt:"not-a-date"}),/timestamp/);
});
test("rejects scene positions that no longer match the project",()=>{
  const snapshot=createRuntimeSnapshot(project,"scene-1",0,{variables:{trust:0,met:false,route:"village"},dispositions:{anna:50},selectedChoices:{}});
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,subsceneId:"deleted"}),/position no longer matches/);
  assert.throws(()=>createRuntimeSnapshot(project,"missing",0,state),/Game Scene/);
  assert.throws(()=>createRuntimeSnapshot(project,"scene-1",9,state),/position no longer matches/);
});
test("rejects incomplete or mistyped variables and dispositions",()=>{
  const snapshot=createRuntimeSnapshot(project,"scene-1",0,{variables:{trust:0,met:false,route:"village"},dispositions:{anna:50},selectedChoices:{}});
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,state:{...snapshot.state,variables:{trust:"high",met:false,route:"village"}}}),/wrong type/);
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,state:{...snapshot.state,variables:{trust:0,met:false}}}),/variables do not match/);
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,state:{...snapshot.state,dispositions:{anna:Infinity}}}),/disposition.*invalid/);
});
test("rejects selected choices that no longer refer to a valid Choice option",()=>{
  const snapshot=createRuntimeSnapshot(project,"scene-1",0,{variables:{trust:0,met:false,route:"village"},dispositions:{anna:50},selectedChoices:{}});
  assert.throws(()=>restoreRuntimeSnapshot(project,{...snapshot,state:{...snapshot.state,selectedChoices:{choice:"removed"}}}),/unknown Choice selection/);
});
