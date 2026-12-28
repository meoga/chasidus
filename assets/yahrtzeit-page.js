(function(){
'use strict';
var app = document.getElementById('yz-app');
if(!app) return;
var en = app.getAttribute('data-lang') === 'en';
var assets = app.getAttribute('data-assets') || 'assets/';
try {
  var _scr = document.currentScript;
  if(_scr && _scr.src) assets = new URL('.', _scr.src).href;
} catch(e) {}
function fetchJson(name){
  function go(url){
    return fetch(url).then(function(r){
      if(!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  return go(assets + name).catch(function(){
    return go('/assets/' + name);
  });
}
var MONTHS = ['Tishrei','Cheshvan','Kislev','Tevet','Shevat','Adar','Adar I','Adar II','Nissan','Iyar','Sivan','Tammuz','Av','Elul'];
var MONTH_HE = {Tishrei:'תשרי',Cheshvan:'חשון',Kislev:'כסלו',Tevet:'טבת',Shevat:'שבט',Adar:'אדר','Adar I':'אדר א׳','Adar II':'אדר ב׳',Nissan:'ניסן',Iyar:'אייר',Sivan:'סיון',Tammuz:'תמוז',Av:'אב',Elul:'אלול'};
var DH = ['','א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ז׳','ח׳','ט׳','י׳','י״א','י״ב','י״ג','י״ד','ט״ו','ט״ז','י״ז','י״ח','י״ט','כ׳','כ״א','כ״ב','כ״ג','כ״ד','כ״ה','כ״ו','כ״ז','כ״ח','כ״ט','ל׳'];
var CAL_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
var CHEV_R = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
var CHEV_L = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';

function esc(s){ return String(s||'').replace(/<[^>]*>/g,'').replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function iso(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function parseIso(s){ var p = s.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
function addDays(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate()+n); return x; }
function mName(m){ return en ? m : (MONTH_HE[m] || m); }
function hebStr(h){ return en ? (h.d + ' ' + (h.me || h.m) + ' ' + h.y) : (h.dh + ' ב' + h.mh + ' ' + h.yh); }
function yearOf(e){ var m = String(e.datesG || '').match(/\b(1[6-9]\d{2}|20\d{2})\b/); return m ? +m[1] : 9999; }

var heb = {}, idx = {}, dates = [], allList = [];
var today = new Date(), todayIso = iso(today), selectedIso = todayIso;
var calMonth = 'Tevet', calOpen = false, editedOnly = false, selDynasty = '', query = '';

function keysForHeb(h){
  if(!h) return [];
  var k = [h.m + '-' + h.d];
  if(h.m === 'Adar II') k.push('Adar-' + h.d);
  if((h.m === 'Cheshvan' || h.m === 'Kislev') && h.d === 29){
    var has30 = dates.some(function(x){ return x.h.y === h.y && x.h.m === h.m && x.h.d === 30; });
    if(!has30) k.push(h.m + '-30');
  }
  return k;
}
function entriesForDate(d){
  var h = heb[iso(d)]; if(!h) return [];
  var out = [];
  keysForHeb(h).forEach(function(k){ (idx[k] || []).forEach(function(e){ out.push(e); }); });
  return out;
}
function sortEntries(arr){
  return arr.slice().sort(function(a,b){
    if((b.p?1:0) !== (a.p?1:0)) return (b.p?1:0) - (a.p?1:0);
    return yearOf(a) - yearOf(b);
  });
}
function filterArr(arr){
  var q = query.trim().toLowerCase();
  return sortEntries(arr.filter(function(e){
    if(editedOnly && !e.p) return false;
    if(selDynasty && e.dynasty !== selDynasty) return false;
    if(!q) return true;
    return [e.name, e.name_en, e.sub, e.sub_en, e.dynasty_name, e.dynasty_name_en, e.town_name, e.town_name_en]
      .some(function(v){ return (v||'').toLowerCase().indexOf(q) !== -1; });
  }));
}
function downloadIcs(e, isoStr){
  var p = isoStr.split('-');
  var title = en ? (e.name_en || e.name) : e.name;
  var ics = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Encyclopedia Chasidica//EN',
    'BEGIN:VEVENT','DTSTART;VALUE=DATE:' + p[0]+p[1]+p[2],
    'SUMMARY:Yahrtzeit: ' + title,
    'DESCRIPTION:' + (e.dateH || '') + ' — Encyclopedia Chasidica',
    'END:VEVENT','END:VCALENDAR'
  ].join('\r\n');
  var blob = new Blob([ics], {type:'text/calendar;charset=utf-8'});
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (e.id || 'yahrtzeit') + '.ics';
  a.click();
  URL.revokeObjectURL(a.href);
}
function nextOccur(m, d){
  for(var i = 0; i < dates.length; i++){
    var x = dates[i];
    if(x.iso >= todayIso && (x.h.m === m || (m === 'Adar' && x.h.m === 'Adar II')) && x.h.d === d) return x.iso;
  }
  return null;
}
function cardHtml(e, isoStr){
  var title = en ? (e.name_en || e.name) : e.name;
  var sub = en ? (e.sub_en || e.sub) : e.sub;
  var dyn = en ? (e.dynasty_name_en || e.dynasty_name) : e.dynasty_name;
  var town = en ? (e.town_name_en || e.town_name) : e.town_name;
  var href = (en ? '../rebbe/' : 'rebbe/') + e.id;
  var badge = e.p
    ? '<span class="yzr-badge">' + (en ? 'Edited' : 'ערוך') + '</span>'
    : '<span class="yzr-badge stub">' + (en ? 'Not yet edited' : 'טרם נערך') + '</span>';
  return '<article class="yzr-card' + (e.p ? ' edited' : '') + '">' +
    '<div class="yzr-cardtop"><h3><a href="' + esc(href) + '">' + esc(title) + '</a></h3>' + badge + '</div>' +
    (sub ? '<p>' + esc(sub) + '</p>' : '') +
    '<div class="yzr-meta"><span>' + esc(e.dateH || '') + '</span>' +
    (dyn ? '<span>· ' + esc(dyn) + '</span>' : '') +
    (town ? '<span>· ' + esc(town) + '</span>' : '') + '</div>' +
    '<div class="yzr-cardfoot"><button type="button" class="yzr-ics" data-ics-id="' + esc(e.id) + '" data-ics-iso="' + esc(isoStr) + '">' +
    (en ? '+ Add to calendar' : '+ הוספה ליומן') + '</button></div></article>';
}

app.innerHTML =
  '<section class="yzr-hero"><div>' +
    '<div class="yzr-eyebrow" id="yzr-eyebrow"></div>' +
    '<h1>' + (en ? 'Yahrtzeits Today' : 'יארצייטן היום') + '</h1>' +
    '<div class="yzr-sub" id="yzr-dateline"></div>' +
  '</div><div class="yzr-daynav" id="yzr-daynav"></div></section>' +
  '<div class="yzr-toolbar">' +
    '<input class="yzr-search" id="yzr-q" type="search" placeholder="' + (en ? 'Search name, dynasty, town…' : 'חיפוש שם, שושלת, עיר…') + '">' +
    '<select class="yzr-sel" id="yzr-dyn"></select>' +
    '<button type="button" class="yzr-pill" id="yzr-edited">' + (en ? 'Edited only' : 'רק ערוכים') + '</button>' +
    '<button type="button" class="yzr-pill" id="yzr-calbtn">' + CAL_SVG + '<span>' + (en ? 'Month calendar' : 'לוח חודש') + '</span></button>' +
    '<span class="yzr-count" id="yzr-count"></span>' +
  '</div>' +
  '<div class="yzr-drawer" id="yzr-drawer"></div>' +
  '<div class="yzr-weekstrip" id="yzr-week"></div>' +
  '<div id="yzr-tonight"></div>' +
  '<div id="yzr-results"><p class="muted">' + (en ? 'Loading…' : 'טוען…') + '</p></div>' +
  '<section class="yzr-year"><h2 id="yzr-yeartitle"></h2><div class="yzr-mbars" id="yzr-mbars"></div></section>';

var entryById = {};

function renderDrawer(selH){
  var dr = document.getElementById('yzr-drawer');
  dr.classList.toggle('open', calOpen);
  if(!calOpen) return;
  var yr = selH ? selH.y : 5787;
  var first = dates.filter(function(x){ return x.h.y === yr && x.h.m === calMonth && x.h.d === 1; })[0];
  var daysInM = dates.filter(function(x){ return x.h.y === yr && x.h.m === calMonth; })
    .reduce(function(mx, x){ return Math.max(mx, x.h.d); }, 0) || 29;
  var startWd = first ? first.date.getDay() : 0;
  var prevSvg = en ? CHEV_L : CHEV_R;
  var nextSvg = en ? CHEV_R : CHEV_L;
  var activeMonths = MONTHS.filter(function(m){ return dates.some(function(x){ return x.h.y === yr && x.h.m === m; }); });
  if(!activeMonths.length) activeMonths = MONTHS;
  var wds = en ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
  var cells = '';
  for(var b = 0; b < startWd; b++) cells += '<div class="yzr-blank"></div>';
  for(var d = 1; d <= daysInM; d++){
    var k = [calMonth + '-' + d];
    if(calMonth === 'Adar II') k.push('Adar-' + d);
    var cnt = 0;
    k.forEach(function(key){ cnt += (idx[key] || []).length; });
    var isAct = selH && selH.m === calMonth && selH.d === d;
    cells += '<button type="button" class="yzr-daycell' + (isAct ? ' active' : '') + '" data-cal-day="' + d + '"><b>' + (en ? d : DH[d]) + '</b><small>' + cnt + '</small></button>';
  }
  dr.innerHTML =
    '<div class="yzr-cal-head"><strong>' + esc(mName(calMonth) + ' ' + (en ? yr : (selH ? selH.yh : yr))) + '</strong>' +
    '<div class="yzr-cal-nav">' +
      '<button type="button" class="yzr-pill" id="yzr-calprev">' + prevSvg + '</button>' +
      '<select class="yzr-sel" id="yzr-calsel">' + activeMonths.map(function(m){ return '<option value="' + esc(m) + '"' + (m === calMonth ? ' selected' : '') + '>' + esc(mName(m)) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="yzr-pill" id="yzr-calnext">' + nextSvg + '</button>' +
    '</div></div>' +
    '<div class="yzr-weekdays">' + wds.map(function(w){ return '<div>' + w + '</div>'; }).join('') + '</div>' +
    '<div class="yzr-daygrid">' + cells + '</div>';
}

function render(){
  var sel = parseIso(selectedIso), h = heb[selectedIso];
  if(!h){ document.getElementById('yzr-results').innerHTML = '<p class="muted">' + (en ? 'Date out of calendar range.' : 'התאריך מחוץ לטווח הלוח.') + '</p>'; return; }
  document.getElementById('yzr-eyebrow').textContent = (en ? 'Yahrtzeit Calendar · ' : 'לוח יארצייטן · ') + allList.length.toLocaleString('en-US') + (en ? ' entries' : ' רשומות');
  var greg = sel.toLocaleDateString(en ? 'en-US' : 'he-IL', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  document.getElementById('yzr-dateline').textContent = hebStr(h) + ' · ' + greg;
  var prevSvg = en ? CHEV_L : CHEV_R, nextSvg = en ? CHEV_R : CHEV_L;
  document.getElementById('yzr-daynav').innerHTML =
    '<button type="button" class="yzr-pill" data-go="-1">' + prevSvg + ' ' + (en ? 'Prev' : 'קודם') + '</button>' +
    '<button type="button" class="yzr-pill' + (selectedIso === todayIso ? ' active' : '') + '" data-go="today">' + (en ? 'Today' : 'היום') + '</button>' +
    '<button type="button" class="yzr-pill" data-go="1">' + (en ? 'Next' : 'הבא') + ' ' + nextSvg + '</button>';
  document.getElementById('yzr-edited').classList.toggle('active', editedOnly);

  var wk = '';
  for(var i = 0; i < 7; i++){
    var d2 = addDays(sel, i), iso2 = iso(d2), hh = heb[iso2]; if(!hh) continue;
    var n = filterArr(entriesForDate(d2)).length;
    var wd = d2.toLocaleDateString(en ? 'en-US' : 'he-IL', {weekday:'short'});
    var cntLbl = en ? (n + (n === 1 ? ' entry' : ' entries')) : (n + (n === 1 ? ' רשומה' : ' רשומות'));
    wk += '<button type="button" class="yzr-wkbtn' + (i === 0 ? ' active' : '') + '" data-iso="' + iso2 + '"><span class="wd">' + esc(wd) + '</span><span class="dt">' + esc(en ? (hh.d + ' ' + hh.m) : (hh.dh + ' ' + hh.mh)) + '</span><span class="ct">' + cntLbl + '</span></button>';
  }
  document.getElementById('yzr-week').innerHTML = wk;

  var tmrw = addDays(sel, 1), tmrwH = heb[iso(tmrw)], tmrwList = tmrwH ? filterArr(entriesForDate(tmrw)) : [];
  var tnEl = document.getElementById('yzr-tonight');
  if(tmrwH && tmrwList.length){
    var firstNm = en ? (tmrwList[0].name_en || tmrwList[0].name) : tmrwList[0].name;
    tnEl.innerHTML = '<div class="yzr-tonight"><span><strong>' + (en ? ('Begins tonight (' + tmrwH.d + ' ' + tmrwH.m + '): ') : ('מתחיל הערב (' + tmrwH.dh + ' ' + tmrwH.mh + '): ')) + '</strong>' + esc(firstNm) + (tmrwList.length > 1 ? (en ? ' + ' + (tmrwList.length - 1) + ' more' : ' ועוד ' + (tmrwList.length - 1)) : '') + '</span><button type="button" class="yzr-pill" data-iso="' + iso(tmrw) + '">' + (en ? 'View tomorrow →' : 'מעבר למחר ←') + '</button></div>';
  } else { tnEl.innerHTML = ''; }

  renderDrawer(h);

  var filtering = Boolean(query.trim() || selDynasty || editedOnly);
  var res = filtering ? filterArr(allList) : filterArr(entriesForDate(sel));
  document.getElementById('yzr-count').textContent = res.length + (en ? ' shown' : ' מוצגים');

  var html = '<div class="yzr-sechead"><h2>' + esc(filtering ? (en ? 'Filtered results' : 'תוצאות סינון') : (en ? (h.d + ' ' + h.m) : (h.dh + ' ב' + h.mh))) + '</h2></div>';
  if(!res.length){
    html += '<p class="muted">' + (en ? 'No matching yahrtzeits.' : 'לא נמצאו יארצייטן תואמים.') + '</p>';
  } else {
    html += '<div class="yzr-grid">' + res.map(function(e){ return cardHtml(e, selectedIso); }).join('') + '</div>';
  }
  if(!filtering){
    html += '<div class="yzr-sechead" style="margin-top:40px"><h2>' + (en ? 'The Coming Week' : 'השבוע הקרוב') + '</h2></div>';
    for(var j = 1; j <= 7; j++){
      var nd = addDays(sel, j), nh = heb[iso(nd)]; if(!nh) continue;
      var dl = filterArr(entriesForDate(nd)); if(!dl.length) continue;
      var wdL = nd.toLocaleDateString(en ? 'en-US' : 'he-IL', {weekday:'long', day:'numeric', month:'short'});
      html += '<h3 class="yzr-dayhead">' + esc((en ? (nh.d + ' ' + nh.m) : (nh.dh + ' ב' + nh.mh)) + ' · ' + wdL + ' (' + dl.length + ')') + '</h3>';
      html += '<div class="yzr-grid">' + dl.map(function(e){ return cardHtml(e, iso(nd)); }).join('') + '</div>';
    }
  }
  document.getElementById('yzr-results').innerHTML = html;

  var totals = {};
  Object.keys(idx).forEach(function(k){
    var p = k.split('-'), m = k.slice(0, k.length - p[p.length-1].length - 1);
    totals[m] = (totals[m] || 0) + idx[k].length;
  });
  var maxV = Math.max.apply(null, MONTHS.map(function(m){ return totals[m] || 0; })) || 1;
  document.getElementById('yzr-yeartitle').textContent = (en ? 'Yahrtzeits by Month (' : 'התפלגות יארצייטן לפי חודש (') + allList.length.toLocaleString('en-US') + (en ? ' total)' : ' סך הכל)');
  document.getElementById('yzr-mbars').innerHTML = MONTHS.map(function(m){
    var v = totals[m] || 0;
    if(!v) return '';
    return '<div class="yzr-mrow" data-open-month="' + esc(m) + '"><span>' + esc(mName(m)) + '</span><div class="yzr-mbg"><div class="yzr-mfill" style="width:' + Math.round(v/maxV*100) + '%"></div></div><span class="yzr-mcnt">' + v + '</span></div>';
  }).join('');
}

app.addEventListener('click', function(ev){
  var b = ev.target.closest ? ev.target.closest('[data-go],[data-iso],[data-cal-day],[data-ics-id],[data-open-month],#yzr-edited,#yzr-calbtn,#yzr-calprev,#yzr-calnext') : null;
  if(!b) return;
  if(b.id === 'yzr-edited'){ editedOnly = !editedOnly; render(); }
  else if(b.id === 'yzr-calbtn'){ calOpen = !calOpen; renderDrawer(heb[selectedIso]); }
  else if(b.id === 'yzr-calprev' || b.id === 'yzr-calnext'){
    var selH = heb[selectedIso], yr = selH ? selH.y : 5787;
    var am = MONTHS.filter(function(m){ return dates.some(function(x){ return x.h.y === yr && x.h.m === m; }); });
    var ci = am.indexOf(calMonth);
    calMonth = am[(ci + (b.id === 'yzr-calnext' ? 1 : -1) + am.length) % am.length] || calMonth;
    renderDrawer(selH);
  }
  else if(b.getAttribute('data-go')){
    var g = b.getAttribute('data-go');
    var ni = (g === 'today') ? todayIso : iso(addDays(parseIso(selectedIso), +g));
    if(heb[ni]){ selectedIso = ni; calMonth = heb[ni].m; render(); }
  }
  else if(b.getAttribute('data-iso')){
    var ti = b.getAttribute('data-iso');
    if(heb[ti]){ selectedIso = ti; calMonth = heb[ti].m; render(); }
  }
  else if(b.getAttribute('data-cal-day')){
    var targetIso = nextOccur(calMonth, +b.getAttribute('data-cal-day'));
    if(targetIso){ selectedIso = targetIso; calOpen = false; render(); }
  }
  else if(b.getAttribute('data-ics-id')){
    var ent = entryById[b.getAttribute('data-ics-id')];
    if(ent) downloadIcs(ent, b.getAttribute('data-ics-iso') || selectedIso);
  }
  else if(b.getAttribute('data-open-month')){
    calMonth = b.getAttribute('data-open-month');
    calOpen = true;
    renderDrawer(heb[selectedIso]);
    var dr = document.getElementById('yzr-drawer');
    if(dr) dr.scrollIntoView({behavior:'smooth', block:'center'});
  }
});
app.addEventListener('input', function(ev){ if(ev.target.id === 'yzr-q'){ query = ev.target.value; render(); } });
app.addEventListener('change', function(ev){
  if(ev.target.id === 'yzr-dyn'){ selDynasty = ev.target.value; render(); }
  else if(ev.target.id === 'yzr-calsel'){ calMonth = ev.target.value; renderDrawer(heb[selectedIso]); }
});

(window.__YZ_HEB && window.__YZ_IDX
  ? Promise.resolve([window.__YZ_HEB, window.__YZ_IDX])
  : Promise.all([fetchJson('hebcal.json'), fetchJson('yahrtzeit.json')])
).then(function(pair){
  heb = pair[0]; idx = pair[1];
  dates = Object.keys(heb).sort().map(function(k){ return {iso:k, date:parseIso(k), h:heb[k]}; });
  var dynMap = {};
  Object.keys(idx).forEach(function(k){
    (idx[k] || []).forEach(function(e){
      allList.push(e);
      if(e.id) entryById[e.id] = e;
      if(e.dynasty) dynMap[e.dynasty] = (en ? (e.dynasty_name_en || e.dynasty_name) : e.dynasty_name) || e.dynasty;
    });
  });
  var sel = document.getElementById('yzr-dyn');
  sel.innerHTML = '<option value="">' + (en ? 'All dynasties' : 'כל השושלות') + '</option>' +
    Object.keys(dynMap).sort(function(a,b){ return dynMap[a].localeCompare(dynMap[b], en ? 'en' : 'he'); })
      .map(function(k){ return '<option value="' + esc(k) + '">' + esc(dynMap[k]) + '</option>'; }).join('');
  if(heb[todayIso]) calMonth = heb[todayIso].m;
  render();
}).catch(function(){
  document.getElementById('yzr-results').innerHTML = '<p class="muted">' + (en ? 'Could not load yahrtzeits.' : 'לא הצלחנו לטעון את היארצייטן.') + '</p>';
});
})();
