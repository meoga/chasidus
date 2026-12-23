(function(){
'use strict';
var app=document.getElementById('yz-app'); if(!app) return;
var lang=app.getAttribute('data-lang')==='en'?'en':'he';
var assets=app.getAttribute('data-assets')||'assets/';
var L={
 he:{today:'היום',yesterday:'אתמול',tomorrow:'מחר',prev:'יום קודם',next:'יום הבא',starts:'מתחילה הערב',week:'השבוע הקרוב',year:'לוח היארצייטן המלא',selected:'יארצייטן',none:'אין יארצייטן ביום זה.',died:'נפטר',burial:'מקום קבורה',dynasty:'שושלת',town:'עיר',nextDate:'היארצייט הבא',unedited:'טרם נערך',editedOnly:'רק ערכים שנערכו',search:'חיפוש שם, עיר או ספר…',allDyn:'כל השושלות',allTown:'כל הערים',clear:'ניקוי',results:'תוצאות',loading:'טוען…',fail:'לא הצלחנו לטעון את היארצייטן.',count:'יארצייטן',sunset:'היום העברי מתחיל בשקיעה; יארצייט של מחר מתחיל הערב.'},
 en:{today:'Today',yesterday:'Yesterday',tomorrow:'Tomorrow',prev:'Previous day',next:'Next day',starts:'begins this evening',week:'The coming week',year:'The full yahrtzeit calendar',selected:'Yahrtzeits',none:'No yahrtzeits on this day.',died:'d.',burial:'Burial place',dynasty:'Dynasty',town:'Town',nextDate:'Next yahrtzeit',unedited:'not yet edited',editedOnly:'Edited entries only',search:'Search a name, town or sefer…',allDyn:'All dynasties',allTown:'All towns',clear:'Clear',results:'Results',loading:'Loading…',fail:'Could not load the yahrtzeits.',count:'yahrtzeits',sunset:'The Hebrew day begins at sunset; tomorrow’s yahrtzeit begins this evening.'}
}[lang];
var MONTHS=['Tishrei','Cheshvan','Kislev','Tevet','Shevat','Adar','Adar I','Adar II','Nissan','Iyar','Sivan','Tammuz','Av','Elul'];
var MONTH_HE={Tishrei:'תשרי',Cheshvan:'חשון',Kislev:'כסלו',Tevet:'טבת',Shevat:'שבט',Adar:'אדר','Adar I':'אדר א׳','Adar II':'אדר ב׳',Nissan:'ניסן',Iyar:'אייר',Sivan:'סיון',Tammuz:'תמוז',Av:'אב',Elul:'אלול'};
var DH=['','א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ז׳','ח׳','ט׳','י׳','י״א','י״ב','י״ג','י״ד','ט״ו','ט״ז','י״ז','י״ח','י״ט','כ׳','כ״א','כ״ב','כ״ג','כ״ד','כ״ה','כ״ו','כ״ז','כ״ח','כ״ט','ל׳'];
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function strip(s){return String(s||'').replace(/<[^>]*>/g,'');}
function norm(s){return strip(s).toLowerCase().replace(/[״׳"']/g,'').replace(/[`.,:;()\[\]־-]/g,' ').replace(/\s+/g,' ').trim();}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function addDays(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x;}
function parseIso(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function slug(m,d){return m.toLowerCase().replace(/\s+/g,'-')+'-'+d;}
function monthName(m){return lang==='he'?MONTH_HE[m]:m;}
function hebDate(h){return lang==='he'?(h.dh+' ב'+h.mh+' '+h.yh):(h.d+' '+h.m+' '+h.y);}
function gregDate(d){return d.toLocaleDateString(lang==='he'?'he-IL':'en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
function gregShort(d){return d.toLocaleDateString(lang==='he'?'he-IL':'en-US',{weekday:'short',day:'numeric',month:'short',year:'numeric'});}
var today=new Date(); today=new Date(today.getFullYear(),today.getMonth(),today.getDate());
var heb={}, idx={}, dates=[], selectedIso=iso(today), abstract=null;
var state={q:'',dynasty:'',town:'',edited:false};
var _all=null,_next={},_has30={};
function keysFor(h){
 var ks=[h.m+'-'+h.d];
 if(h.m==='Adar II') ks.push('Adar-'+h.d);
 if((h.m==='Cheshvan'||h.m==='Kislev')&&h.d===29){
   var has30=has30th(h.y,h.m);
   if(!has30) ks.push(h.m+'-30');
 }
 return ks;
}
function entriesForKeys(ks){
 var seen={},out=[];
 ks.forEach(function(k){(idx[k]||[]).forEach(function(e){
   var p=k.split('-');var day=+p[p.length-1];var month=k.slice(0,k.length-String(day).length-1);
   var key=e.id+'|'+month+'|'+day; if(seen[key])return; seen[key]=1;
   out.push({e:e,month:month,day:day});
 });});
 return out;
}
function has30th(y,m){var k=y+'|'+m;if(!(k in _has30))_has30[k]=dates.some(function(x){return x.h.y===y&&x.h.m===m&&x.h.d===30;});return _has30[k];}
function entriesForDate(d){var h=heb[iso(d)];return h?entriesForKeys(keysFor(h)):[];}
function entriesForAbstract(m,d){
 var ks=[m+'-'+d]; if(m==='Adar II')ks.push('Adar-'+d);
 return entriesForKeys(ks);
}
function searchText(e){if(!e._s)e._s=norm([e.name,e.name_en,String(e.book||'').split(/[·—(]/)[0],String(e.book_en||'').split(/[·—(]/)[0],(e.variants||[]).join(' '),(e.variants_en||[]).join(' '),e.dynasty==='root'?'':e.dynasty_name,e.dynasty==='root'?'':e.dynasty_name_en,e.town_name,e.town_name_en,e.burial_he,e.burial_en].join(' '));return e._s;}
function searchMatch(e,q){
 var words=searchText(e).split(' ').map(function(w){return w.replace(/^ה(?=[א-ת]{2,})/,'');});
 return norm(q).split(' ').filter(Boolean).every(function(t0){
   var t=t0.replace(/^ה(?=[א-ת]{2,})/,'');
   return words.some(function(w){return t.length<=3?w===t:w.indexOf(t)===0;});
 });
}
function pass(x){
 var e=x.e;
 if(state.edited&&!e.p)return false;
 if(state.dynasty&&e.dynasty!==state.dynasty)return false;
 if(state.town&&e.town!==state.town)return false;
 if(state.q&&!searchMatch(e,state.q))return false;
 return true;
}
function filtered(list){return list.filter(pass).sort(function(a,b){return (b.e.p-a.e.p)||String(a.e.name).localeCompare(String(b.e.name),'he');});}
function activeFilter(){return !!(state.q||state.dynasty||state.town||state.edited);}
function nextOccurrence(month,day){
 var ck=month+'|'+day; if(ck in _next)return _next[ck];
 var found=null;
 for(var i=0;i<dates.length;i++){
   var x=dates[i]; if(x.date<today)continue; var h=x.h;
   if(h.m===month&&h.d===day){found=x.date;break;}
   if(month==='Adar'&&h.m==='Adar II'&&h.d===day){found=x.date;break;}
   if(day===30&&(month==='Cheshvan'||month==='Kislev')&&h.m===month&&h.d===29){
     if(!has30th(h.y,month)){found=x.date;break;}
   }
 }
 _next[ck]=found; return found;
}
function relLink(kind,id,hasEn){
 if(lang==='he')return kind+'/'+id+'.html';
 return hasEn?kind+'/'+id+'.html':'../'+kind+'/'+id+'.html';
}
function card(x){
 var e=x.e, name=(lang==='en'?(e.name_en||e.name):e.name);
 var sub=strip(lang==='en'?(e.sub_en||''):(e.sub||''));
 var book=strip(lang==='en'?(e.book_en||''):(e.book||''));
 var burial=lang==='en'?(e.burial_en||e.burial_he):e.burial_he;
 var dynName=lang==='en'?(e.dynasty_name_en||e.dynasty_name):e.dynasty_name;
 var townName=lang==='en'?(e.town_name_en||e.town_name):e.town_name;
 var nd=nextOccurrence(x.month,x.day);
 var died=e.dateH||'';
 if(lang==='en'){var yr=(e.dateH||'').split(' ').pop();died=x.day+' '+x.month+(yr&&/[א-ת]/.test(yr)?' '+yr:'');}
 var meta=[];
 meta.push(esc(L.died)+' '+esc(died));
 if(burial)meta.push(esc(L.burial)+': '+esc(burial));
 if(nd)meta.push(iso(nd)===iso(today)?esc(L.nextDate)+': '+esc(L.today):esc(L.nextDate)+': '+esc(gregShort(nd)));
 var links=[];
 if(e.dynasty&&dynName)links.push('<a href="'+relLink('dynasty',e.dynasty,e.dynasty_en)+'">'+esc(dynName)+'</a>');
 if(e.town&&townName)links.push('<a href="'+relLink('town',e.town,e.town_en)+'">'+esc(townName)+'</a>');
 return '<article class="yz-card '+(e.p?'edited':'unedited')+'">'
  +'<div class="yz-badge"><b>'+esc(lang==='he'?DH[x.day]:x.day)+'</b><span>'+esc(monthName(x.month))+'</span></div>'
  +'<div class="yz-card-body"><h4><a href="'+relLink('rebbe',e.id,e.en)+'">'+esc(name)+'</a>'
  +(e.p?'':' <span class="unedited-tag">'+esc(L.unedited)+'</span>')+'</h4>'
  +(sub?'<p class="yz-sub">'+esc(sub)+'</p>':'')
  +(book?'<p class="yz-book">'+esc(book)+'</p>':'')
  +'<p class="yz-meta">'+meta.join(' · ')+'</p>'
  +(links.length?'<p class="yz-links">'+links.join(' · ')+'</p>':'')
  +'</div></article>';
}
function daySection(d,heading){
 var h=heb[iso(d)]; if(!h)return '';
 var list=filtered(entriesForDate(d));
 var tag=iso(d)===iso(addDays(today,1))?' <span class="yz-tag">'+esc(L.tomorrow+' — '+L.starts)+'</span>':'';
 var title=heading||(hebDate(h)+' · '+gregDate(d));
 return '<section class="yz-day"><h3>'+esc(title)+tag+'</h3>'
  +(list.length?'<div class="yz-cards">'+list.map(card).join('')+'</div>':'<p class="muted">'+esc(L.none)+'</p>')
  +'</section>';
}
function allEntries(){
 if(_all)return _all;
 var out=[]; Object.keys(idx).forEach(function(k){
   var p=k.split('-');var day=+p[p.length-1];var month=k.slice(0,k.length-String(day).length-1);
   (idx[k]||[]).forEach(function(e){out.push({e:e,month:month,day:day});});
 }); _all=out; return out;
}
function monthHtml(m){
 var html='';
 for(var dd=1;dd<=30;dd++){
   var list=filtered(entriesForAbstract(m,dd)); if(!list.length)continue;
   html+='<section class="yz-day"><h3>'+esc(lang==='he'?DH[dd]+' ב'+MONTH_HE[m]:dd+' '+m)+'</h3><div class="yz-cards">'+list.map(card).join('')+'</div></section>';
 }
 return html;
}
function render(){
 var sel=parseIso(selectedIso), h=heb[selectedIso];
 if(!h){app.querySelector('#yz-main').innerHTML='<p>'+esc(L.fail)+'</p>';return;}
 abstract={month:h.m,day:h.d};
 document.querySelector('#yz-today-line').textContent=L.today+': '+hebDate(heb[iso(today)]||h)+' · '+gregDate(today);
 document.querySelector('#yz-sunset').textContent=L.sunset;
 app.querySelectorAll('[data-nav]').forEach(function(b){var nav=b.getAttribute('data-nav');var on=(nav==='today'&&selectedIso===iso(today))||(nav==='yesterday'&&selectedIso===iso(addDays(today,-1)))||(nav==='tomorrow'&&selectedIso===iso(addDays(today,1)));b.classList.toggle('active',on);});
 /* week strip: selected day through +6 */
 var stripHtml='';
 for(var i=0;i<=6;i++){
   var d=addDays(sel,i), hh=heb[iso(d)]; if(!hh)continue;
   var n=filtered(entriesForDate(d)).length;
   stripHtml+='<button type="button" class="yz-chip'+(iso(d)===selectedIso?' active':'')+(iso(d)===iso(today)?' is-today':'')+'" data-iso="'+iso(d)+'"><span>'+esc(d.toLocaleDateString(lang==='he'?'he-IL':'en-US',{weekday:'short'}))+'</span><b>'+esc(lang==='he'?hh.dh+' '+hh.mh:hh.d+' '+hh.m)+'</b><small>'+n+'</small></button>';
 }
 app.querySelector('#yz-week-strip').innerHTML=stripHtml;
 var filteredAll=filtered(allEntries());
 var monthCounts={},dayCounts={};
 filteredAll.forEach(function(x){
   monthCounts[x.month]=(monthCounts[x.month]||0)+1;
   if(x.month==='Adar')monthCounts['Adar II']=(monthCounts['Adar II']||0)+1;
   if(x.month===h.m)dayCounts[x.day]=(dayCounts[x.day]||0)+1;
   if(h.m==='Adar II'&&x.month==='Adar')dayCounts[x.day]=(dayCounts[x.day]||0)+1;
 });
 app.querySelector('#yz-month-chips').innerHTML=MONTHS.map(function(m){
   return '<button type="button" class="yz-chip'+(m===h.m?' active':'')+'" data-month="'+esc(m)+'"><b>'+esc(monthName(m))+'</b><small>'+(monthCounts[m]||0)+'</small></button>';
 }).join('');
 var grid='';
 for(var dd2=1;dd2<=30;dd2++){
   var nn=dayCounts[dd2]||0;
   grid+='<button type="button" class="yz-daybtn'+(dd2===h.d?' active':'')+'" data-day="'+dd2+'" aria-label="'+esc(monthName(h.m)+' '+dd2)+'"><b>'+esc(lang==='he'?DH[dd2]:dd2)+'</b>'+(nn?'<small>'+nn+'</small>':'<small class="yz-zero">0</small>')+'</button>';
 }
 app.querySelector('#yz-day-grid').innerHTML=grid;
 var main='';
 if(activeFilter()){
   var res=filtered(allEntries()).sort(function(a,b){
     return (b.e.p-a.e.p)||(MONTHS.indexOf(a.month)-MONTHS.indexOf(b.month))||(a.day-b.day);
   });
   main='<section class="yz-day"><h3>'+esc(L.results)+' ('+res.length+')</h3>'
     +(res.length?'<div class="yz-cards">'+res.map(card).join('')+'</div>':'<p class="muted">'+esc(L.none)+'</p>')+'</section>';
 }else{
   main=daySection(sel);
   main+='<h2 class="yz-h2">'+esc(L.week)+'</h2>';
   for(var j=1;j<=7;j++)main+=daySection(addDays(sel,j));
   main+='<h2 class="yz-h2">'+esc(L.year)+'</h2>';
   MONTHS.forEach(function(m){
     var n=monthCounts[m]||0; if(!n)return;
     main+='<details class="yz-month" data-month="'+esc(m)+'"'+''+'><summary>'+esc(monthName(m))+' <span class="muted">('+n+')</span></summary><div class="yz-month-body">'+''+'</div></details>';
   });
 }
 app.querySelector('#yz-main').innerHTML=main;
 var total=filteredAll.length;
 app.querySelector('#yz-count').textContent=total+' / '+allEntries().length+' '+L.count;
 try{history.replaceState(null,'','#'+slug(h.m,h.d));}catch(e){}
}
function setSelected(d){selectedIso=iso(d);render();}
function scrollToResults(smooth){
 /* Always bring results into view on search/filter/calendar clicks:
    the panel is tall enough that filtered results otherwise sit
    below the fold with no visible change. #yz-main carries a
    scroll-margin-top (style.css) sized to the sticky header plus
    the filter row, so the search box stays on screen above the
    results while typing. Instant for keystrokes (smooth scrolling
    fights typing), smooth for discrete clicks/changes. */
 requestAnimationFrame(function(){
   var m=app.querySelector('#yz-main');
   if(m)m.scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});
 });
}
function renderFiltered(smooth){render();scrollToResults(smooth);}
function gotoAbstract(m,d){
 var nd=nextOccurrence(m,d);
 if(nd){setSelected(nd);return;}
 /* No occurrence in map range (e.g. Adar I in plain years): show abstract
    by jumping to nearest same-month date and rendering that month. */
 var found=dates.filter(function(x){return x.date>=today&&(x.h.m===m||(m==='Adar'&&x.h.m==='Adar II'));})[0];
 if(found)setSelected(found.date);
}
function buildFilters(){
 var dyn={},town={};
 allEntries().forEach(function(x){
   if(x.e.dynasty)dyn[x.e.dynasty]={name:(lang==='en'?(x.e.dynasty_name_en||x.e.dynasty_name):x.e.dynasty_name),n:(dyn[x.e.dynasty]?dyn[x.e.dynasty].n:0)+1};
   if(x.e.town)town[x.e.town]={name:(lang==='en'?(x.e.town_name_en||x.e.town_name):x.e.town_name),n:(town[x.e.town]?town[x.e.town].n:0)+1};
 });
 function opts(obj,label){
   return '<option value="">'+esc(label)+'</option>'+Object.keys(obj).sort(function(a,b){return String(obj[a].name).localeCompare(String(obj[b].name),lang==='he'?'he':'en');}).map(function(k){
     return '<option value="'+esc(k)+'">'+esc(obj[k].name||k)+' ('+obj[k].n+')</option>';
   }).join('');
 }
 app.querySelector('#yz-dynasty').innerHTML=opts(dyn,L.allDyn);
 app.querySelector('#yz-town').innerHTML=opts(town,L.allTown);
}
app.innerHTML=
 '<div class="yz-controls">'
 +'<div class="yz-navrow">'
 +'<button type="button" data-nav="prev">‹ '+esc(L.prev)+'</button>'
 +'<button type="button" data-nav="yesterday">'+esc(L.yesterday)+'</button>'
 +'<button type="button" data-nav="today" class="active">'+esc(L.today)+'</button>'
 +'<button type="button" data-nav="tomorrow">'+esc(L.tomorrow)+'</button>'
 +'<button type="button" data-nav="next">'+esc(L.next)+' ›</button>'
 +'</div>'
 +'<div id="yz-week-strip" class="yz-strip" aria-label="week"></div>'
 +'<div id="yz-month-chips" class="yz-strip" aria-label="months"></div>'
 +'<div id="yz-day-grid" class="yz-grid" aria-label="days"></div>'
 +'<div class="yz-filters">'
 +'<input id="yz-q" type="search" placeholder="'+esc(L.search)+'" aria-label="'+esc(L.search)+'">'
 +'<select id="yz-dynasty" aria-label="'+esc(L.dynasty)+'"></select>'
 +'<select id="yz-town" aria-label="'+esc(L.town)+'"></select>'
 +'<label class="yz-check"><input id="yz-edited" type="checkbox"> '+esc(L.editedOnly)+'</label>'
 +'<button type="button" id="yz-clear">'+esc(L.clear)+'</button>'
 +'<span id="yz-count" class="muted"></span>'
 +'</div></div>'
 +'<div id="yz-main"><p class="muted">'+esc(L.loading)+'</p></div>';
app.addEventListener('click',function(ev){
 var b=ev.target.closest?ev.target.closest('button'):null; if(!b)return;
 if(b.getAttribute('data-nav')){
   var nav=b.getAttribute('data-nav'), sel=parseIso(selectedIso);
   if(nav==='prev')setSelected(addDays(sel,-1));
   else if(nav==='next')setSelected(addDays(sel,1));
   else if(nav==='yesterday')setSelected(addDays(today,-1));
   else if(nav==='today')setSelected(today);
   else if(nav==='tomorrow')setSelected(addDays(today,1));
 }else if(b.getAttribute('data-iso'))setSelected(parseIso(b.getAttribute('data-iso')));
 else if(b.getAttribute('data-month')){gotoAbstract(b.getAttribute('data-month'),abstract?abstract.day:1);scrollToResults(true);}
 else if(b.getAttribute('data-day')){gotoAbstract(abstract?abstract.month:'Tevet',+b.getAttribute('data-day'));scrollToResults(true);}
 else if(b.id==='yz-clear'){
   state={q:'',dynasty:'',town:'',edited:false};
   app.querySelector('#yz-q').value='';app.querySelector('#yz-dynasty').value='';
   app.querySelector('#yz-town').value='';app.querySelector('#yz-edited').checked=false;render();scrollToResults(true);
 }
});
app.addEventListener('toggle',function(ev){
 var det=ev.target;
 if(det.classList&&det.classList.contains('yz-month')&&det.open){
   var body=det.querySelector('.yz-month-body');
   if(body&&!body.innerHTML)body.innerHTML=monthHtml(det.getAttribute('data-month'));
 }
},true);
app.addEventListener('input',function(ev){
 if(ev.target.id==='yz-q'){state.q=ev.target.value;renderFiltered(false);}
});
app.addEventListener('change',function(ev){
 if(ev.target.id==='yz-dynasty'){state.dynasty=ev.target.value;renderFiltered(true);}
 if(ev.target.id==='yz-town'){state.town=ev.target.value;renderFiltered(true);}
 if(ev.target.id==='yz-edited'){state.edited=ev.target.checked;renderFiltered(true);}
});
Promise.all([
 fetch(assets+'hebcal.json').then(function(r){return r.json();}),
 fetch(assets+'yahrtzeit.json').then(function(r){return r.json();})
]).then(function(pair){
 heb=pair[0];idx=pair[1];
 dates=Object.keys(heb).sort().map(function(k){return {iso:k,date:parseIso(k),h:heb[k]};});
 buildFilters();
 var m=/^#([a-z-]+)-(\d{1,2})$/.exec(location.hash||'');
 if(m){
   var month=MONTHS.filter(function(x){return slug(x,1).replace(/-1$/,'')===m[1];})[0];
   if(month){var nd=nextOccurrence(month,+m[2]);if(nd)selectedIso=iso(nd);}
 }
 render();
}).catch(function(){app.querySelector('#yz-main').innerHTML='<p>'+esc(L.fail)+'</p>';});
})();
