/* LiveLoc Mock - fx-pre.js : parte subito dopo Leaflet e prima dell'app.
   - rende la mappa piu' leggera (tile 1x, niente dissolvenza, meno richieste durante lo zoom)
   - espone la mappa a fx.js (window.__fxMap)
   - usa le chiavi API MapTiler / Stadia per mappa chiara e scura, se salvate nelle impostazioni */
(function(){
'use strict';
try{
  var L=window.L;if(!L)return;
  var A=window.Android||null;
  function pget(k,d){try{var v=(A&&A.getPref)?A.getPref(k):window.localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}

  if(L.Browser&&pget('fx_retina',false)!==true)L.Browser.retina=false;
  if(L.GridLayer)L.GridLayer.mergeOptions({updateWhenZooming:false,updateInterval:220,keepBuffer:1});
  if(L.Map){
    L.Map.mergeOptions({fadeAnimation:false,zoomAnimationThreshold:3});
    if(L.Map.addInitHook)L.Map.addInitHook(function(){window.__fxMap=this});
  }

  var mt=String(pget('fx_key_mt','')||'').replace(/\s+/g,'');
  var st=String(pget('fx_key_st','')||'').replace(/\s+/g,'');
  function rewrite(url){
    if(typeof url!=='string')return null;
    var dark=url.indexOf('/dark_all/')>-1,light=url.indexOf('/rastertiles/voyager/')>-1;
    if(!dark&&!light)return null;
    if(mt)return {
      url:'https://api.maptiler.com/maps/'+(dark?'dataviz-dark':'streets-v2')+'/256/{z}/{x}/{y}.png?key='+encodeURIComponent(mt),
      attr:'&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; OpenStreetMap contributors'
    };
    if(st)return {
      url:'https://tiles.stadiamaps.com/tiles/'+(dark?'alidade_smooth_dark':'alidade_smooth')+'/{z}/{x}/{y}.png?api_key='+encodeURIComponent(st),
      attr:'&copy; Stadia Maps &copy; OpenMapTiles &copy; OpenStreetMap contributors'
    };
    return null;
  }
  if((mt||st)&&L.TileLayer){
    var init=L.TileLayer.prototype.initialize;
    L.TileLayer.prototype.initialize=function(url,opts){
      var r=rewrite(url);
      if(r){opts=L.extend({},opts||{});opts.attribution=r.attr;url=r.url}
      return init.call(this,url,opts);
    };
  }
}catch(e){try{console.error('fx-pre:',e)}catch(_){}}
})();
