import type { SceneConnection } from "./types";
export type ConditionValue = number | boolean | string;
export interface ConditionContext { variables: Record<string, ConditionValue>; dispositions: Record<string, number>; }
export type ConditionResult = { ok: true; value: boolean } | { ok: false; error: string };
export type RouteResolution =
  | { kind: "route"; connection: SceneConnection; destinationSceneId: string }
  | { kind: "end"; connection: SceneConnection }
  | { kind: "none" }
  | { kind: "error"; connection: SceneConnection; error: string };
type Token = { type: "number" | "string" | "identifier" | "operator" | "eof"; value: string; offset: number };

function tokenize(source: string): Token[] {
  const tokens: Token[] = []; let i = 0;
  while (i < source.length) {
    if (/\s/.test(source[i])) { i++; continue; }
    const offset = i, rest = source.slice(i);
    const number = /^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
    if (number) { tokens.push({ type: "number", value: number[0], offset }); i += number[0].length; continue; }
    const identifier = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest);
    if (identifier) { tokens.push({ type: "identifier", value: identifier[0], offset }); i += identifier[0].length; continue; }
    if (source[i] === '"') {
      i++; let escaped = false, closed = false;
      while (i < source.length) { const char = source[i++]; if (!escaped && char === '"') { closed = true; break; } if (!escaped && char === "\\") escaped = true; else escaped = false; }
      const raw = source.slice(offset, i);
      try { if (!closed) throw new Error(); const value = JSON.parse(raw); if (typeof value !== "string") throw new Error(); tokens.push({ type: "string", value, offset }); }
      catch { throw new Error(`Invalid quoted string at character ${offset + 1}`); }
      continue;
    }
    const operator = ["&&","||","==","!=",">=","<=" ,">","<","!","(",")",","].find(value => rest.startsWith(value));
    if (operator) { tokens.push({ type: "operator", value: operator, offset }); i += operator.length; continue; }
    throw new Error(`Unexpected character "${source[i]}" at character ${i + 1}`);
  }
  tokens.push({ type: "eof", value: "", offset: source.length }); return tokens;
}
class Parser {
  private index = 0;
  constructor(private readonly tokens: Token[], private readonly context: ConditionContext) {}
  private current() { return this.tokens[this.index]; }
  private take(value?: string) { const token = this.current(); if (value !== undefined && token.value !== value) throw new Error(`Expected "${value}" at character ${token.offset + 1}`); this.index++; return token; }
  private match(value: string) { if (this.current().value !== value) return false; this.index++; return true; }
  parse(): ConditionValue { const value = this.parseOr(); if (this.current().type !== "eof") throw new Error(`Unexpected token "${this.current().value}" at character ${this.current().offset + 1}`); return value; }
  private parseOr(): ConditionValue { let value = this.parseAnd(); while (this.match("||")) { const left = this.boolean(value, "left side of ||"); const right = this.boolean(this.parseAnd(), "right side of ||"); value = left || right; } return value; }
  private parseAnd(): ConditionValue { let value = this.parseUnary(); while (this.match("&&")) { const left = this.boolean(value, "left side of &&"); const right = this.boolean(this.parseUnary(), "right side of &&"); value = left && right; } return value; }
  private parseUnary(): ConditionValue { if (this.match("!")) return !this.boolean(this.parseUnary(), "operand of !"); return this.parseComparison(); }
  private parseComparison(): ConditionValue {
    const left = this.parsePrimary(), operator = this.current().value;
    if (!["==","!=",">",">=","<","<="].includes(operator)) return left;
    this.take(); const right = this.parsePrimary();
    if (operator === "==" || operator === "!=") { if (typeof left !== typeof right) throw new Error("Equality comparisons require values of the same type"); return operator === "==" ? left === right : left !== right; }
    if (typeof left !== "number" || typeof right !== "number") throw new Error(`Operator ${operator} requires two numeric values`);
    if (operator === ">") return left > right; if (operator === ">=") return left >= right; if (operator === "<") return left < right; return left <= right;
  }
  private parsePrimary(): ConditionValue {
    const token = this.current();
    if (this.match("(")) { const value = this.parseOr(); this.take(")"); return value; }
    if (token.type === "number") { this.take(); const value = Number(token.value); if (!Number.isFinite(value)) throw new Error("Numeric literals must be finite"); return value; }
    if (token.type === "string") { this.take(); return token.value; }
    if (token.type === "identifier") {
      this.take(); if (token.value === "true") return true; if (token.value === "false") return false;
      if (token.value === "disposition") { this.take("("); const id = this.current(); if (id.type !== "string") throw new Error('disposition() expects a quoted character ID'); this.take(); this.take(")"); const value = this.context.dispositions[id.value]; if (value === undefined) throw new Error(`Unknown character disposition ID "${id.value}"`); return value; }
      if (!(token.value in this.context.variables)) throw new Error(`Unknown variable "${token.value}"`);
      return this.context.variables[token.value];
    }
    throw new Error(`Expected a value at character ${token.offset + 1}`);
  }
  private boolean(value: ConditionValue, where: string): boolean { if (typeof value !== "boolean") throw new Error(`Expected a Boolean value for ${where}`); return value; }
}
export function evaluateCondition(expression: string, context: ConditionContext): ConditionResult {
  if (!expression.trim()) return { ok: true, value: true };
  try { const value = new Parser(tokenize(expression), context).parse(); return typeof value === "boolean" ? { ok: true, value } : { ok: false, error: "A condition must evaluate to true or false" }; }
  catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Invalid condition expression" }; }
}
export function resolveSceneRoute(sceneId: string, connections: SceneConnection[], context: ConditionContext): RouteResolution {
  const outgoing = connections.map((connection,index)=>({connection,index}))
    .filter(item=>item.connection.fromSceneId===sceneId && item.connection.enabled!==false)
    .sort((a,b)=>a.connection.priority-b.connection.priority || a.index-b.index);
  for (const item of outgoing.filter(item=>!item.connection.fallback)) {
    const result = evaluateCondition(item.connection.condition, context);
    if (!result.ok) return { kind:"error", connection:item.connection, error:result.error };
    if (result.value) return item.connection.toSceneId==="END" ? {kind:"end",connection:item.connection} : {kind:"route",connection:item.connection,destinationSceneId:item.connection.toSceneId};
  }
  const fallback = outgoing.find(item=>item.connection.fallback);
  if (!fallback) return {kind:"none"};
  if (fallback.connection.condition.trim()) return {kind:"error",connection:fallback.connection,error:"Fallback routes must have an empty condition; they are selected only when no regular route matches"};
  return fallback.connection.toSceneId==="END" ? {kind:"end",connection:fallback.connection} : {kind:"route",connection:fallback.connection,destinationSceneId:fallback.connection.toSceneId};
}
export interface RoutingDiagnostic { severity:"error"|"warning"; sceneId?:string; connectionId?:string; message:string; }
export interface DirectChoiceRoute { fromSceneId:string; toSceneId:string; optionId?:string; }
export function validateRouting(sceneIds:string[],connections:SceneConnection[],context:ConditionContext,startSceneId?:string,directChoiceRoutes:DirectChoiceRoute[]=[]):RoutingDiagnostic[] {
  const diagnostics:RoutingDiagnostic[]=[]; const known=new Set(sceneIds), ids=new Set<string>();
  for (const c of connections) {
    if (ids.has(c.id)) diagnostics.push({severity:"error",connectionId:c.id,message:"Duplicate connection ID"}); ids.add(c.id);
    if (!known.has(c.fromSceneId)) diagnostics.push({severity:"error",connectionId:c.id,message:"Connection source does not exist"});
    if (c.toSceneId!=="END"&&!known.has(c.toSceneId)) diagnostics.push({severity:"error",connectionId:c.id,message:"Connection destination does not exist"});
    if (c.enabled===false||c.fallback) continue;
    const result=evaluateCondition(c.condition,context); if (!result.ok) diagnostics.push({severity:"error",connectionId:c.id,message:result.error});
  }
  for (const sceneId of sceneIds) {
    const outgoing=connections.filter(c=>c.fromSceneId===sceneId&&c.enabled!==false), fallbacks=outgoing.filter(c=>c.fallback);
    if (fallbacks.length>1) diagnostics.push({severity:"warning",sceneId,message:`Scene has ${fallbacks.length} fallback routes; the lowest priority value wins`});
    if (fallbacks.some(c=>c.condition.trim())) diagnostics.push({severity:"error",sceneId,message:"Fallback routes must have an empty condition"});
    if (!outgoing.length) diagnostics.push({severity:"warning",sceneId,message:"Scene has no enabled outgoing route"});
  }
  for (const route of directChoiceRoutes) {
    if (!known.has(route.fromSceneId)) diagnostics.push({severity:"error",sceneId:route.fromSceneId,message:"Direct Choice source scene does not exist"});
    if (!known.has(route.toSceneId)) diagnostics.push({severity:"error",sceneId:route.fromSceneId,message:`Direct Choice destination "${route.toSceneId}" does not exist`});
  }
  if (startSceneId&&known.has(startSceneId)) {
    const reachable=new Set<string>([startSceneId]), queue=[startSceneId];
    const adjacency = [
      ...connections.filter(c=>c.enabled!==false&&c.toSceneId!=="END").map(c=>({fromSceneId:c.fromSceneId,toSceneId:c.toSceneId as string})),
      ...directChoiceRoutes.map(route=>({fromSceneId:route.fromSceneId,toSceneId:route.toSceneId}))
    ];
    while(queue.length) {
      const current=queue.shift()!;
      for(const route of adjacency) {
        if(route.fromSceneId!==current||!known.has(route.toSceneId)||reachable.has(route.toSceneId)) continue;
        reachable.add(route.toSceneId); queue.push(route.toSceneId);
      }
    }
    for(const id of sceneIds) if(!reachable.has(id)) diagnostics.push({severity:"warning",sceneId:id,message:"Scene is unreachable from the selected start scene"});
  }
  return diagnostics;
}
