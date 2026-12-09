/* LiveLoc Mock - fx-icons.js : scelta dell'icona (Home e interna) con sincronizzazione.
   Le immagini ic_<nome>.jpg stanno nella cartella principale del repository. */
(function(){
'use strict';
var D=document,W=window;
function $(id){return D.getElementById(id)}
function qsa(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))}
function safe(fn){return function(){try{return fn.apply(this,arguments)}catch(e){try{console.error('fx-icons:',e)}catch(_){}}}}
var A=W.Android||null;
function pget(k,d){try{var v=(A&&A.getPref)?A.getPref(k):W.localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function pset(k,v){try{var s=JSON.stringify(v);if(A&&A.setPref)A.setPref(k,s);else W.localStorage.setItem(k,s)}catch(e){}}
function lang(){return (D.documentElement.lang||'it').slice(0,2)}

var ICONS=[
  {k:'sun',it:'Giallo',en:'Yellow'},
  {k:'night',it:'Notte',en:'Night'},
  {k:'snow',it:'Bianco',en:'White'},
  {k:'xmas',it:'Natale',en:'Christmas'},
  {k:'glow',it:'Vetro scuro',en:'Dark glass'},
  {k:'crystal',it:'Cristallo',en:'Crystal'}
];
var T={
  it:['Icone','Icona dell\u2019app (schermata Home)','Icona dentro l\u2019app (accanto al titolo)','Sincronizza le due icone',
      'Cambiare l\u2019icona della Home pu\u00f2 chiudere l\u2019app: riaprila dall\u2019icona nuova. Il launcher pu\u00f2 impiegare qualche secondo ad aggiornarsi.'],
  en:['Icons','App icon (home screen)','In-app icon (next to the title)','Sync both icons',
      'Changing the home-screen icon may close the app: reopen it from the new icon. Your launcher can take a few seconds to refresh.']
};
function nameOf(k){for(var i=0;i<ICONS.length;i++){if(ICONS[i].k===k)return ICONS[i][lang()==='en'?'en':'it']}return k}
function valid(k){for(var i=0;i<ICONS.length;i++){if(ICONS[i].k===k)return true}return false}

var cur={app:'sun',inn:'sun',sync:pget('icon_sync',false)===true};
try{if(A&&A.getLauncherIcon){var g=A.getLauncherIcon();if(valid(g))cur.app=g}}catch(e){}
var saved=pget('icon_in',cur.app);cur.inn=valid(saved)?saved:cur.app;
if(cur.sync)cur.inn=cur.app;

/* ---------- stile ---------- */
var st=D.createElement('style');
st.textContent=
'.fx-ic{display:inline-block;flex:none;width:34px;height:34px;border-radius:10px;background-repeat:no-repeat;background-position:center;background-size:116%;background-color:#0b0b0e;box-shadow:0 2px 8px rgba(0,0,0,.35)}'+
'.fx-dd{position:relative}.fx-dd.open{z-index:40}'+
'.fx-dd-btn{width:100%;display:flex;align-items:center;gap:12px;height:54px;padding:0 12px;border-radius:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);text-align:left;font-weight:600;font-size:15px}'+
'.fx-dd .nm{flex:1}'+
'.fx-dd-btn>svg{transition:transform .5s var(--spr,cubic-bezier(.34,1.56,.64,1))}.fx-dd.open .fx-dd-btn>svg{transform:rotate(180deg)}'+
'.fx-dd-list{position:absolute;left:0;right:0;top:calc(100% + 6px);padding:6px;border-radius:18px;background:#161820;border:1px solid rgba(255,255,255,.24);box-shadow:0 18px 40px rgba(0,0,0,.55);transform-origin:50% 0;opacity:0;visibility:hidden;transform:translateY(-8px) scale(.96);transition:opacity .2s ease,transform .45s var(--spr,cubic-bezier(.34,1.56,.64,1)),visibility 0s linear .45s}'+
'.fx-dd.open .fx-dd-list{opacity:1;visibility:visible;transform:none;transition:opacity .2s ease,transform .5s var(--spr,cubic-bezier(.34,1.56,.64,1)),visibility 0s}'+
'.fx-dd-it{width:100%;display:flex;align-items:center;gap:12px;padding:8px;border-radius:12px;font-weight:600;font-size:15px;text-align:left}'+
'.fx-dd-it.on{background:rgba(255,230,0,.14)}'+
'.fx-dd-it .ck{margin-left:auto;color:#ffe600;opacity:0}.fx-dd-it.on .ck{opacity:1}'+
'.logo.fx-img{background-color:#0b0b0e;box-shadow:0 6px 20px rgba(0,0,0,.4)}.logo.fx-img svg{display:none}';
D.head.appendChild(st);

/* ---------- icona accanto al titolo ---------- */
function applyLogo(){
  var lg=D.querySelector('.logo');if(!lg)return;
  lg.classList.add('fx-img');
  lg.style.backgroundImage='url(ic_'+cur.inn+'.jpg)';
  lg.style.backgroundSize='116%';
  lg.style.backgroundRepeat='no-repeat';
  lg.style.backgroundPosition='center';
  lg.style.borderRadius='12px';
}

/* ---------- scelta ---------- */
function choose(which,k){
  var touchApp=(which==='app'||cur.sync);
  if(which==='in'||cur.sync){cur.inn=k;pset('icon_in',k);applyLogo()}
  if(touchApp)cur.app=k;
  render();
  if(touchApp){
    setTimeout(function(){try{if(A&&A.setLauncherIcon)A.setLauncherIcon(k)}catch(e){}},200);
  }
}

/* ---------- sezione nelle impostazioni ---------- */
function ddHTML(id){
  var chev='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  var ck='<svg class="ck" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
  return '<div class="fx-dd" id="'+id+'"><button type="button" class="fx-dd-btn"><span class="fx-ic"></span><span class="nm"></span>'+chev+'</button><div class="fx-dd-list">'+
    ICONS.map(function(i){return '<button type="button" class="fx-dd-it" data-k="'+i.k+'"><span class="fx-ic" style="background-image:url(ic_'+i.k+'.jpg)"></span><span class="nm"></span>'+ck+'</button>'}).join('')+
    '</div></div>';
}
function render(){
  [['icDdApp',cur.app],['icDdIn',cur.inn]].forEach(function(p){
    var dd=$(p[0]);if(!dd)return;
    dd.querySelector('.fx-dd-btn .fx-ic').style.backgroundImage='url(ic_'+p[1]+'.jpg)';
    dd.querySelector('.fx-dd-btn .nm').textContent=nameOf(p[1]);
    qsa('.fx-dd-it',dd).forEach(function(it){
      it.classList.toggle('on',it.dataset.k===p[1]);
      it.querySelector('.nm').textContent=nameOf(it.dataset.k);
    });
  });
  var sw=$('icSw');if(sw)sw.classList.toggle('on',cur.sync);
  var t=T[lang()]||T.it;
  ['icH','icL1','icL2','icL3','icN'].forEach(function(id,i){var e=$(id);if(e)e.textContent=t[i]});
}
function initSection(){
  var pg=$('pg-set');if(!pg)return;
  var anchor=$('fxH')||($('btnWipe')&&$('btnWipe').previousElementSibling)||null;
  var box=D.createElement('div');
  box.innerHTML='<h2 id="icH"></h2><div class="card fx-card"><label class="fx-lbl" id="icL1"></label>'+ddHTML('icDdApp')+
    '<label class="fx-lbl" id="icL2"></label>'+ddHTML('icDdIn')+
    '<div class="fx-row" style="margin-top:12px"><span id="icL3"></span><button class="fx-sw" id="icSw" type="button" aria-label="sync"><i></i></button></div>'+
    '<p class="fx-note" id="icN"></p></div>';
  while(box.firstChild)pg.insertBefore(box.firstChild,anchor);
  qsa('.fx-dd',pg).forEach(function(dd){
    dd.querySelector('.fx-dd-btn').addEventListener('click',safe(function(){
      var open=!dd.classList.contains('open');
      qsa('.fx-dd.open').forEach(function(x){x.classList.remove('open')});
      if(open)dd.classList.add('open');
      if(A&&A.haptic)try{A.haptic(0)}catch(e){}
    }));
    qsa('.fx-dd-it',dd).forEach(function(it){
      it.addEventListener('click',safe(function(){
        choose(dd.id==='icDdApp'?'app':'in',it.dataset.k);
        dd.classList.remove('open');
        if(A&&A.haptic)try{A.haptic(1)}catch(e){}
      }));
    });
  });
  $('icSw').addEventListener('click',safe(function(){
    cur.sync=!cur.sync;pset('icon_sync',cur.sync);
    if(cur.sync){cur.inn=cur.app;pset('icon_in',cur.inn);applyLogo()}
    render();
    if(A&&A.haptic)try{A.haptic(1)}catch(e){}
  }));
  D.addEventListener('pointerdown',safe(function(e){
    if(!(e.target.closest&&e.target.closest('.fx-dd')))qsa('.fx-dd.open').forEach(function(x){x.classList.remove('open')});
  }),true);
  if(W.MutationObserver)new MutationObserver(safe(render)).observe(D.documentElement,{attributes:true,attributeFilter:['lang']});
  render();
}

safe(applyLogo)();
safe(initSection)();
})();
