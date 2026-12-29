/* 위밴드 전시용 체험 모드: 진짜 밴드 DB·이 기기 저장소를 건드리지 않음.
   band_play/* 읽기·쓰기 = 이 탭 안 메모리(sessionStorage '__wb'), 악보(band_play_lib)는 진짜 DB에서 읽기만. */
(function(){
var SS=window.sessionStorage,KEY='__wb';
function today(n){var d=new Date();d.setDate(d.getDate()+(n||0));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function wdNext(w){var d=new Date();var k=(w-d.getDay()+7)%7||7;return today(k)}
function seed(){
 var C='DEMO',me='me000001',K='XPR1CCmbJUeORZ6xLV7Y3nAD',t=Date.now();
 var M={me000001:{name:'나(체험)',part:'g1'},m0000002:{name:'한별',part:'vocal'},m0000003:{name:'도윤',part:'g2'},m0000004:{name:'서아',part:'keys'},m0000005:{name:'지후',part:'bass'},m0000006:{name:'유나',part:'drums'},m0000007:{name:'민재',part:'g3'}};
 Object.keys(M).forEach(function(k){M[k].t=t});
 var j1=wdNext(3),past=[-7,-14,-21].map(function(n){var d=new Date(j1);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 var rs={e1:{}};past.forEach(function(d,i){var o={};Object.keys(M).forEach(function(k,j){if((i+j)%4)o[k]={s:1,name:M[k].name,part:M[k].part}});rs.e1[d]=o});
 var nx={};['m0000002','m0000004','m0000006'].forEach(function(k){nx[k]={s:1,name:M[k].name,part:M[k].part}});rs.e1[j1]=nx;
 var g=new Date();g.setDate(g.getDate()+24);var gd=g.getFullYear()+'-'+String(g.getMonth()+1).padStart(2,'0')+'-'+String(g.getDate()).padStart(2,'0');
 var db={};db[C]={band:{name:'위밴드 시연 밴드',made:t-864e5*60,k:K},m:M,ro:{m0000002:'lead',me000001:'vice'},cfg:{appr:false,pm:{note:'staff',cal:'all',mem:'staff',fee:'staff',arr:'staff'}},
  nt:{txt:'이번 주 합주곡은 버터플라이·붉은노을! 각자 내 파트 ▶로 한 번씩 연습해 오기 🎸',by:'한별',t:t-36e5*5},
  ev:{e1:{ty:'j',d:past[2],tm:'19:00',pl:'음악실',so:'버터플라이,붉은노을',rep:1,by:'한별',t:t},e2:{ty:'g',nm:'학교 축제 공연',d:gd,tm:'14:00',pl:'강당',so:'버터플라이,Smile Boy,붉은노을',by:'한별',t:t}},
  rs:rs};
 var ls={band_play_guest:1,band_play_cid:me,band_play_me:{name:'나(체험)',part:'g1'},band_play_bands:[{code:C,name:'위밴드 시연 밴드',me:'나(체험)',part:'g1',k:K}],band_play_band:{code:C,name:'위밴드 시연 밴드',me:'나(체험)',part:'g1',k:K}};
 var L={};Object.keys(ls).forEach(function(k){L[k]=JSON.stringify(ls[k])});
 L.at_part='g1';L.at_k=K;
 return {db:db,ls:L,ss:{wb_spl:'1'}};
}
var S;try{S=JSON.parse(SS.getItem(KEY))}catch(e){}
if(!S||/[?&]fresh/.test(location.search)){S=seed()}
function save(){try{SS.setItem(KEY,JSON.stringify(S))}catch(e){}}save();
function mkStore(o){return{getItem:function(k){return Object.prototype.hasOwnProperty.call(o,k)?o[k]:null},setItem:function(k,v){o[k]=String(v);save()},removeItem:function(k){delete o[k];save()},clear:function(){for(var k in o)delete o[k];save()},key:function(i){return Object.keys(o)[i]||null},get length(){return Object.keys(o).length}}}
try{Object.defineProperty(window,'localStorage',{value:mkStore(S.ls),configurable:true})}catch(e){}
// 위밴드 인트로 한 번만: sessionStorage 는 진짜를 쓰되 키만 넣어 둠
try{SS.setItem('wb_spl','1')}catch(e){}
// ── 가짜 RTDB(REST)
var HOST='firebasedatabase.app/';
function seg(p){return p.split('/').filter(Boolean)}
function get(p){var o=S.db;var a=seg(p);for(var i=0;i<a.length;i++){if(o==null||typeof o!=='object')return null;o=o[a[i]]}return o===undefined?null:o}
function sv(v){if(v&&typeof v==='object'){if(v['.sv'])return Date.now();var r=Array.isArray(v)?[]:{};for(var k in v)r[k]=sv(v[k]);return r}return v}
function set(p,v){var a=seg(p);if(!a.length){S.db=v||{};return}var o=S.db;for(var i=0;i<a.length-1;i++){if(o[a[i]]==null||typeof o[a[i]]!=='object')o[a[i]]={};o=o[a[i]]}if(v==null)delete o[a[a.length-1]];else o[a[a.length-1]]=v}
var subs=[];function notify(){subs.forEach(function(f){try{f()}catch(e){}})}
var rf=window.fetch.bind(window);
function J(x){return new Response(JSON.stringify(x===undefined?null:x),{status:200,headers:{'Content-Type':'application/json'}})}
window.fetch=function(u,o){var s=typeof u==='string'?u:(u&&u.url)||'';o=o||{};var m=(o.method||'GET').toUpperCase();
 var i=s.indexOf(HOST);if(i<0){if(/gstatic\.com\/firebasejs|googleapis\.com/.test(s))return Promise.reject(new Error('demo'));return rf(u,o)}
 var rest=s.slice(i+HOST.length),q=rest.indexOf('?'),qs=q<0?'':rest.slice(q);rest=q<0?rest:rest.slice(0,q);rest=rest.replace(/\.json$/,'');
 if(rest.indexOf('band_play_lib/')===0){if(m!=='GET')return Promise.resolve(J(null));if(/\/(tex|nm|dr)$/.test(rest))return rf(u,o).then(function(r){return r.json()}).then(function(x){if(x&&typeof x==='object')for(var k in x)if(/^quit/.test(k))delete x[k];return J(x)});return rf(u,o)}
 if(rest.indexOf('band_play/')!==0&&rest!=='band_play')return Promise.resolve(J(m==='GET'?null:{}));
 var p=rest.slice('band_play'.length);
 if(m==='GET'){var v=get(p);if(/shallow=true/.test(qs)&&v&&typeof v==='object'){var r={};for(var k in v)r[k]=true;v=r}return Promise.resolve(J(v))}
 var b=null;try{b=o.body?JSON.parse(o.body):null}catch(e){}b=sv(b);
 if(m==='PUT')set(p,b);else if(m==='PATCH'){for(var k2 in b)set(p+'/'+k2,b[k2])}else if(m==='DELETE')set(p,null);else if(m==='POST'){var id='-d'+Date.now().toString(36);set(p+'/'+id,b);b={name:id}}
 save();setTimeout(notify,0);return Promise.resolve(J(b))};
// 합주 방(EventSource) 흉내: 같은 탭 안 변화만 전달
var RES=window.EventSource;
function FES(u){var self=this;this.url=u;this.readyState=1;this.L={};var s=String(u),i=s.indexOf(HOST);
 if(i<0||s.indexOf('band_play/')<0){return new RES(u)}
 var p=s.slice(i+HOST.length).replace(/\?.*$/,'').replace(/\.json$/,'').slice('band_play'.length);var last;
 function emit(){var v=JSON.stringify(get(p));if(v===last)return;last=v;(self.L.put||[]).forEach(function(f){f({data:JSON.stringify({path:'/',data:JSON.parse(v)})})})}
 this._f=emit;subs.push(emit);setTimeout(function(){(self.L.open||[]).forEach(function(f){f({})});if(self.onopen)self.onopen({});emit()},30)}
FES.prototype.addEventListener=function(t,f){(this.L[t]=this.L[t]||[]).push(f)};
FES.prototype.removeEventListener=function(t,f){this.L[t]=(this.L[t]||[]).filter(function(x){return x!==f})};
FES.prototype.close=function(){var f=this._f;subs=subs.filter(function(x){return x!==f});this.readyState=2};
window.EventSource=FES;
// 서비스워커 막기
try{if(navigator.serviceWorker)navigator.serviceWorker.register=function(){return Promise.resolve({})}}catch(e){}
// 체험 리본
document.addEventListener('DOMContentLoaded',function(){if(/at\.html/.test(location.pathname))return;var r=document.createElement('div');r.textContent='전시용 체험 모드 · 저장 안 됨';r.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 64px);z-index:99999;background:rgba(224,123,31,.92);color:#fff;font:700 12px/1 sans-serif;padding:6px 12px;border-radius:99px;pointer-events:none';document.body.appendChild(r)});
})();
