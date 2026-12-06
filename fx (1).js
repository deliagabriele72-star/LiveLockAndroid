/* LiveLoc Mock - fx.js : Liquid Glass motion layer (caricato dopo gli script di index.html) */
(function(){
'use strict';
var D=document,W=window;
function $(id){return D.getElementById(id)}
function qsa(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))}
function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function safe(fn){return function(){try{return fn.apply(this,arguments)}catch(e){try{console.error('fx:',e)}catch(_){}}}}
function on(t,ev,fn,o){if(t)t.addEventListener(ev,safe(fn),o)}
function watch(el,opts,fn){if(!el||!W.MutationObserver)return null;var m=new MutationObserver(safe(fn));m.observe(el,opts);return m}
function raf(fn){return W.requestAnimationFrame(safe(fn))}

var A=W.Android||null;
function pget(k,d){try{var v=(A&&A.getPref)?A.getPref(k):W.localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function pset(k,v){try{var s=JSON.stringify(v);if(A&&A.setPref)A.setPref(k,s);else W.localStorage.setItem(k,s)}catch(e){}}
var S={refract:pget('fx_ref',true)!==false,haptics:pget('fx_hap',true)!==false,flat:pget('fx_flat',false)===true,live:pget('real_live',false)===true,retina:pget('fx_retina',false)===true};
var reduce=!!(W.matchMedia&&W.matchMedia('(prefers-reduced-motion: reduce)').matches);
if(reduce)D.body.classList.add('fx-reduce');
if(S.flat)D.body.classList.add('fx-flat','fx-lite');
function haptic(n){if(!S.haptics)return;try{if(A&&A.haptic)A.haptic(n)}catch(e){}}
function lang(){return (D.documentElement.lang||'it').slice(0,2)}

var lens=null,svgOK=false,mapKey='',API={};

/* ================== rifrazione: mappa di displacement + dispersione cromatica ================== */
function sgn(v){return v>=0?1:-1}
function makeMap(w,h,r,bz,pw){
  var c=D.createElement('canvas');c.width=w;c.height=h;
  var x=c.getContext('2d'),im=x.createImageData(w,h),d=im.data;
  for(var py=0;py<h;py++){for(var px=0;px<w;px++){
    var cx=px+.5-w/2,cy=py+.5-h/2;
    var qx=Math.abs(cx)-(w/2-r),qy=Math.abs(cy)-(h/2-r);
    var ox=Math.max(qx,0),oy=Math.max(qy,0);
    var sd=Math.sqrt(ox*ox+oy*oy)+Math.min(Math.max(qx,qy),0)-r;
    var depth=-sd,i=(py*w+px)*4,R=128,G=128;
    if(depth>=0&&depth<bz){
      var t=1-depth/bz,m=Math.pow(t,pw),gx,gy;
      if(qx>0&&qy>0){var l=Math.sqrt(qx*qx+qy*qy)||1;gx=qx/l*sgn(cx);gy=qy/l*sgn(cy)}
      else if(qx>qy){gx=sgn(cx);gy=0}else{gx=0;gy=sgn(cy)}
      R=128+(-gx*m)*127;G=128+(-gy*m)*127;
    }
    d[i]=R;d[i+1]=G;d[i+2]=128;d[i+3]=255;
  }}
  x.putImageData(im,0,0);
  return c.toDataURL();
}
function rebuildMap(w,h){
  w=Math.max(24,Math.round(w));h=Math.max(24,Math.round(h));
  var key=w+'x'+h;if(key===mapKey)return;mapKey=key;
  var f=$('fxRLmap');if(!f)return;
  var url=makeMap(w,h,h/2,Math.max(9,Math.min(h*.22,16)),2.2);
  f.setAttribute('width',w);f.setAttribute('height',h);
  f.setAttribute('href',url);
  try{f.setAttributeNS('http://www.w3.org/1999/xlink','href',url)}catch(e){}
}
var dispKey='';
function setDisp(vn){
  var sc=6+vn*16,d=.38*vn,key=Math.round(sc*2)+'/'+Math.round(d*100);
  if(key===dispKey)return;dispKey=key;
  var r=$('fxDr'),g=$('fxDg'),b=$('fxDb');if(!r||!g||!b)return;
  r.setAttribute('scale',(sc*(1+d)).toFixed(1));
  g.setAttribute('scale',sc.toFixed(1));
  b.setAttribute('scale',(sc*(1-d)).toFixed(1));
}
function initRefractSvg(){
  var holder=D.createElement('div');
  var dm=function(id,res){return '<feDisplacementMap id="'+id+'" in="SourceGraphic" in2="m" scale="6" xChannelSelector="R" yChannelSelector="G" result="'+res+'"/>'};
  holder.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:fixed;left:0;top:0;pointer-events:none" aria-hidden="true"><defs>'+
    '<filter id="fxRL" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'+
    '<feImage id="fxRLmap" x="0" y="0" width="110" height="66" preserveAspectRatio="none" result="m"/>'+
    dm('fxDr','dr')+'<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>'+
    dm('fxDg','dg')+'<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>'+
    dm('fxDb','db')+'<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>'+
    '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>'+
    '</filter></defs></svg>';
  D.body.appendChild(holder.firstChild);
}
function applyRefract(){
  if(!lens)return;
  var base='brightness(.86) saturate(1.3)';
  var use=S.refract&&svgOK&&!D.body.classList.contains('fx-lite');
  var v=use?'url(#fxRL) '+base:base+' blur(.3px)';
  lens.style.webkitBackdropFilter=v;lens.style.backdropFilter=v;
}

/* ================== barra inferiore: capsula di selezione + lente che segue il dito ================== */
function initTabs(){
  var bar=$('tabs');if(!bar)return;
  var btns=qsa('button',bar),n=btns.length;if(!n)return;
  var selEl=D.createElement('div');selEl.id='fxSel';bar.insertBefore(selEl,bar.firstChild);
  lens=D.createElement('div');lens.id='fxLens';lens.style.visibility='hidden';D.body.appendChild(lens);
  try{
    lens.style.backdropFilter='url(#fxRL)';
    svgOK=/url/.test(W.getComputedStyle(lens).backdropFilter||'');
  }catch(e){svgOK=false}

  var st={sx:0,sv:0,stx:0,sw:80,sh:58,sy:0,tw:80,th:58,ty:0,
          lx:0,lv:0,ltx:0,gs:0,gv:0,gt:0,LW:110,LH:66,
          pressed:false,drag:false,downX:0,hov:-1,track:0,run:false,last:0};
  function geo(i){var r=btns[i].getBoundingClientRect();return {cx:r.left+r.width/2,w:r.width,h:r.height,top:r.top}}
  function active(){for(var i=0;i<n;i++){if(btns[i].classList.contains('on'))return i}return 0}
  function nearest(x){var b=0,bd=1e9;for(var i=0;i<n;i++){var d=Math.abs(geo(i).cx-x);if(d<bd){bd=d;b=i}}return b}
  function setHov(i){btns.forEach(function(b,j){b.classList.toggle('hov',j===i)})}
  function selTarget(instant){
    var g=geo(active()),br=bar.getBoundingClientRect();
    st.stx=g.cx;st.tw=g.w;st.th=g.h;st.ty=g.top;
    st.LW=Math.round(g.w*1.32);st.LH=Math.round(br.height*1.1);
    if(instant||reduce){st.sx=g.cx;st.sw=g.w;st.sh=g.h;st.sy=g.top;st.sv=0;st.lx=g.cx;st.lv=0;st.ltx=g.cx}
    kick();
  }
  function kick(){if(!st.run){st.run=true;st.last=0;raf(frame)}}
  function frame(ts){
    var dt=st.last?Math.min(.032,(ts-st.last)/1000):.016;st.last=ts;if(!(dt>0))dt=.016;
    if(st.track>0){st.track-=dt;selTarget(false)}
    var a=-480*(st.sx-st.stx)-26*st.sv;st.sv+=a*dt;st.sx+=st.sv*dt;
    var f=Math.min(1,dt*16);
    st.sw+=(st.tw-st.sw)*f;st.sh+=(st.th-st.sh)*f;st.sy+=(st.ty-st.sy)*f;
    if(!st.pressed&&st.gt===0&&st.gs<.02&&Math.abs(st.gv)<.05){st.lx=st.sx;st.lv=0;st.ltx=st.stx}
    var k=st.drag?1000:560,c=st.drag?50:30;
    a=-k*(st.lx-st.ltx)-c*st.lv;st.lv+=a*dt;st.lx+=st.lv*dt;
    var ga=-380*(st.gs-st.gt)-18*st.gv;st.gv+=ga*dt;st.gs+=st.gv*dt;
    var br=bar.getBoundingClientRect(),ox=br.left+bar.clientLeft,oy=br.top+bar.clientTop;
    selEl.style.transform='translate3d('+(st.sx-st.sw/2-ox).toFixed(2)+'px,'+(st.sy-oy).toFixed(2)+'px,0)';
    selEl.style.width=st.sw.toFixed(1)+'px';selEl.style.height=st.sh.toFixed(1)+'px';
    var g=clamp(st.gs,0,1.2),LW=st.LW,LH=st.LH;
    if(lens._w!==LW||lens._h!==LH){lens._w=LW;lens._h=LH;lens.style.width=LW+'px';lens.style.height=LH+'px';rebuildMap(LW,LH)}
    var sp=Math.min(Math.abs(st.lv)/2000,.4);
    var kx=st.sw/LW+(1-st.sw/LW)*g,ky=st.sh/LH+(1-st.sh/LH)*g,cy=st.sy+st.sh/2;
    lens.style.transform='translate3d('+(st.lx-LW/2).toFixed(2)+'px,'+(cy-LH/2).toFixed(2)+'px,0) scale('+(kx*(1+sp*.3)).toFixed(4)+','+(ky*(1-sp*.1)).toFixed(4)+')';
    var op=clamp(g*1.8,0,1);lens.style.opacity=op.toFixed(3);lens.style.visibility=op>.01?'visible':'hidden';
    lens.style.setProperty('--g',clamp(g,0,1).toFixed(3));
    setDisp(Math.min(Math.abs(st.lv)/900,1));
    var moving=Math.abs(st.sx-st.stx)>.05||Math.abs(st.sv)>.4||Math.abs(st.lx-st.ltx)>.05||Math.abs(st.lv)>.4||
      Math.abs(st.gs-st.gt)>.002||Math.abs(st.gv)>.02||Math.abs(st.tw-st.sw)>.1||Math.abs(st.th-st.sh)>.1||
      Math.abs(st.ty-st.sy)>.1||st.track>0;
    if(moving){raf(frame)}else{st.run=false}
  }

  on(bar,'pointerdown',function(e){
    if(e.pointerType==='mouse'&&e.button!==0)return;
    st.pressed=true;st.drag=false;st.downX=e.clientX;st.gt=1;
    try{bar.setPointerCapture(e.pointerId)}catch(_){}
    var h=nearest(e.clientX);st.hov=h;setHov(h);st.ltx=geo(h).cx;kick();
  });
  on(bar,'pointermove',function(e){
    if(!st.pressed)return;
    if(!st.drag&&Math.abs(e.clientX-st.downX)>8)st.drag=true;
    if(st.drag){
      st.ltx=clamp(e.clientX,geo(0).cx,geo(n-1).cx);
      var h=nearest(st.ltx);
      if(h!==st.hov){st.hov=h;setHov(h);haptic(0)}
      kick();
    }
  });
  function release(e,cancel){
    if(!st.pressed)return;
    var idx=st.drag?nearest(st.ltx):nearest(e.clientX);
    if(cancel)idx=active();
    st.pressed=false;st.drag=false;st.gt=0;setHov(-1);
    st.ltx=geo(idx).cx;
    if(idx!==active()){haptic(1);btns[idx].click()}
    kick();
  }
  on(bar,'pointerup',function(e){release(e,false)});
  on(bar,'pointercancel',function(e){release(e,true)});
  bar.addEventListener('click',function(e){if(e.isTrusted&&e.detail>0){e.stopPropagation();e.preventDefault()}},true);

  btns.forEach(function(b){
    watch(b,{attributes:true,attributeFilter:['class']},function(){
      if(b.classList.contains('on'))selTarget(false);
    });
  });
  function setMini(m){
    if(bar.classList.contains('mini')===m)return;
    bar.classList.toggle('mini',m);st.track=.9;kick();
  }
  API.setMini=setMini;
  on(D,'scroll',function(e){
    var t=e.target;if(!t||!t.classList||!t.classList.contains('page'))return;
    var y=t.scrollTop,d=y-(t._fy||0);t._fy=y;
    t._acc=((d>0)===((t._acc||0)>0))?(t._acc||0)+d:d;
    if(y<24||t._acc<-26)setMini(false);else if(t._acc>34)setMini(true);
  },true);

  function place(){selTarget(true);applyRefract();selEl.classList.add('ready');kick()}
  var rt=0;
  if(W.ResizeObserver){new ResizeObserver(safe(function(){clearTimeout(rt);rt=setTimeout(safe(place),120)})).observe(bar)}
  on(W,'load',place);
  place();
  API.lensEl=lens;
}

/* ================== pagine: transizioni direzionali + stagger ================== */
function initPages(){
  var btns=qsa('#tabs button'),order=btns.map(function(b){return b.dataset.t}),prev=order[0];
  btns.forEach(function(b){
    watch(b,{attributes:true,attributeFilter:['class']},function(){
      if(!b.classList.contains('on'))return;
      var nt=b.dataset.t;if(nt===prev)return;
      D.documentElement.style.setProperty('--dir',order.indexOf(nt)>order.indexOf(prev)?1:-1);
      prev=nt;if(API.setMini)API.setMini(false);
    });
  });
  qsa('.page').forEach(function(p){
    var was=p.classList.contains('on');
    watch(p,{attributes:true,attributeFilter:['class']},function(){
      var now=p.classList.contains('on');
      if(now&&!was){
        qsa(':scope>*',p).forEach(function(el,i){el.style.setProperty('--i',i)});
        qsa('#favList,#pop,#rList,#rQuick',p).forEach(function(c){
          qsa(':scope>*',c).forEach(function(el,i){el.style.setProperty('--j',Math.min(i,12))});
        });
        p.classList.add('fx-enter');setTimeout(function(){p.classList.remove('fx-enter')},1500);
        p.scrollTop=p.scrollTop;
      }
      if(!now&&was){p.classList.add('fx-leave');setTimeout(function(){p.classList.remove('fx-leave')},900)}
      was=now;
    });
  });
}

/* ================== schede in basso: altezza per il collasso ================== */
function initCards(){
  ['sel','sess'].forEach(function(id){
    var el=$(id);if(!el||!W.ResizeObserver)return;
    new ResizeObserver(safe(function(){el.style.setProperty('--h',el.offsetHeight+'px')})).observe(el);
  });
}

/* ================== riflesso che segue il dito ================== */
function initSpec(){
  var SEL='.card,.sq,.search,.fav,.pop,.btn,.go,.tp,.sq2,.ghost,.ic,.real,.mb',cur=null;
  function upd(e){
    if(!cur)return;var r=cur.getBoundingClientRect();
    cur.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
    cur.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
  }
  function end(){if(cur){cur.style.setProperty('--hl','0');cur=null}}
  on(D,'pointerdown',function(e){
    var t=e.target&&e.target.closest?e.target.closest(SEL):null;if(!t)return;
    cur=t;upd(e);t.style.setProperty('--hl','1');
  },true);
  on(D,'pointermove',upd,true);
  on(D,'pointerup',end,true);on(D,'pointercancel',end,true);
}

/* ================== marker: caduta del pin e onda del teletrasporto ================== */
function initMarkers(){
  var lastSel='',lastSess='';
  watch($('sel'),{attributes:true,attributeFilter:['class']},function(){
    if($('sel').classList.contains('hide'))lastSel='';
  });
  watch($('selC'),{childList:true,characterData:true,subtree:true},function(){
    var txt=$('selC').textContent;if(txt===lastSel)return;lastSel=txt;
    var s=D.querySelector('.leaflet-marker-icon svg[viewBox="0 0 36 46"]');if(!s)return;
    s.classList.remove('fx-drop');void s.getBoundingClientRect();s.classList.add('fx-drop');
    var host=s.parentNode;qsa('.fx-ring',host).forEach(function(r){if(r.parentNode)r.parentNode.removeChild(r)});
    var ring=D.createElement('i');ring.className='fx-ring';host.appendChild(ring);
    setTimeout(function(){if(ring.parentNode)ring.parentNode.removeChild(ring)},1500);
  });
  watch($('sessC'),{childList:true,characterData:true,subtree:true},function(){
    var txt=$('sessC').textContent;if(txt===lastSess)return;lastSess=txt;
    if(!$('sessS').classList.contains('hide'))return;
    var me=D.querySelector('.leaflet-marker-icon .me');if(!me)return;
    var host=me.parentNode,rects=[];
    [0,.18].forEach(function(dl){
      var w=D.createElement('i');w.className='fx-warp';w.style.animationDelay=dl+'s';host.appendChild(w);rects.push(w);
    });
    var r=me.getBoundingClientRect(),fl=D.createElement('div');fl.className='fx-flash';
    fl.style.setProperty('--fx',((r.left+r.width/2)/W.innerWidth*100)+'%');
    fl.style.setProperty('--fy',((r.top+r.height/2)/W.innerHeight*100)+'%');
    D.body.appendChild(fl);
    setTimeout(function(){rects.forEach(function(w){if(w.parentNode)w.parentNode.removeChild(w)});if(fl.parentNode)fl.parentNode.removeChild(fl)},1600);
  });
  on($('btnGo'),'click',function(){haptic(2)});
  on($('btnReal'),'click',function(){haptic(1)});
  on($('btnStar'),'click',function(){haptic(1)});
}

/* ================== selettori segmentati ================== */
function initSeg(){
  qsa('.seg').forEach(function(seg){
    var th=D.createElement('i');th.className='fx-thumb';seg.insertBefore(th,seg.firstChild);
    function place(first){
      var b=seg.querySelector('button.on');if(!b)return;
      if(first)th.style.transition='none';
      th.style.width=b.offsetWidth+'px';
      th.style.transform='translate3d('+b.offsetLeft+'px,0,0)';
      if(first){void th.offsetWidth;th.style.transition=''}
    }
    watch(seg,{attributes:true,subtree:true,attributeFilter:['class']},function(){place(false)});
    if(W.ResizeObserver)new ResizeObserver(safe(function(){place(true)})).observe(seg);
    on(W,'load',function(){place(true)});
    place(true);
  });
}

/* ================== sheet: trascina per chiudere ================== */
function initSheet(){
  var sh=$('sheet'),md=$('modal');if(!sh||!md)return;
  var g=null;
  on(sh,'pointerdown',function(e){
    if(e.target.closest&&e.target.closest('input,button,textarea'))return;
    g={y:e.clientY,t:performance.now(),dy:0};sh.style.transition='none';
    try{sh.setPointerCapture(e.pointerId)}catch(_){}
  });
  on(sh,'pointermove',function(e){
    if(!g)return;
    var dy=e.clientY-g.y;g.dy=dy>0?dy:-Math.sqrt(-dy)*2;
    sh.style.transform='translate3d(0,'+g.dy.toFixed(1)+'px,0)';
  });
  function up(cancel){
    if(!g)return;var dy=g.dy,v=dy/Math.max(1,performance.now()-g.t);g=null;
    var close=!cancel&&(dy>110||(v>.8&&dy>40));
    if(close){haptic(0);md.click()}
    sh.style.transition='';sh.style.transform='';
  }
  on(sh,'pointerup',function(){up(false)});
  on(sh,'pointercancel',function(){up(true)});
}

/* ================== impostazioni: effetti, mappe e posizione reale ================== */
function setFlat(on){
  if(on){D.body.classList.add('fx-flat','fx-lite')}else{D.body.classList.remove('fx-flat','fx-lite')}
}
function initSettings(){
  var pg=$('pg-set'),wipe=$('btnWipe');if(!pg||!wipe)return;
  var anchor=wipe.previousElementSibling,box=D.createElement('div');
  var sw=function(id,k){return '<div class="fx-row"><span id="'+id+'"></span><button class="fx-sw" data-k="'+k+'" aria-label="'+k+'"><i></i></button></div>'};
  var inp='type="text" autocomplete="off" autocapitalize="off" spellcheck="false"';
  box.innerHTML='<h2 id="fxH"></h2><div class="card fx-card">'+sw('fxL1','refract')+sw('fxL2','haptics')+sw('fxL3','flat')+'<p class="fx-note" id="fxN"></p></div>'+
    '<h2 id="fxH2"></h2><div class="card fx-card">'+sw('fxL4','live')+'<p class="fx-note" id="fxN2"></p>'+sw('fxL5','retina')+
    '<label class="fx-lbl" id="fxL6"></label><input class="fx-inp" id="fxKmt" '+inp+'>'+
    '<label class="fx-lbl" id="fxL7"></label><input class="fx-inp" id="fxKst" '+inp+'>'+
    '<button class="btn y" id="fxSave" type="button"></button><p class="fx-note" id="fxN3"></p></div>';
  while(box.firstChild)pg.insertBefore(box.firstChild,anchor);
  var IDS=['fxH','fxL1','fxL2','fxL3','fxN','fxH2','fxL4','fxN2','fxL5','fxL6','fxL7','fxSave','fxN3'];
  var T={
    it:["Effetti","Rifrazione e riflessi (vetro avanzato)","Vibrazione tattile","Modalit\u00e0 fluida (meno effetti)","Attiva la modalit\u00e0 fluida se l'app scatta. Si attiva da sola se rileva rallentamenti.",
        "Mappe e posizione reale","Omino in tempo reale (meno sicuro)","Spento: l'omino mostra l'ultima posizione reale prima della finta. Acceso: resta aggiornato, ma alcune app potrebbero vedere la tua posizione vera. Vale dalla prossima sessione.",
        "Mappa nitida (pi\u00f9 pesante)","Chiave API MapTiler (mappa chiara e scura)","Oppure chiave API Stadia Maps","Salva chiavi e ricarica",
        "Facoltativo: senza chiavi usi le mappe gratuite. Le chiavi si creano gratis su cloud.maptiler.com o client.stadiamaps.com."],
    en:["Effects","Refraction & highlights (advanced glass)","Haptic feedback","Smooth mode (fewer effects)","Turn on smooth mode if the app stutters. It switches on by itself when slowdowns are detected.",
        "Maps & real position","Live person marker (less safe)","Off: the person marker shows your last real position before spoofing. On: it stays live, but some apps may see your true location. Applies from the next session.",
        "Sharp map (heavier)","MapTiler API key (light & dark map)","Or Stadia Maps API key","Save keys & reload",
        "Optional: without keys you use the free maps. Keys are free at cloud.maptiler.com or client.stadiamaps.com."]
  };
  var PK={refract:'fx_ref',haptics:'fx_hap',flat:'fx_flat',live:'real_live',retina:'fx_retina'};
  function txt(){var t=T[lang()]||T.it;IDS.forEach(function(id,i){$(id).textContent=t[i]})}
  function sync(){qsa('.fx-sw',pg).forEach(function(b){b.classList.toggle('on',!!S[b.dataset.k])})}
  qsa('.fx-sw',pg).forEach(function(b){
    on(b,'click',function(){
      var k=b.dataset.k;S[k]=!S[k];pset(PK[k],S[k]);
      if(k==='flat')setFlat(S.flat);
      if(k==='refract'&&S.refract)D.body.classList.remove('fx-lite');
      sync();applyRefract();haptic(1);
      if(k==='retina')setTimeout(function(){W.location.reload()},450);
    });
  });
  var kmt=$('fxKmt'),kst=$('fxKst');
  kmt.value=pget('fx_key_mt','')||'';kst.value=pget('fx_key_st','')||'';
  kmt.placeholder='MapTiler key';kst.placeholder='Stadia key';
  on($('fxSave'),'click',function(){
    pset('fx_key_mt',kmt.value.trim());pset('fx_key_st',kst.value.trim());haptic(2);
    setTimeout(function(){W.location.reload()},250);
  });
  watch(D.documentElement,{attributes:true,attributeFilter:['lang']},txt);
  txt();sync();
  API.syncSw=sync;
}

/* ================== mappa: modalita' movimento, oscuramento satellite, omino reale ================== */
var toastT=0;
function say(m){var el=$('toast');if(!el)return;el.textContent=m;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){el.classList.remove('on')},2600)}
function initMap(){
  var map=W.__fxMap;if(!map||!W.L)return;
  var t=0;
  map.on('movestart zoomstart',function(){clearTimeout(t);D.body.classList.add('fx-moving')});
  map.on('moveend zoomend',function(){clearTimeout(t);t=setTimeout(function(){D.body.classList.remove('fx-moving')},160)});
  function dim(l){try{if(l&&l._url&&l._url.indexOf('World_Imagery')>-1)l.setOpacity(.8)}catch(e){}}
  map.eachLayer(dim);
  map.on('layeradd',function(e){dim(e.layer)});
  initReal(map);
}
function initReal(map){
  if(!A||!A.realPos)return;
  var L=W.L,m=null,la=0,lo=0,info=null;
  var ic=L.divIcon({className:'',iconSize:[34,34],iconAnchor:[17,17],
    html:'<div class="fx-me-real"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3.4"/><path d="M5.5 20c0-4 2.9-6.4 6.5-6.4s6.5 2.4 6.5 6.4z"/></svg></div>'});
  function msg(){
    if(!info)return;
    var it=lang()==='it',s=(it?'Posizione reale: ':'Real position: ')+info.lat.toFixed(5)+', '+info.lon.toFixed(5);
    if(info.acc>0)s+=' (\u00b1'+Math.round(info.acc)+' m)';
    if(info.stale)s+=it?' \u00b7 ultimo rilevamento '+Math.round(info.age)+' s fa':' \u00b7 last fix '+Math.round(info.age)+' s ago';
    say(s);
  }
  function upd(){
    var r;try{r=JSON.parse(A.realPos())}catch(e){return}
    if(!r||!r.ok)return;
    info=r;
    if(!m){
      m=L.marker([r.lat,r.lon],{icon:ic,zIndexOffset:700,keyboard:false}).addTo(map);
      m.on('click',function(){map.flyTo(m.getLatLng(),Math.max(map.getZoom(),16),{duration:.7});msg()});
    }else if(Math.abs(r.lat-la)>1e-6||Math.abs(r.lon-lo)>1e-6){m.setLatLng([r.lat,r.lon])}
    la=r.lat;lo=r.lon;
    var el=m.getElement&&m.getElement(),d=el&&el.firstChild;
    if(d)d.classList.toggle('fx-stale',!!r.stale);
  }
  setInterval(function(){if(!D.hidden)upd()},2000);
  upd();
}

/* ================== guardia prestazioni: scala da sola gli effetti ================== */
function initPerf(){
  var running=false,until=0,last=0,n=0,slow=0,bad=0;
  function start(ms){
    until=Math.max(until,W.performance.now()+ms);
    if(!running){running=true;last=0;n=0;slow=0;raf(tick)}
  }
  function tick(ts){
    if(last){var d=ts-last;if(d<300){n++;if(d>26)slow++}}
    last=ts;
    if(n>=60){
      if(slow/n>.3){bad++;if(bad>=2){bad=0;down()}}else bad=Math.max(0,bad-1);
      n=0;slow=0;
    }
    if(ts<until)raf(tick);else running=false;
  }
  function down(){
    if(D.body.classList.contains('fx-flat'))return;
    if(!D.body.classList.contains('fx-lite')){
      D.body.classList.add('fx-lite');S.refract=false;pset('fx_ref',false);applyRefract();
    }else{
      S.flat=true;pset('fx_flat',true);setFlat(true);
    }
    if(API.syncSw)API.syncSw();
  }
  ['pointerdown','scroll','wheel'].forEach(function(ev){
    D.addEventListener(ev,safe(function(){start(2500)}),{capture:true,passive:true});
  });
}

/* ================== avvio ================== */
[initCards,initSpec,initMarkers,initSeg,initSheet,initPages,initRefractSvg,initTabs,initMap,initSettings,initPerf].forEach(function(f){safe(f)()});
})();
