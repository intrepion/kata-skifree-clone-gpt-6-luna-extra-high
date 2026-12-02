import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import instrumentLib from 'istanbul-lib-instrument';
import tsCompiler from 'typescript';
const cfg=JSON.parse(fs.readFileSync(process.env.KATA_COVERAGE_CONFIG,'utf8'));
export const files= new Map(Object.entries(cfg.scope).map(([name,format])=>[pathToFileURL(path.resolve(name)).href,{name,format}]));
const fixtures=new Set((cfg.fixtureSources??[]).map(name=>pathToFileURL(path.resolve(name)).href));
export const zero={};
const transformed=new Map();
export function compile(url){
 const {name,format}=files.get(url);
 const ins=instrumentLib.createInstrumenter({esModules:format==='module',parserPlugins:['typescript'],compact:false,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false});
 const instrumented=ins.instrumentSync(fs.readFileSync(name,'utf8'),name);
 zero[name]=ins.lastFileCoverage();
 let emitted=instrumented;
 if(name.endsWith('.ts')){
  try{emitted=stripTypeScriptTypes(instrumented,{mode:'strip'});}
  catch(e){
   if(!cfg.emitFallback||e.code!=='ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX')throw e;
   const report=tsCompiler.transpileModule(instrumented,{fileName:name,reportDiagnostics:true,compilerOptions:{module:format==='module'?tsCompiler.ModuleKind.ESNext:tsCompiler.ModuleKind.CommonJS,target:tsCompiler.ScriptTarget.ES2022}});
   if(report.diagnostics?.some(d=>d.category===tsCompiler.DiagnosticCategory.Error)) throw Error('TypeScript emit diagnostics for '+name);
   emitted=report.outputText;
  }
 }
 transformed.set(url,emitted);
}
if(process.env.KATA_COVERAGE_RUN){
 registerHooks({resolve(spec,ctx,next){
  if(ctx.parentURL?.startsWith('file:')&&spec.startsWith('.')&&(spec.endsWith('.js')||!path.extname(spec))){
   const ts=(spec.endsWith('.js')?spec.slice(0,-3):spec)+'.ts';const target=new URL(ts,ctx.parentURL).href;if(files.has(target)||fixtures.has(target))return next(ts,ctx);
  }
  return next(spec,ctx);
 },load(url,ctx,next){
  if(!files.has(url))return next(url,ctx);
  if(!transformed.has(url))compile(url);
  return {format:files.get(url).format,source:transformed.get(url),shortCircuit:true};
 }});
 process.on('exit',()=>fs.writeFileSync(path.join(process.env.KATA_COVERAGE_RUN,process.pid+'.json'),JSON.stringify(globalThis.__coverage__??{})));
 if (process.argv[1] && files.get(pathToFileURL(path.resolve(process.argv[1])).href)?.name === 'server.mjs') process.once('SIGTERM',()=>process.exit(0));
}
