import fs from 'node:fs';
import path from 'node:path';
import lib from 'istanbul-lib-coverage';
import {files,compile,zero} from './loader.mjs';
const [raw,out]=process.argv.slice(2);
for(const url of files.keys())compile(url);
const m=lib.createCoverageMap(zero);
const loaded=new Set();
for(const f of fs.readdirSync(raw)){
 const actual=JSON.parse(fs.readFileSync(path.join(raw,f)));
 for(const name of Object.keys(actual)){
  if(!Object.hasOwn(zero,name))throw Error('Unscoped source: '+name);
  loaded.add(name);
 }
 m.merge(actual);
}
if(!loaded.size)throw Error('No application file hit; check the test runner');
function print(name,{lines,branches}){
 console.log(name,loaded.has(name)||name==='TOTAL'?'measured':'zero-unloaded',lines.covered+'/'+lines.total,branches.covered+'/'+branches.total);
}
for(const n of m.files())print(n,m.fileCoverageFor(n).toSummary().toJSON());
print('TOTAL',m.getCoverageSummary().toJSON());
fs.writeFileSync(out,JSON.stringify(m.toJSON()));
