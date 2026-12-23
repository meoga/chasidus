(function(){
'use strict';
var s = document.currentScript;
var assets = (s && s.getAttribute('data-assets')) || 'assets/';
var root = assets.replace(/assets\/$/, '');
var canHover = window.matchMedia &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;
var data = null, loading = null, pop = null, current = null;
var showTimer = null, hideTimer = null;
var KEY_RE = /\/(en\/rebbe|en\/dynasty|en\/topic|rebbe|dynasty|town|shul|topic)\/([^\/]+)\.html$/;

function keyOf(a){
  var m;
  try { m = new URL(a.href).pathname.match(KEY_RE); } catch(e){ return null; }
  return m ? m[1] + '/' + m[2] + '.html' : null;
}
function eligible(a){
  if(!a || !a.closest) return null;
  if(!a.closest('.art, .yz-card')) return null;
  if(a.closest('.tree, .rlist, .relations, .notes, .toc, .linkchips, sup.fn'))
    return null;
  var k = keyOf(a);
  if(!k) return null;
  /* Language isolation: no Hebrew preview card on an English page
     (or the reverse) for a Hebrew-only target. */
  var enPage = document.documentElement.lang === 'en';
  if(enPage !== (k.indexOf('en/') === 0)) return null;
  var here = location.pathname.match(KEY_RE);
  if(here && here[1] + '/' + here[2] + '.html' === k) return null;
  return k;
}
function load(){
  if(data) return Promise.resolve(data);
  if(!loading){
    loading = fetch(assets + 'previews.json')
      .then(function(r){ return r.json(); })
      .then(function(d){ data = d; return d; })
      .catch(function(){ loading = null; return null; });
  }
  return loading;
}
function clearTimers(){
  if(showTimer){ clearTimeout(showTimer); showTimer = null; }
  if(hideTimer){ clearTimeout(hideTimer); hideTimer = null; }
}
function close(){
  if(pop){ pop.remove(); pop = null; }
  current = null;
  clearTimers();
}
function show(a, entry){
  close();
  current = a;
  pop = document.createElement('div');
  pop.className = 'link-pop';
  pop.setAttribute('role', 'tooltip');
  if(entry.img){
    var img = document.createElement('img');
    img.className = 'link-pop-img';
    img.alt = '';
    img.src = /^https?:/.test(entry.img) ? entry.img : root + entry.img;
    pop.appendChild(img);
  }
  var body = document.createElement('div');
  body.className = 'link-pop-body';
  var title = document.createElement('div');
  title.className = 'link-pop-title';
  title.textContent = entry.title || '';
  body.appendChild(title);
  if(entry.sub){
    var sub = document.createElement('div');
    sub.className = 'link-pop-sub';
    sub.textContent = entry.sub;
    body.appendChild(sub);
  }
  if(entry.text){
    var text = document.createElement('p');
    text.className = 'link-pop-text';
    text.textContent = entry.text;
    body.appendChild(text);
  }
  pop.appendChild(body);
  document.body.appendChild(pop);
  var r = a.getBoundingClientRect();
  var w = pop.offsetWidth, h = pop.offsetHeight;
  var rtl = document.documentElement.dir === 'rtl';
  var left = rtl ? r.right - w : r.left;
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
  var top = r.bottom + 8;
  if(top + h > window.innerHeight - 8 && r.top - h - 8 > 8)
    top = r.top - h - 8;
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}
function request(a, delay){
  var k = eligible(a);
  if(!k) return;
  clearTimers();
  showTimer = setTimeout(function(){
    load().then(function(d){
      if(d && d[k] && (current === a || document.activeElement === a ||
          a.matches(':hover')))
        show(a, d[k]);
    });
  }, delay);
  current = a;
}
if(canHover){
  document.addEventListener('mouseover', function(e){
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if(!a || a === current) return;
    if(eligible(a)) request(a, 350);
  });
  document.addEventListener('mouseout', function(e){
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if(a && a === current && !(e.relatedTarget && a.contains(e.relatedTarget))){
      clearTimers();
      hideTimer = setTimeout(close, 150);
    }
  });
}
document.addEventListener('focusin', function(e){
  var a = e.target.closest ? e.target.closest('a[href]') : null;
  if(!a) return;
  try { if(!a.matches(':focus-visible')) return; } catch(err){}
  if(eligible(a)) request(a, 0);
});
document.addEventListener('focusout', function(e){
  if(current && e.target === current) close();
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape') close();
});
window.addEventListener('scroll', close, {passive: true});
window.addEventListener('resize', close);
document.addEventListener('click', close);
})();
