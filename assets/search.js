(function(){
var HE = {'js_search_empty':'כתבו מונח חיפוש — רבי, עיר, שושלת או ספר.', 'js_search_none':'לא נמצא דבר עבור', 'js_search_results':'תוצאות עבור', 'js_search_open':'פתיחה ←', 'js_unedited':'טרם נערך'};
function T(k){ return (typeof window.chsT === 'function') ? window.chsT(k) : (HE[k] || ''); }
function LG(){ return document.documentElement.lang === 'en' ? 'en' : ((typeof window.chsLang === 'function') ? window.chsLang() : 'he'); }
function getQ(){ var m = location.search.match(/[?&]q=([^&]*)/); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; }
function norm(s){
  return (s || '').toLowerCase()
    .replace(/[\u05f3\u2018\u2019`]/g, "'")
    .replace(/[\u05f4\u201c\u201d]/g, '"');
}
function esc(s){ return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

var activeKind = 'all';

function render(q, idx){
  var box = document.getElementById('results');
  if(!box) return;
  q = (q || '').trim();
  if(!q){ box.innerHTML = '<p class="empty">' + T('js_search_empty') + '</p>'; return; }
  var nq = norm(q);
  // Hebrew glued prefixes (2026-12-16): בבית must find בית and ללובלין
  // must find לובלין. Each query term also matches its prefix-stripped
  // forms (strip 1-2 of ובהכלמש, remainder at least 3 letters, so מלך
  // never strips to לך and שם never strips at all). Exact matches rank
  // above stripped ones; a stripped form only adds lower-ranked hits.
  function variants(term){
    var out = [term], P = 'ובהכלמש';
    for(var i = 0; i < 2; i++){
      var cur = out[out.length - 1];
      if(cur.length >= 4 && P.indexOf(cur.charAt(0)) !== -1){
        out.push(cur.slice(1));
      } else break;
    }
    return out;
  }
  var terms = nq.split(/\s+/).filter(Boolean).map(variants);
  function score(e){
    var title = norm(e.t), hay = title + ' ' + norm(e.x), sc = 0;
    if(title.indexOf(nq) !== -1) sc += 100;
    else if(hay.indexOf(nq) !== -1) sc += 5;
    for(var i = 0; i < terms.length; i++){
      var vs = terms[i], best = 0;
      for(var j = 0; j < vs.length; j++){
        var v = vs[j];
        if(title.indexOf(v) !== -1) best = Math.max(best, j === 0 ? 30 : (j === 1 ? 24 : 16));
        else if(hay.indexOf(v) !== -1) best = Math.max(best, j === 0 ? 10 : (j === 1 ? 4 : 2));
      }
      if(!best) return 0;
      sc += best;
    }
    return sc + Math.max(0, 24 - title.length) / 10;
  }
  // Edited-first (2026-12-17): edited exact > edited > unedited exact
  // > unedited. Exact = full query phrase in the title. Unedited entries
  // stay findable by exact name, below every edited hit.
  idx = idx.filter(function(e){
    return LG() === 'en' ? e.u.indexOf('en/') === 0
                         : e.u.indexOf('en/') !== 0;
  });
  var hits = idx.map(function(e){
      return {e: e, s: score(e),
              exact: norm(e.t).indexOf(nq) !== -1 ? 1 : 0};
    })
    .filter(function(h){ return h.s > 0; })
    .sort(function(a, b){
      return ((b.e.p || 0) - (a.e.p || 0))
          || (b.exact - a.exact) || (b.s - a.s);
    })
    .map(function(h){ return h.e; });
  if(!hits.length){ box.innerHTML = '<p class="empty">' + T('js_search_none') + ' “' + esc(q) + '”.</p>'; return; }

  var counts = { all: hits.length };
  hits.forEach(function(e){
    var k = (LG() === 'en' && e.ke) ? e.ke : e.k;
    counts[k] = (counts[k] || 0) + 1;
  });
  if(activeKind !== 'all' && !counts[activeKind]){ activeKind = 'all'; }

  var tabsHtml = '<div class="search-tabs">' +
    '<button type="button" class="search-tab' + (activeKind === 'all' ? ' active' : '') + '" data-kind="all">' +
      (LG() === 'en' ? 'All' : 'הכל') + ' (' + counts.all + ')</button>' +
    Object.keys(counts).filter(function(k){ return k !== 'all'; }).map(function(k){
      return '<button type="button" class="search-tab' + (activeKind === k ? ' active' : '') + '" data-kind="' + esc(k) + '">' +
        esc(k) + ' (' + counts[k] + ')</button>';
    }).join('') +
  '</div>';

  var filtered = (activeKind === 'all') ? hits : hits.filter(function(e){
    var k = (LG() === 'en' && e.ke) ? e.ke : e.k;
    return k === activeKind;
  });

  box.innerHTML = '<p>' + hits.length + ' ' + T('js_search_results') + ' “' + esc(q) + '”:</p>' +
    tabsHtml +
    filtered.map(function(e){
      var kind = (LG() === 'en' && e.ke) ? e.ke : e.k;
      var tag = e.p ? '' : ' <span class="unedited-tag">' + T('js_unedited') + '</span>';
      return '<a class="rrow ' + (e.p === 2 ? 'edited' : (e.p ? '' : 'unedited')) + '" href="' + (LG() === 'en' ? '../' : '') + e.u + '"><span><span class="nm">' + esc(e.t) +
        '</span>' + tag + '<br><span class="mt">' + esc(kind) + '</span></span><span class="go">' + T('js_search_open') + '</span></a>';
    }).join('');
}

var input = document.getElementById('q');
var q = getQ();
if(input) input.value = q;
fetch(document.documentElement.lang === 'en' ? '../search.json' : 'search.json').then(function(r){ return r.json(); }).then(function(idx){
  render(q, idx);
  if(input) input.addEventListener('input', function(){
    activeKind = 'all';
    render(input.value, idx);
  });
  var box = document.getElementById('results');
  if(box) box.addEventListener('click', function(ev){
    var btn = ev.target.closest ? ev.target.closest('.search-tab') : null;
    if(!btn) return;
    activeKind = btn.getAttribute('data-kind') || 'all';
    render(input ? input.value : q, idx);
  });
});
})();
