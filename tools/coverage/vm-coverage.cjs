const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {stripTypeScriptTypes} = require('node:module');
const {createInstrumenter} = require('istanbul-lib-instrument');
const read = fs.readFileSync, create = vm.createContext;
const scope = path.resolve('game.js');
const ts = read(path.resolve('game.ts'), 'utf8');
const instrumenter = createInstrumenter({esModules:false,parserPlugins:['typescript'],compact:false,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false});
const emitted = stripTypeScriptTypes(instrumenter.instrumentSync(ts,'game.ts'), {mode:'strip'});
globalThis.__coverage__ = {};
fs.readFileSync = function(file, options) {
  if (typeof file === 'string' && path.resolve(file) === scope && options === 'utf8') return emitted;
  return Reflect.apply(read, this, arguments);
};
vm.createContext = function(context, options) {
  context.__coverage__ = globalThis.__coverage__;
  return Reflect.apply(create, this, arguments);
};
process.on('exit',()=>fs.writeFileSync(path.join(process.env.KATA_COVERAGE_RUN,process.pid+'.json'),JSON.stringify(globalThis.__coverage__)));
