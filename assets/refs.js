(function(){
'use strict';
/* Reference popups (Dec 2026): Grokipedia's card, copied from its own
   pages — number badge, note text, domain of the first external link,
   footer "Go to reference ↓" / "Opens in new tab". Hover or tap a footnote
   number to read its note in place. Clicking a number still jumps to the
   note list, as before. Works on Hebrew (RTL) and English (LTR) pages;
   no-ops on pages without footnote markers. */
var HE = document.documentElement.lang === 'he';
var pop = null, current = null, showTimer = null, hideTimer = null;

function clearTimers(){
  if(showTimer){ clearTimeout(showTimer); showTimer = null; }
  if(hideTimer){ clearTimeout(hideTimer); hideTimer = null; }
}
function close(){
  if(pop){ pop.remove(); pop = null; }
  current = null;
  clearTimers();
}
function noteNum(a){
  var m = (a.getAttribute('href') || '').match(/^#note-(\d+)$/);
  return m ? m[1] : null;
}
function build(a, n){
  var li = document.getElementById('note-' + n);
  if(!li){ return null; }
  var el = document.createElement('div');
  el.className = 'ref-pop';
  el.setAttribute('role', 'dialog');
  el.dir = document.documentElement.dir || 'ltr';
  var top = document.createElement('div');
  top.className = 'ref-pop-top';
  var badge = document.createElement('span');
  badge.className = 'ref-pop-badge';
  badge.textContent = n;
  top.appendChild(badge);
  var text = document.createElement('div');
  text.className = 'ref-pop-text';
  var body = document.createElement('div');
  body.className = 'ref-pop-body';
  body.innerHTML = li.innerHTML;
  /* Links inside the popup open in a new tab, as the footer says. */
  var links = body.querySelectorAll('a[href^="http"]');
  for(var i = 0; i < links.length; i++){
    links[i].setAttribute('target', '_blank');
    links[i].setAttribute('rel', 'noopener');
  }
  text.appendChild(body);
  /* Domain of the note's first external link, Grokipedia-style. */
  var domain = null;
  if(links.length){
    try{ domain = new URL(links[0].getAttribute('href'), document.baseURI).hostname.replace(/^www\./, ''); }catch(e){ domain = null; }
  }
  if(domain){
    var dom = document.createElement('div');
    dom.className = 'ref-pop-domain';
    dom.textContent = domain;
    text.appendChild(dom);
  }
  top.appendChild(text);
  el.appendChild(top);
  var foot = document.createElement('div');
  foot.className = 'ref-pop-foot';
  var go = document.createElement('a');
  go.className = 'ref-pop-go';
  go.href = '#note-' + n;
  go.textContent = HE ? 'עבור להערה \u2193' : 'Go to reference \u2193';
  go.addEventListener('click', close);
  foot.appendChild(go);
  if(domain){
    var nt = document.createElement('span');
    nt.className = 'ref-pop-newtab';
    nt.textContent = HE ? 'נפתח בכרטיסייה חדשה' : 'Opens in new tab';
    foot.appendChild(nt);
  }
  el.appendChild(foot);
  return el;
}
function place(a){
  var r = a.getBoundingClientRect();
  var pw = pop.offsetWidth, ph = pop.offsetHeight;
  var left = r.left + (r.width / 2) - (pw / 2);
  left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
  var top = r.bottom + 8;
  if(top + ph > window.innerHeight - 8){ top = Math.max(8, r.top - ph - 8); }
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}
function show(a){
  clearTimers();
  var n = noteNum(a);
  if(!n){ return; }
  if(current === a && pop){ return; }
  close();
  pop = build(a, n);
  if(!pop){ return; }
  document.body.appendChild(pop);
  place(a);
  current = a;
}
function showSoon(a){
  clearTimers();
  showTimer = setTimeout(function(){ show(a); }, 200);
}
function hideSoon(){
  clearTimers();
  hideTimer = setTimeout(close, 150);
}
function isFnLink(t){
  return (t && t.closest) ? t.closest('sup.fn a') : null;
}
if(!document.querySelector('sup.fn a')){ return; }
document.addEventListener('mouseover', function(e){
  var a = isFnLink(e.target);
  if(a){ showSoon(a); return; }
  if(pop && pop.contains(e.target)){ clearTimers(); }
});
document.addEventListener('mouseout', function(e){
  if(isFnLink(e.target)){ hideSoon(); return; }
  if(pop && pop.contains(e.target) && !pop.contains(e.relatedTarget)){ hideSoon(); }
});
document.addEventListener('focusin', function(e){
  var a = isFnLink(e.target);
  if(a){ show(a); }
});
document.addEventListener('focusout', function(e){
  if(isFnLink(e.target)){ hideSoon(); }
});
document.addEventListener('click', function(e){
  var a = isFnLink(e.target);
  if(a){
    /* Popup already open for this number: let the click jump to the note.
       Otherwise (first tap on touch): open the popup instead of jumping. */
    if(current === a && pop){ close(); return; }
    e.preventDefault();
    show(a);
    return;
  }
  if(pop && !pop.contains(e.target)){ close(); }
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){ close(); }
});
window.addEventListener('scroll', close, true);
window.addEventListener('resize', close);
})();
