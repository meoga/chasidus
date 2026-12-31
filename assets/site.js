(function(){
var __CHS_ASSETS__ = (function(){
  var s = document.currentScript;
  if (s && s.getAttribute('data-assets')) return s.getAttribute('data-assets');
  var el = document.querySelector('script[src*="assets/site.js"][data-assets]');
  if (el) return el.getAttribute('data-assets');
  return /\/en(\/|$)/.test(location.pathname || '') ? '../assets/' : 'assets/';
})();

function initMap(){
  var el = document.getElementById('map');
  if(!el || typeof L === 'undefined') return;
  var assets = __CHS_ASSETS__;
  var map;
  if(el.getAttribute('data-mode') === 'all'){
    map = L.map(el).setView([51.0, 26.0], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    fetch(assets + 'towns.json').then(function(r){ return r.json(); }).then(function(towns){
      var isEnMap = (document.documentElement.lang === 'en') || (typeof window.chsLang === 'function' && window.chsLang() === 'en');
      towns.filter(function(t){ return t.lat !== null && t.lon !== null; }).forEach(function(t){
        var tier = t.tier || 0;
        var m = L.circleMarker([t.lat, t.lon], {
          radius: tier >= 2 ? 5.5 : (tier === 1 ? 4 : 3),
          fillColor: tier >= 2 ? '#154c33' : '#9e7432',
          color: '#faf7f2',
          weight: tier >= 2 ? 1.8 : 1,
          fillOpacity: tier >= 2 ? 0.95 : 0.78
        }).addTo(map);
        var label = (isEnMap && t.name_en) ? t.name_en : t.name;
        m.bindPopup('<b><a href="' + t.url + '">' + label + '</a></b><br>' + (t.country || ''));
        m.bindTooltip(label, {permanent: true, direction: 'top', offset: [0, -7],
          className: 'town-label t' + tier});
      });
      function decollideLabels(){
        var container = map.getContainer();
        var z = map.getZoom();
        var minTier = z >= 9 ? 0 : (z >= 7 ? 1 : 2);
        var tips = Array.prototype.slice.call(container.querySelectorAll('.leaflet-tooltip.town-label'));
        // Reset previous collision hiding first
        tips.forEach(function(el){ el.classList.remove('label-collided'); });
        // Sort higher tier first so major centers win conflicts
        tips.sort(function(a, b){
          var ta = (a.className.match(/\bt(\d)/) || [0,0])[1] * 1;
          var tb = (b.className.match(/\bt(\d)/) || [0,0])[1] * 1;
          return tb - ta;
        });
        var placed = [];
        var padX = z <= 6 ? 8 : 4;
        var padY = z <= 6 ? 4 : 2;
        tips.forEach(function(el){
          var tier = (el.className.match(/\bt(\d)/) || [0,0])[1] * 1;
          if (tier < minTier) return;
          var r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          var hit = false;
          for (var i = 0; i < placed.length; i++){
            var p = placed[i];
            if (!(r.right + padX < p.left || r.left - padX > p.right ||
                  r.bottom + padY < p.top || r.top - padY > p.bottom)) {
              hit = true;
              break;
            }
          }
          if (hit) el.classList.add('label-collided');
          else placed.push(r);
        });
      }
      function setLabels(){
        var z = map.getZoom(), c = map.getContainer().classList;
        c.remove('labels-0', 'labels-1', 'labels-2');
        c.add(z >= 9 ? 'labels-0' : (z >= 7 ? 'labels-1' : 'labels-2'));
        requestAnimationFrame(decollideLabels);
      }
      map.on('zoomend moveend', setLabels);
      setLabels();
    });
    var isEnEra = (document.documentElement.lang === 'en') || (typeof window.chsLang === 'function' && window.chsLang() === 'en');
    var ERA_EN = {
      y1750: {
        btn: 'Pre-Partition · 1750',
        desc: 'In the lifetime of the Baal Shem Tov, almost every early Hasidic center lay within the Polish–Lithuanian Commonwealth.'
      },
      y1914: {
        btn: 'Three Empires · 1914',
        desc: 'On the eve of World War I, Hasidic courts spanned three empires: Russia, Austria-Hungary, and Germany.'
      },
      y1938: {
        btn: 'Interwar · 1938',
        desc: 'After World War I, the Hasidic heartland was divided among Poland, the Soviet Union, Czechoslovakia, Hungary, Romania, and Lithuania.'
      },
      today: {
        btn: 'Modern Borders',
        desc: 'Current international borders across Poland, Ukraine, Belarus, Lithuania, Romania, Moldova, Hungary, Slovakia, and Russia.'
      }
    };
    var REGION_EN = {
      'ממלכת פולין־ליטא': 'Polish–Lithuanian Commonwealth',
      'פרוסיה': 'Prussia',
      'האימפריה הרוסית': 'Russian Empire',
      'הבסבורג — הונגריה ושלזיה': 'Habsburg Empire',
      'האימפריה העות׳מאנית ומולדאביה': 'Ottoman / Moldavia',
      'הקיסרות הגרמנית': 'German Empire',
      'אוסטריה — גליציה ובוקובינה': 'Galicia & Bukovina',
      'אוסטריה־הונגריה — הונגריה': 'Kingdom of Hungary',
      'ממלכת רומניה': 'Kingdom of Romania',
      'פולין': 'Poland',
      'ברית המועצות': 'Soviet Union',
      'ליטא': 'Lithuania',
      'לטביה': 'Latvia',
      'גרמניה — פרוסיה המזרחית': 'East Prussia',
      'גרמניה': 'Germany',
      'צ׳כוסלובקיה — רותניה הקרפטית': 'Czechoslovakia',
      'הונגריה': 'Hungary',
      'רומניה הגדולה': 'Greater Romania',
      'אוקראינה': 'Ukraine',
      'בלארוס': 'Belarus',
      'רומניה': 'Romania',
      'מולדובה': 'Moldova',
      'סלובקיה': 'Slovakia',
      'רוסיה': 'Russia'
    };
    var eraLayer = null;
    function showEra(eras, key){
      if(eraLayer){ map.removeLayer(eraLayer); eraLayer = null; }
      var e = eras[key];
      if(!e) return;
      try { localStorage.setItem('chasidus-map-era', key); } catch(err){}
      eraLayer = L.layerGroup();
      (e.regions || []).forEach(function(r){
        if(r.poly && r.poly.length > 3){
          var latlngs = r.poly.map(function(p){ return [p[1], p[0]]; });
          L.polygon(latlngs, {color: r.color || '#14532d', weight: 2.5,
            fillColor: r.color || '#14532d', fillOpacity: 0.16}).addTo(eraLayer);
        }
        if(r.label){
          var rName = (isEnEra && REGION_EN[r.name]) ? REGION_EN[r.name] : r.name;
          L.marker([r.label[1], r.label[0]], {interactive: false,
            icon: L.divIcon({className: 'era-label', html: rName, iconSize: null})}).addTo(eraLayer);
        }
      });
      eraLayer.addTo(map);
      var d = document.getElementById('eraDesc');
      if(d) d.textContent = (isEnEra && ERA_EN[key]) ? ERA_EN[key].desc : (e.desc || '');
      var bar = document.getElementById('eraBar');
      if(bar) Array.prototype.forEach.call(bar.querySelectorAll('button'), function(b){
        var k = b.getAttribute('data-era');
        if(isEnEra && ERA_EN[k]) b.textContent = ERA_EN[k].btn;
        b.classList.toggle('on', k === key);
      });
    }
    fetch(assets + 'eras.json').then(function(r){ return r.json(); }).then(function(eras){
      var savedEra = 'y1914';
      try {
        var tmp = localStorage.getItem('chasidus-map-era');
        if(tmp && eras[tmp]) savedEra = tmp;
      } catch(err){}
      showEra(eras, savedEra);
      var bar = document.getElementById('eraBar');
      if(bar) bar.addEventListener('click', function(ev){
        var b = ev.target.closest ? ev.target.closest('button[data-era]') : null;
        if(b) showEra(eras, b.getAttribute('data-era'));
      });
    });
  } else {
    var lat = parseFloat(el.getAttribute('data-lat')),
        lon = parseFloat(el.getAttribute('data-lon'));
    map = L.map(el).setView([lat, lon], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    L.marker([lat, lon]).addTo(map).bindPopup(el.getAttribute('data-name') || '')
      .bindTooltip(el.getAttribute('data-name') || '', {permanent: true, direction: 'top',
        offset: [0, -10], className: 'town-label'});
  }
}
function initHome(){
  var HE = {'js_yz_nohebrew':'לא נמצא תאריך עברי להיום.', 'js_yz_today':'היום', 'js_yz_died':'נפטר', 'js_yz_none':'היום אין יארצייטן באתר.', 'js_yz_next':'היארצייט הקרוב:', 'js_yz_fail':'לא הצלחנו לטעון את היארצייטן.'};
  var EN_YZ_MAP = {'js_yz_nohebrew':'No Hebrew date found for today.', 'js_yz_today':'Today', 'js_yz_died':'Passed', 'js_yz_none':'No yahrtzeits listed for today.', 'js_yz_next':'Next yahrtzeit:', 'js_yz_fail':'Could not load yahrtzeits.'};
  function T(k){ if (LG() === 'en' && EN_YZ_MAP[k]) return EN_YZ_MAP[k]; return (typeof window.chsT === 'function') ? window.chsT(k) : (HE[k] || ''); }
  function LG(){ return document.documentElement.lang === 'en' ? 'en' : ((typeof window.chsLang === 'function') ? window.chsLang() : 'he'); }
  // Format stat card numbers with thousands separators (e.g. 3258 -> 3,258)
  document.querySelectorAll('.stat-card b').forEach(function(b){
    var raw = (b.textContent || '').trim();
    if(/^\d{4,}$/.test(raw)){
      b.textContent = Number(raw).toLocaleString('en-US');
    }
  });
  var assets = __CHS_ASSETS__;
  var yz = document.getElementById('yahrtzeit');
  if(yz){
    var today = new Date();
    var iso = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0') + '-' + String(today.getDate()).padStart(2,'0');
    (function(){
      if(window.__YZ_HEB && window.__YZ_IDX)
        return Promise.resolve([window.__YZ_HEB, window.__YZ_IDX]);
      return new Promise(function(res, rej){
        var sc = document.createElement('script');
        sc.src = assets + 'yahrtzeit-data.js?v=2';
        sc.onload = function(){
          (window.__YZ_HEB && window.__YZ_IDX)
            ? res([window.__YZ_HEB, window.__YZ_IDX]) : rej(new Error('no data'));
        };
        sc.onerror = rej;
        document.head.appendChild(sc);
      }).catch(function(){
        return Promise.all([
          fetch(assets + 'hebcal.json').then(function(r){ return r.json(); }),
          fetch(assets + 'yahrtzeit.json').then(function(r){ return r.json(); })
        ]);
      });
    })().then(function(pair){
      var heb = pair[0], idx = pair[1];
      var h = heb[iso];
      if(!h){ yz.innerHTML = '<p>' + T('js_yz_nohebrew') + '</p>'; return; }
      var yzCard = yz.closest ? yz.closest('.hcard') : yz.parentNode;
      var fine = yzCard ? yzCard.querySelector('.fine') : null;
      if(fine){
        var isAdar = (h.m === 'Adar' || h.m === 'Adar I' || h.m === 'Adar II');
        fine.style.display = isAdar ? 'block' : 'none';
      }
      var headDate = (LG() === 'en') ? (h.d + ' ' + (h.me || h.m) + ' ' + h.y) : (h.dh + ' ב' + h.mh + ' ' + h.yh);
      var head = '<p class="hebrew-date">' + T('js_yz_today') + ', ' + headDate + '</p>';
      var keys = [h.m + '-' + h.d];
      if(h.m === 'Adar II') keys.push('Adar-' + h.d);
      if((h.m === 'Cheshvan' || h.m === 'Kislev') && h.d === 29){
        var has30 = false;
        for(var k in heb){ var e = heb[k]; if(e.y === h.y && e.m === h.m && e.d === 30){ has30 = true; break; } }
        if(!has30) keys.push(h.m + '-30');
      }
      var names = [];
      keys.forEach(function(k){ (idx[k] || []).forEach(function(e){ if(e.p && (LG() !== 'en' || e.en)) names.push(e); }); });
      if(names.length){
        yz.innerHTML = head + '<ul class="yz-list">' + names.map(function(e){
          return '<li><a href="rebbe/' + e.id + '">' + (LG() === 'en' ? (e.name_en || e.name) : e.name) + '</a>' +
            ' <span class="muted">' + T('js_yz_died') + ' ' + (e.dateH || '').split(' ').pop() + '</span></li>';
        }).join('') + '</ul>';
      } else {
        var found = null;
        for(var i = 1; i <= 60 && !found; i++){
          var d2 = new Date(today.getTime() + i*86400000);
          var iso2 = d2.getFullYear() + '-' + String(d2.getMonth()+1).padStart(2,'0') + '-' + String(d2.getDate()).padStart(2,'0');
          var h2 = heb[iso2];
          if(!h2) continue;
          var k2 = [h2.m + '-' + h2.d];
          if(h2.m === 'Adar II') k2.push('Adar-' + h2.d);
          var list = [];
          k2.forEach(function(k){ (idx[k] || []).forEach(function(e){ if(e.p && (LG() !== 'en' || e.en)) list.push(e); }); });
          if(list.length) found = {h: h2, list: list};
        }
        if(!found && yzCard){ yzCard.style.display = 'none'; return; }
        var html = head + '<p>' + T('js_yz_none') + '</p>';
        if(found){
          var nextDate = (LG() === 'en') ? (found.h.d + ' ' + (found.h.me || found.h.m)) : (found.h.dh + ' ב' + found.h.mh);
          html += '<p>' + T('js_yz_next') + ' ' + nextDate + ' — ' +
            found.list.map(function(e){ return '<a href="rebbe/' + e.id + '">' + (LG() === 'en' ? (e.name_en || e.name) : e.name) + '</a>'; }).join(', ') + '</p>';
        }
        yz.innerHTML = html;
      }
    }).catch(function(){ yz.innerHTML = '<p>' + T('js_yz_fail') + '</p>'; });
  }
  var recentGrid = document.getElementById('recentGrid');
  if(recentGrid){
    var isEnRec = (LG() === 'en');
    fetch(assets + 'updates.json').then(function(r){ return r.json(); }).then(function(data){
      var items = (data && data.items ? data.items : []).slice(0, 6);
      if(!items.length){ recentGrid.innerHTML = ''; return; }
      var kindLbl = isEnRec
        ? {rebbe:'Rebbe', dynasty:'Dynasty', town:'Town', timeline:'Timeline', topic:'Topic'}
        : {rebbe:'אדמו״ר', dynasty:'שושלת', town:'עיר', timeline:'ציר זמן', topic:'נושא'};
      recentGrid.innerHTML = items.map(function(item){
        var title = isEnRec ? (item.title_en || item.title_he) : item.title_he;
        var sum = isEnRec ? (item.summary_en || item.summary_he) : item.summary_he;
        var dateTxt = isEnRec ? (item.date || '') : (item.date_he || item.date || '');
        var tag = kindLbl[item.kind] || item.kind || '';
        return '<a class="ec-recent-card" href="' + ((item.url || '#').replace(/\/index\.html$/, '/').replace(/^index\.html$/, './').replace(/\.html$/, '')) + '">' +
          '<div class="ec-recent-meta"><span class="ec-recent-tag">' + tag + '</span><span>' + dateTxt + '</span></div>' +
          '<h3>' + title + '</h3>' +
          '<p>' + sum + '</p>' +
        '</a>';
      }).join('');
    }).catch(function(){});
  }
  var rb = document.getElementById('randomRebbe');
  if(rb){
    /* Random article (2026-12-20, Motti): every edited type — Rebbe,
       dynasty, town, shul, topic — within the current language only.
       p===2 is an edited article; list/home pages (p=1) and unedited
       stubs (p=0) never enter the pool. */
    var rlang = rb.getAttribute('data-lang') || LG();
    var rroot = rb.getAttribute('data-root') || '';
    fetch(rb.getAttribute('data-index') || 'search.json')
      .then(function(r){ return r.json(); }).then(function(ix){
      var rs = ix.filter(function(e){
        return e.p === 2 && (rlang === 'en'
          ? e.u.indexOf('en/') === 0
          : e.u.indexOf('en/') !== 0);
      });
      if(!rs.length) return;
      rb.addEventListener('click', function(ev){
        ev.preventDefault();
        var pick = rs[Math.floor(Math.random()*rs.length)];
        location.href = rroot + pick.u;
      });
    });
  }
}
if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', function(){ initMap(); initHome(); }); }
else { initMap(); initHome(); }
})();
