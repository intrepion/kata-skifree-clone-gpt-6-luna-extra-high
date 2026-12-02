const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function boot(best='1400'){
 const els=new Map(), controls=['left','right','jump'].map(control=>Object.assign(new Element(),{dataset:{control}}));
 function Element(){this.classList={add(){},remove(){}};this.hidden=false;this.events={};this.style={};this.attrs={}}
 Element.prototype.addEventListener=function(type,fn){(this.events[type]??=[]).push(fn)};
 Element.prototype.setAttribute=function(k,v){this.attrs[k]=v};
 Element.prototype.setPointerCapture=function(id){this.captured=id};
 Element.prototype.emit=function(type,event={}){for(const fn of this.events[type]??[])fn({preventDefault(){},...event})};
 const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]??(()=>{})});
 class Canvas extends Element{getContext(){return ctx}getBoundingClientRect(){return {width:800,height:600}}}
 function el(id){if(!els.has(id))els.set(id,id==='slope'?new Canvas():new Element());return els.get(id)}
 el('touch-controls').querySelectorAll=()=>controls;
 const document=Object.assign(new Element(),{getElementById:el}), window=Object.assign(new Element(),{devicePixelRatio:3});
 let next,now=100;const saved=[], timers=new Map();let timer=0;
 let seed=7;const randomMath=Object.create(Math);randomMath.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const context=vm.createContext({setTimeout:fn=>{timers.set(++timer,fn);return timer},clearTimeout:id=>timers.delete(id),Date:class extends Date{static now(){return 1700000000000}},Math:randomMath,document,window,HTMLCanvasElement:Canvas,localStorage:{getItem:k=>k==='powderline-best'?best:null,setItem:(k,v)=>saved.push([k,v])},requestAnimationFrame(fn){next=fn}});
 vm.runInContext(fs.readFileSync('game.js','utf8'),context);
 return {el,document,window,controls,saved,frame(n){for(let i=0;i<n;i++){now+=16;const f=next;next=null;f(now);assert.equal(typeof next,'function')}}};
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
 const {el,document,frame,saved}=boot(null);
 const key=(key,event='keydown')=>document.emit(event,{key});
 key('Enter');frame(45);const cruise=Number(el('speed').textContent);
 key('w');frame(55);const boosted=Number(el('speed').textContent);assert.ok(boosted>cruise);key('w','keyup');
 key('s');frame(55);assert.ok(Number(el('speed').textContent)<cruise);key('s','keyup');
 key(' ');frame(1);key(' ','keyup');
 let chased=false;
 for(let i=0;i<160&&el('finish-screen').hidden;i++){frame(60);chased ||= el('toast').textContent==='THE YETI IS ON YOUR TRACKS';}
 assert.equal(chased,true);assert.equal(el('finish-screen').hidden,false);
 assert.equal(el('finish-title').textContent,'Yeti got you.');
 assert.equal(saved.length,1);assert.equal(saved[0][0],'powderline-best');
 assert.ok(Number(saved[0][1])>1000);
 key('Enter');frame(1);assert.equal(el('finish-screen').hidden,true);
 assert.ok(Number(el('distance').textContent)<10);
});
