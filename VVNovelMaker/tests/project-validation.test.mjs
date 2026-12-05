import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url),ts=require("typescript");
const source=await readFile(new URL("../src/project.ts",import.meta.url),"utf8");
const conditionSource=await readFile(new URL("../src/condition-engine.ts",import.meta.url),"utf8");
const conditionCompiled=ts.transpileModule(conditionSource,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const conditionUrl="data:text/javascript;base64,"+Buffer.from(conditionCompiled).toString("base64");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replaceAll('"./condition-engine"',JSON.stringify(conditionUrl));
const moduleUrl="data:text/javascript;base64,"+Buffer.from(compiled).toString("base64");
const {validateProject,isProject}=await import(moduleUrl);
const valid={
  schemaVersion:1,name:"Legacy project",
  scenes:[{id:"scene-1",name:"Opening",subscenes:[{id:"sub-1",type:"dialogue",title:"Start",speaker:"Narrator",text:"Hello",musicMode:"keep",options:[]}]}],
  characters:[{id:"character-1",name:"Anna",disposition:50,notes:""}],
  variables:[{id:"variable-1",name:"trust",type:"number",initialValue:0}],
  assets:[],connections:[]
};
test("accepts legacy schemaVersion 1 projects without newer optional metadata",()=>{
  assert.equal(validateProject(valid).ok,true); assert.equal(isProject(valid),true);
});
test("accepts current optional presentation and character fields",()=>{
  const current=structuredClone(valid);
  current.projectId="project-1"; current.createdAt="2026-12-04T00:00:00.000Z";
  current.scenes[0].subscenes[0].characterStages=[{characterId:"character-1",layer:3,visible:false,position:"left",entrance:"reveal-left"}];
  current.scenes[0].subscenes[0].overlayAssetIds=["overlay-1"];
  current.scenes[0].subscenes[0].cgPlacement="foreground"; current.scenes[0].subscenes[0].cgFit="cover";
  current.characters[0].expressions=[{name:"angry",spriteAssetId:"sprite-1"}];
  current.variables.push({id:"flag-1",name:"met",type:"boolean",initialValue:false});
  assert.equal(validateProject(current).ok,true);
});
test("accepts direct Choice destinations and rejects references to missing Game Scenes",()=>{
  const direct=structuredClone(valid);
  direct.scenes.push({id:"scene-2",name:"Branch",subscenes:[]});
  direct.scenes[0].subscenes[0].options=[{id:"option-1",text:"Go",targetSceneId:"scene-2"}];
  assert.equal(validateProject(direct).ok,true);
  direct.scenes[0].subscenes[0].options[0].targetSceneId="deleted-scene";
  assert.match(validateProject(direct).error,/targetSceneId references a missing Game Scene/);
});
test("rejects malformed root records and unsupported schema versions with actionable paths",()=>{
  assert.match(validateProject(null).error,/object/);
  assert.match(validateProject({...valid,schemaVersion:2}).error,/schema version/);
  assert.match(validateProject({...valid,scenes:[{id:"scene-1",name:"Opening",subscenes:[{id:"bad",type:"dialogue"}]}]}).error,/subscenes\[0\]\.title/);
});
test("rejects invalid typed variable defaults and invalid state effects",()=>{
  const badVariable=structuredClone(valid); badVariable.variables[0].initialValue="zero";
  assert.match(validateProject(badVariable).error,/variables\[0\].*initialValue/);
  const badEffect=structuredClone(valid);
  badEffect.scenes[0].subscenes[0].effects=[{id:"fx",targetType:"variable",targetId:"variable-1",operation:"add",value:Infinity}];
  assert.match(validateProject(badEffect).error,/effects\[0\]\.value/);
});
test("rejects invalid media staging, route metadata, and optional field types",()=>{
  const badStage=structuredClone(valid);
  badStage.scenes[0].subscenes[0].characterStages=[{characterId:"character-1",visible:"false"}];
  assert.match(validateProject(badStage).error,/visible/);
  const badEntrance=structuredClone(valid);
  badEntrance.scenes[0].subscenes[0].characterStages=[{characterId:"character-1",entrance:"teleport"}];
  assert.match(validateProject(badEntrance).error,/entrance/);
  const badCg=structuredClone(valid); badCg.scenes[0].subscenes[0].cgPlacement="above-dialogue";
  assert.match(validateProject(badCg).error,/cgPlacement/);
  const badCgFit=structuredClone(valid); badCgFit.scenes[0].subscenes[0].cgFit="stretch";
  assert.match(validateProject(badCgFit).error,/cgFit/);
  const badRoute=structuredClone(valid);
  badRoute.connections=[{id:"edge",fromSceneId:"scene-1",toSceneId:"END",condition:"true",priority:"first"}];
  assert.match(validateProject(badRoute).error,/connections\[0\]/);
  const badAsset=structuredClone(valid);
  badAsset.assets=[{id:"asset",name:"Image",path:"image.png",extension:"png",category:"executable"}];
  assert.match(validateProject(badAsset).error,/assets\[0\]/);
});

test("accepts valid Choice availability conditions and rejects invalid expressions",()=>{
  const conditional=structuredClone(valid);
  conditional.scenes[0].subscenes[0].type="choice";
  conditional.scenes[0].subscenes[0].options=[{id:"option-1",text:"Continue",condition:"trust >= 3"}];
  assert.equal(validateProject(conditional).ok,true);
  conditional.scenes[0].subscenes[0].options[0].condition="missingVariable == true";
  assert.match(validateProject(conditional).error,/options\[0\]\.condition is invalid/);
  conditional.scenes[0].subscenes[0].options[0].condition="trust";
  assert.match(validateProject(conditional).error,/condition is invalid/);
});


test("validates optional persisted Storyboard positions",()=>{
  const positioned=structuredClone(valid);
  positioned.scenes[0].storyboardPosition={x:420,y:180};
  assert.equal(validateProject(positioned).ok,true);
  positioned.scenes[0].storyboardPosition={x:Infinity,y:180};
  assert.match(validateProject(positioned).error,/storyboardPosition must contain finite/);
  positioned.scenes[0].storyboardPosition={x:20};
  assert.match(validateProject(positioned).error,/storyboardPosition must contain finite/);
});
