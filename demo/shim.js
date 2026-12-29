/* 전시용 체험 모드: 실제 서버·실제 기록에 닿지 않게 한다.
   - localStorage/sessionStorage → 메모리(새로 열면 처음 상태)
   - firebase(compat) → 메모리 데이터베이스 (window.DEMO_SEED.db 로 시작)
   - 구글 앱스스크립트·파이어베이스 주소로 가는 fetch → 가짜 성공 응답 */
(function(){
  var SEED = window.DEMO_SEED || {};
  function clone(v){ return v===undefined ? null : JSON.parse(JSON.stringify(v)); }
  function memStore(init){
    var m = {}; Object.keys(init||{}).forEach(function(k){ m[k] = typeof init[k]==='string' ? init[k] : JSON.stringify(init[k]); });
    return {
      getItem:function(k){ return Object.prototype.hasOwnProperty.call(m,k) ? m[k] : null; },
      setItem:function(k,v){ m[k] = String(v); },
      removeItem:function(k){ delete m[k]; },
      clear:function(){ Object.keys(m).forEach(function(k){ delete m[k]; }); },
      key:function(i){ return Object.keys(m)[i] || null; },
      get length(){ return Object.keys(m).length; }
    };
  }
  try{ Object.defineProperty(window,'localStorage',{value:memStore(SEED.ls),configurable:true}); }catch(e){}
  try{ Object.defineProperty(window,'sessionStorage',{value:memStore({}),configurable:true}); }catch(e){}
  try{ if(navigator.serviceWorker){ navigator.serviceWorker.register = function(){ return Promise.reject(new Error('demo')); }; } }catch(e){}

  var BLOCK = /script\.google|googleusercontent|firebaseio|firebasedatabase|docs\.google\.com\/spreadsheets/;
  var _fetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function(u,o){
    var url = typeof u==='string' ? u : (u && u.url) || '';
    if(BLOCK.test(url)) return Promise.resolve(new Response(JSON.stringify({ok:true,success:true,status:'ok',data:[],demo:true}),{status:200,headers:{'Content-Type':'application/json'}}));
    return _fetch(u,o);
  };
  var _xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(m,u){ if(BLOCK.test(String(u))) u = 'data:application/json,{"ok":true,"demo":true}'; return _xo.apply(this,[m,u].concat([].slice.call(arguments,2))); };
  try{ var _sb = navigator.sendBeacon && navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function(u,d){ return BLOCK.test(String(u)) ? true : _sb(u,d); }; }catch(e){}

  /* ── 메모리 실시간 데이터베이스 ── */
  var root = clone(SEED.db) || {};
  function parts(p){ return String(p||'').split('/').filter(function(x){ return x!==''; }); }
  function getAt(p){ var a=parts(p), v=root; for(var i=0;i<a.length;i++){ if(v==null||typeof v!=='object') return null; v=v[a[i]]; } return v===undefined?null:v; }
  function resolveSv(v){
    if(v && typeof v==='object'){
      if(v['.sv']==='timestamp') return Date.now();
      if(v['.sv'] && v['.sv'].increment!=null) return v; // 아래에서 처리
      var o = Array.isArray(v)?[]:{}; Object.keys(v).forEach(function(k){ var r=resolveSv(v[k]); if(r!==null&&r!==undefined) o[k]=r; }); return o;
    }
    return v;
  }
  function prune(o){ if(!o||typeof o!=='object') return o; Object.keys(o).forEach(function(k){ if(o[k]===null||o[k]===undefined) delete o[k]; else if(typeof o[k]==='object'){ prune(o[k]); if(Object.keys(o[k]).length===0) delete o[k]; } }); return o; }
  function setAt(p,v){
    var a=parts(p);
    if(v && typeof v==='object' && v['.sv'] && v['.sv'].increment!=null){ var cur=getAt(p); v=(typeof cur==='number'?cur:0)+v['.sv'].increment; }
    v = clone(resolveSv(v)); if(v && typeof v==='object'){ prune(v); if(Object.keys(v).length===0) v=null; }
    if(!a.length){ root = v||{}; return; }
    var o=root; for(var i=0;i<a.length-1;i++){ if(o[a[i]]==null||typeof o[a[i]]!=='object') o[a[i]]={}; o=o[a[i]]; }
    if(v===null) delete o[a[a.length-1]]; else o[a[a.length-1]]=v;
  }
  var L = []; // {path, ev, cb, last}
  function norm(p){ return parts(p).join('/'); }
  function related(a,b){ return a===b || a==='' || b==='' || a.indexOf(b+'/')===0 || b.indexOf(a+'/')===0; }
  function keysOf(v){ return v && typeof v==='object' ? Object.keys(v) : []; }
  function fire(changed){
    L.slice().forEach(function(l){
      if(!related(l.path,changed)) return;
      var v = getAt(l.path), js = JSON.stringify(v);
      if(l.ev==='value'){ if(js!==l.last){ l.last=js; l.cb(snap(l.path,v)); } return; }
      var prev = l.lastObj || {}, cur = v && typeof v==='object' ? v : {};
      if(l.ev==='child_added') keysOf(cur).forEach(function(k){ if(!(k in prev)) l.cb(snap(l.path+'/'+k,cur[k]),null); });
      if(l.ev==='child_removed') keysOf(prev).forEach(function(k){ if(!(k in cur)) l.cb(snap(l.path+'/'+k,prev[k]),null); });
      if(l.ev==='child_changed') keysOf(cur).forEach(function(k){ if((k in prev) && JSON.stringify(prev[k])!==JSON.stringify(cur[k])) l.cb(snap(l.path+'/'+k,cur[k]),null); });
      l.lastObj = clone(cur);
    });
  }
  function later(fn){ setTimeout(fn,0); }
  function snap(path,v){
    path = norm(path); var val = clone(v);
    var s = {
      key: parts(path).pop() || null,
      ref: ref(path),
      val: function(){ return clone(val); }, exportVal: function(){ return clone(val); }, toJSON: function(){ return clone(val); },
      exists: function(){ return val!==null && val!==undefined; },
      child: function(c){ return snap(path+'/'+c, getIn(val,c)); },
      hasChild: function(c){ return getIn(val,c)!==null; },
      hasChildren: function(){ return keysOf(val).length>0; },
      numChildren: function(){ return keysOf(val).length; },
      forEach: function(fn){ var ks=keysOf(val); for(var i=0;i<ks.length;i++){ if(fn(snap(path+'/'+ks[i], val[ks[i]]))===true) return true; } return false; }
    };
    return s;
  }
  function getIn(v,c){ var a=parts(c); for(var i=0;i<a.length;i++){ if(v==null||typeof v!=='object') return null; v=v[a[i]]; } return v===undefined?null:v; }
  var PUSH = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function pushId(){ var s='-D'+Date.now().toString(36); for(var i=0;i<10;i++) s+=PUSH[Math.floor(Math.random()*PUSH.length)]; return s; }
  function ref(path){
    path = norm(path);
    var r = {
      key: parts(path).pop() || null,
      path: path,
      toString: function(){ return 'demo://'+path; },
      child: function(c){ return ref(path+'/'+c); },
      get parent(){ var a=parts(path); a.pop(); return a.length||path ? ref(a.join('/')) : null; },
      get root(){ return ref(''); },
      on: function(ev,cb,errCb,ctx){
        if(typeof errCb==='object' && errCb) ctx=errCb;
        var f = ctx ? cb.bind(ctx) : cb;
        var l = {path:path, ev:ev, cb:f, orig:cb, last:undefined, lastObj:{}};
        L.push(l);
        later(function(){
          if(L.indexOf(l)<0) return;
          var v = getAt(path);
          if(ev==='value'){ l.last=JSON.stringify(v); f(snap(path,v)); }
          else if(ev==='child_added'){ keysOf(v).forEach(function(k){ f(snap(path+'/'+k,v[k]),null); }); l.lastObj=clone(v&&typeof v==='object'?v:{}); }
          else l.lastObj=clone(v&&typeof v==='object'?v:{});
        });
        return cb;
      },
      off: function(ev,cb){ L = L.filter(function(l){ return !(l.path===path && (!ev||l.ev===ev) && (!cb||l.orig===cb)); }); },
      once: function(ev,cb){
        var v = getAt(path);
        return new Promise(function(res){ later(function(){ var s=snap(path,v); if(ev==='child_added'){ keysOf(v).forEach(function(k){ cb&&cb(snap(path+'/'+k,v[k])); }); } else if(cb) cb(s); res(s); }); });
      },
      get: function(){ return Promise.resolve(snap(path,getAt(path))); },
      set: function(v,cb){ setAt(path,v); fire(path); cb&&later(function(){cb(null);}); return Promise.resolve(); },
      update: function(obj,cb){ Object.keys(obj||{}).forEach(function(k){ setAt(path+'/'+k,obj[k]); }); fire(path); cb&&later(function(){cb(null);}); return Promise.resolve(); },
      remove: function(cb){ setAt(path,null); fire(path); cb&&later(function(){cb(null);}); return Promise.resolve(); },
      push: function(v,cb){ var c = ref(path+'/'+pushId()); var p = v===undefined ? Promise.resolve() : c.set(v,cb); c.then=function(a,b){ return p.then(function(){return c;}).then(a,b); }; c.catch=function(b){ return p.catch(b); }; return c; },
      transaction: function(fn,cb){ var cur=getAt(path); var next=fn(clone(cur)); var committed = next!==undefined; if(committed){ setAt(path,next); fire(path); } var s=snap(path,getAt(path)); cb&&later(function(){cb(null,committed,s);}); return Promise.resolve({committed:committed,snapshot:s}); },
      setWithPriority: function(v,p,cb){ return r.set(v,cb); }, setPriority: function(){ return Promise.resolve(); },
      onDisconnect: function(){ return {set:function(){return Promise.resolve();},update:function(){return Promise.resolve();},remove:function(){return Promise.resolve();},cancel:function(){return Promise.resolve();}}; },
      orderByChild: function(){ return r; }, orderByKey: function(){ return r; }, orderByValue: function(){ return r; }, orderByPriority: function(){ return r; },
      limitToLast: function(){ return r; }, limitToFirst: function(){ return r; }, startAt: function(){ return r; }, endAt: function(){ return r; }, equalTo: function(){ return r; }, startAfter: function(){ return r; }, endBefore: function(){ return r; },
      isEqual: function(o){ return o && o.path===path; }
    };
    return r;
  }
  if(!getAt('.info')) root['.info'] = {connected:true, serverTimeOffset:0};
  var dbObj = { ref: function(p){ return ref(p||''); }, refFromURL: function(u){ return ref(String(u).replace(/^https?:\/\/[^/]+/,'')); }, goOnline:function(){}, goOffline:function(){}, app:null };
  var user = SEED.user || null;
  var authL = [];
  var authObj = {
    get currentUser(){ return user; },
    onAuthStateChanged: function(cb){ authL.push(cb); later(function(){ cb(user); }); return function(){ authL = authL.filter(function(x){ return x!==cb; }); }; },
    onIdTokenChanged: function(cb){ later(function(){ cb(user); }); return function(){}; },
    signInWithPopup: function(){ return Promise.resolve({user:user}); }, signInWithRedirect: function(){ return Promise.resolve(); }, getRedirectResult: function(){ return Promise.resolve({user:null}); },
    signInAnonymously: function(){ return Promise.resolve({user:user}); },
    signOut: function(){ return Promise.resolve(); }, setPersistence: function(){ return Promise.resolve(); }, useDeviceLanguage: function(){}
  };
  if(user){ user.getIdToken = function(){ return Promise.resolve('demo'); }; }
  function GoogleAuthProvider(){ this.setCustomParameters=function(){ return this; }; this.addScope=function(){ return this; }; }
  var apps = [];
  function mkApp(conf,name){ var a = {name:name||'[DEFAULT]', options:conf||{}, database:function(){ return dbObj; }, auth:function(){ return authObj; }, delete:function(){ apps=apps.filter(function(x){return x!==a;}); fb.apps=apps; return Promise.resolve(); }}; return a; }
  var database = function(){ return dbObj; }; database.ServerValue = {TIMESTAMP:{'.sv':'timestamp'}, increment:function(n){ return {'.sv':{increment:n}}; }};
  var auth = function(){ return authObj; }; auth.GoogleAuthProvider = GoogleAuthProvider; auth.Auth = {Persistence:{LOCAL:'local',SESSION:'session',NONE:'none'}};
  var fb = {
    apps: apps, SDK_VERSION: 'demo',
    initializeApp: function(conf,name){ var a = mkApp(conf,name); apps.push(a); fb.apps = apps; return a; },
    app: function(){ return apps[0] || fb.initializeApp({}); },
    database: database, auth: auth,
    analytics: function(){ return {logEvent:function(){}}; }
  };
  window.firebase = fb;
  window.__DEMO_DB = { get: getAt, dump: function(){ return clone(root); } };

  /* 체험 모드 띠 */
  function ribbon(){
    if(document.getElementById('__demoRibbon')) return;
    var d = document.createElement('div'); d.id='__demoRibbon';
    d.textContent = '전시용 체험 모드 · 가상의 데이터 · 저장되지 않아요';
    d.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:2147483647;background:rgba(22,38,74,.88);color:#fff;font:600 12px/1.2 system-ui,sans-serif;padding:5px 12px;border-radius:999px;pointer-events:none;letter-spacing:-.2px';
    document.body.appendChild(d);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ribbon); else ribbon();
})();
