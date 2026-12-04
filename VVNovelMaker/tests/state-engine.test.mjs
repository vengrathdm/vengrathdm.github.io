import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url),ts=require("typescript");
const source=await readFile(new URL("../src/state-engine.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const moduleUrl="data:text/javascript;base64,"+Buffer.from(compiled).toString("base64");
const {initializeRuntimeState,applyStateEffects,recordChoice,createConditionContext}=await import(moduleUrl);
const project={schemaVersion:1,name:"Test",scenes:[],assets:[],connections:[],variables:[
{id:"trust-id",name:"trust",type:"number",initialValue:2},{id:"met-id",name:"met",type:"boolean",initialValue:false},{id:"route-id",name:"route",type:"enum",initialValue:"village"}],
characters:[{id:"anna",name:"Anna",disposition:50,notes:""}]};
const effect=(id,targetType,targetId,operation,value)=>({id,targetType,targetId,operation,value});
test("initializes variable and disposition state from project defaults",()=>{const s=initializeRuntimeState(project);assert.equal(s.variables["trust-id"],2);assert.equal(s.variables["met-id"],false);assert.equal(s.dispositions.anna,50);});
test("applies numeric Set/Add/Subtract effects in order without mutating input",()=>{const initial=initializeRuntimeState(project);const s=applyStateEffects(initial,[effect("1","variable","trust-id","add",5),effect("2","variable","trust-id","subtract",2),effect("3","variable","trust-id","set",10)],project);assert.equal(s.variables["trust-id"],10);assert.equal(initial.variables["trust-id"],2);});
test("applies Boolean and enum/text Set effects",()=>{const s=applyStateEffects(initializeRuntimeState(project),[effect("1","variable","met-id","set",true),effect("2","variable","route-id","set","library")],project);assert.equal(s.variables["met-id"],true);assert.equal(s.variables["route-id"],"library");});
test("updates character disposition and clamps it to 0–100",()=>{const s=applyStateEffects(initializeRuntimeState(project),[effect("1","disposition","anna","add",30)],project);assert.equal(s.dispositions.anna,80);assert.equal(applyStateEffects(s,[effect("2","disposition","anna","add",50)],project).dispositions.anna,100);});
test("rejects invalid targets, operation/type combinations, and value types",()=>{const s=initializeRuntimeState(project);assert.throws(()=>applyStateEffects(s,[effect("x","variable","missing","set",1)],project),/missing variable/);assert.throws(()=>applyStateEffects(s,[effect("x","disposition","ghost","set",1)],project),/missing character/);assert.throws(()=>applyStateEffects(s,[effect("x","variable","met-id","add",true)],project),/Only Set/);assert.throws(()=>applyStateEffects(s,[effect("x","variable","met-id","set",1)],project),/requires true or false/);});
test("records choice selection and exposes changed state to routing conditions",()=>{const s=applyStateEffects(initializeRuntimeState(project),[effect("x","variable","trust-id","add",4),effect("y","disposition","anna","add",10)],project);const chosen=recordChoice(s,"choice-subscene","option-2");assert.equal(chosen.selectedChoices["choice-subscene"],"option-2");const c=createConditionContext(project,chosen);assert.equal(c.variables.trust,6);assert.equal(c.dispositions.anna,60);});
