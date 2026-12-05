import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url), ts=require("typescript");
const source=await readFile(new URL("../src/condition-engine.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const moduleUrl="data:text/javascript;base64,"+Buffer.from(compiled).toString("base64");
const {evaluateCondition,resolveSceneRoute,validateRouting}=await import(moduleUrl);
const context={variables:{trust:7,met:true,route:"library"},dispositions:{anna:65}};
const edge=(id,fromSceneId,toSceneId,condition,priority,fallback=false,enabled=true)=>({id,fromSceneId,toSceneId,condition,priority,fallback,enabled});
test("evaluates numeric, Boolean, string, disposition, and compound conditions",()=>{
 assert.deepEqual(evaluateCondition("trust >= 5 && met == true",context),{ok:true,value:true});
 assert.deepEqual(evaluateCondition('route == "library" || trust < 2',context),{ok:true,value:true});
 assert.deepEqual(evaluateCondition('disposition("anna") >= 60 && !false',context),{ok:true,value:true});
 assert.deepEqual(evaluateCondition('(trust == 7) && (route != "forest")',context),{ok:true,value:true});
});
test("blank conditions are unconditional and non-Boolean expressions are rejected",()=>{
 assert.deepEqual(evaluateCondition("  ",context),{ok:true,value:true});
 assert.equal(evaluateCondition("trust + 1",context).ok,false);
 assert.match(evaluateCondition("trust",context).error,/must evaluate to true or false/);
});
test("reports unknown identifiers, type mismatches, and malformed syntax",()=>{
 assert.match(evaluateCondition("missing == 1",context).error,/Unknown variable/);
 assert.match(evaluateCondition('trust == "7"',context).error,/same type/);
 assert.match(evaluateCondition("met > 1",context).error,/numeric values/);
 assert.match(evaluateCondition("trust >=",context).error,/Expected a value/);
 assert.match(evaluateCondition('disposition("ghost") > 1',context).error,/Unknown character disposition/);
});
test("chooses lowest priority and preserves insertion order for ties",()=>{
 const routes=[edge("later","a","c","",4),edge("first","a","b","trust >= 7",1),edge("tie","a","d","met",1)];
 const result=resolveSceneRoute("a",routes,context);
 assert.equal(result.kind,"route"); assert.equal(result.destinationSceneId,"b"); assert.equal(result.connection.id,"first");
});
test("skips disabled routes and uses fallback only after no regular match",()=>{
 const routes=[edge("disabled","a","x","",0,false,false),edge("conditional","a","b","trust > 100",1),edge("fallback","a","c","",99,true)];
 const result=resolveSceneRoute("a",routes,context);
 assert.equal(result.kind,"route"); assert.equal(result.destinationSceneId,"c");
 assert.equal(resolveSceneRoute("a",[routes[0]],context).kind,"none");
});
test("routes to End Game and surfaces invalid route conditions",()=>{
 assert.equal(resolveSceneRoute("a",[edge("end","a","END","met",1)],context).kind,"end");
 const invalid=resolveSceneRoute("a",[edge("bad","a","b","unknown > 1",1),edge("fallback","a","c","",2,true)],context);
 assert.equal(invalid.kind,"error"); assert.match(invalid.error,/Unknown variable/);
});
test("fallback conditions must be empty and validation reports structural issues",()=>{
 const routes=[edge("f1","a","b","met",5,true),edge("f2","a","c","",6,true),edge("broken","missing","nowhere","bad(",1)];
 const result=resolveSceneRoute("a",routes,context); assert.equal(result.kind,"error");
 const diagnostics=validateRouting(["a","b"],routes,context,"a");
 assert.ok(diagnostics.some(x=>x.severity==="warning"&&/fallback routes/.test(x.message)));
 assert.ok(diagnostics.some(x=>x.severity==="error"&&/source does not exist/.test(x.message)));
 assert.ok(diagnostics.some(x=>x.severity==="error"&&/destination does not exist/.test(x.message)));
 assert.ok(diagnostics.some(x=>x.severity==="error"&&/Fallback routes must/.test(x.message)));
});


test("reachability includes direct Choice destinations and their downstream routes",()=>{
 const routes=[edge("continue","c","b","",1)];
 const directChoices=[{fromSceneId:"a",toSceneId:"c",optionId:"go-c"}];
 const diagnostics=validateRouting(["a","b","c","d"],routes,context,"a",directChoices);
 assert.ok(!diagnostics.some(x=>x.sceneId==="b"&&/unreachable/.test(x.message)));
 assert.ok(!diagnostics.some(x=>x.sceneId==="c"&&/unreachable/.test(x.message)));
 assert.ok(diagnostics.some(x=>x.severity==="warning"&&x.sceneId==="d"&&/unreachable/.test(x.message)));
});

test("routing diagnostics report missing direct Choice sources and destinations",()=>{
 const diagnostics=validateRouting(["a"],[],context,"a",[
  {fromSceneId:"missing",toSceneId:"a"},
  {fromSceneId:"a",toSceneId:"missing-target"}
 ]);
 assert.ok(diagnostics.some(x=>x.severity==="error"&&x.sceneId==="missing"&&/source scene does not exist/.test(x.message)));
 assert.ok(diagnostics.some(x=>x.severity==="error"&&x.sceneId==="a"&&/destination/.test(x.message)));
});
