const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function boot(best='1400', options={}){
 const els=new Map(), controls=['left','right','jump','unknown'].map(control=>Object.assign(new Element(),{dataset:{control}}));
 function Element(){this.classList={add(){},remove(){}};this.hidden=false;this.events={};this.style={};this.attrs={}}
 Element.prototype.addEventListener=function(type,fn){(this.events[type]??=[]).push(fn)};
 Element.prototype.setAttribute=function(k,v){this.attrs[k]=v};
 Element.prototype.setPointerCapture=function(id){this.captured=id};
 Element.prototype.emit=function(type,event={}){for(const fn of this.events[type]??[])fn({preventDefault(){},...event})};
 const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]??(()=>{})});
 class Canvas extends Element{getContext(){return options.noContext ? null : ctx}getBoundingClientRect(){return {width:800,height:600}}}
 function el(id){if(!els.has(id))els.set(id,id==='slope'?new Canvas():new Element());return els.get(id)}
 el('touch-controls').querySelectorAll=()=>controls;
 const document=Object.assign(new Element(),{getElementById:id=>id===options.missing?null:id==='slope'&&options.wrongCanvas?new Element():el(id)}), window=Object.assign(new Element(),{devicePixelRatio:options.dpr ?? 3});
 let next,now=100;const saved=[], timers=new Map();let timer=0;
 let seed=7;const randomMath=Object.create(Math);randomMath.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const context=vm.createContext({setTimeout:fn=>{timers.set(++timer,fn);return timer},clearTimeout:id=>timers.delete(id),Date:class extends Date{static now(){return 1700000000000}},Math:randomMath,document,window,HTMLCanvasElement:Canvas,localStorage:{getItem:k=>{if(options.badRead)throw Error('Denied');return k==='powderline-best'?best:null},setItem:(k,v)=>saved.push([k,v])},requestAnimationFrame(fn){next=fn}});
 vm.runInContext(fs.readFileSync('game.js','utf8'),context);
 return {el,document,window,controls,saved,flushTimers(){for(const [id,fn] of timers){timers.delete(id);fn();}},frame(n,step=16){for(let i=0;i<n;i++){now+=step;const f=next;next=null;f(now);assert.equal(typeof next,'function')}}};
}
test('start, focus pause, resume and touch release drive the visible ski run',()=>{
 const {el,document,window,controls,frame}=boot();
 assert.equal(el('hud').hidden,true);assert.equal(el('best').textContent,'1400 m');
 assert.equal(el('slope').width,1600);
 document.emit('keydown',{key:'Enter'});
 assert.equal(el('start-screen').hidden,true);assert.equal(el('hud').hidden,false);
 controls[0].emit('pointerdown',{pointerId:4});assert.equal(controls[0].captured,4);
 frame(30);const before=Number(el('distance').textContent);assert.ok(before>0);
 window.emit('blur');assert.equal(el('pause-screen').hidden,false);
 assert.equal(el('pause-button').attrs['aria-label'],'Resume game');
 frame(12);assert.equal(Number(el('distance').textContent),before);
 controls[0].emit('pointercancel');
 el('resume-button').emit('click');assert.equal(el('pause-screen').hidden,true);
 frame(15);assert.ok(Number(el('distance').textContent)>before);
});
test('keyboard acceleration/braking change speed, then the downhill run ends and saves a record',()=>{
 const {el,document,frame,saved,flushTimers}=boot(null);
 const key=(key,event='keydown')=>document.emit(event,{key});
 key('Enter');frame(45);const cruise=Number(el('speed').textContent);
 key('w');frame(55);const boosted=Number(el('speed').textContent);assert.ok(boosted>cruise);key('w','keyup');
 key('s');frame(55);assert.ok(Number(el('speed').textContent)<cruise);key('s','keyup');
 key(' ');frame(1);key(' ','keyup');
 let chased=false;
 for(let i=0;i<160&&el('finish-screen').hidden;i++){
   frame(60);
   if(i===24){
     assert.equal(el('tip').textContent,undefined,'periodic tip has not yet refreshed');
     key('p');key('p');
     assert.ok(el('tip').textContent,'resuming after a long run refreshes the tip');
   }
   chased ||= el('toast').textContent==='THE YETI IS ON YOUR TRACKS';
   flushTimers();
 }
 assert.equal(chased,true);assert.equal(el('finish-screen').hidden,false);
 assert.equal(el('finish-title').textContent,'Yeti got you.');
 assert.equal(saved.length,1);assert.equal(saved[0][0],'powderline-best');
 assert.ok(Number(saved[0][1])>1000);
 key('p'); assert.equal(el('finish-screen').hidden,false);
 key('Enter');frame(1);assert.equal(el('finish-screen').hidden,true);
 assert.ok(Number(el('distance').textContent)<10);
});

test('title frames, unavailable records, touch jump cancellation and pause shortcuts remain safe',()=>{
 const {el,document,window,controls,frame,flushTimers}=boot(null,{badRead:true,dpr:0});
 assert.equal(el('best').textContent,'0 m');
 assert.equal(el('slope').width,800);
 const key=key=>document.emit('keydown',{key});
 frame(2);
 key('Escape');window.emit('blur');
 assert.equal(el('start-screen').hidden,false);
 el('start-button').emit('click');
 frame(3);
 const before=el('distance').textContent;
 key('p');key('ArrowRight');frame(10);
 assert.equal(el('distance').textContent,before);
 assert.equal(el('pause-screen').hidden,false);
 key('Escape');
 assert.equal(el('pause-screen').hidden,true);
 controls[3].emit('pointerdown',{pointerId:41});
 assert.equal(controls[3].captured,undefined,'unrecognized control is not registered');
 controls[2].emit('pointerdown',{pointerId:42});
 assert.equal(controls[2].captured,42);
 frame(6);
 controls[2].emit('lostpointercapture');
 controls[1].emit('pointerdown',{pointerId:43});
 frame(9);
 controls[1].emit('pointerup');
 el('resume-button').emit('click');
 frame(3);
 assert.ok(+el('distance').textContent>+before);
 flushTimers();
});

test('invalid startup markup and unavailable canvas fail explicitly',()=>{
 assert.throws(()=>boot(null,{missing:'slope'}),/Missing element #slope/);
 assert.throws(()=>boot(null,{wrongCanvas:true}),/Expected canvas #slope/);
 assert.throws(()=>boot(null,{noContext:true}),/Canvas 2D unavailable/);
});
