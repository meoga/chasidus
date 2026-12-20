(function(){
'use strict';
/* Chasidus site UI: SVG theme toggle, favicon injection, picture lightbox,
   contents sidebar, '/' search shortcut, and instant filter bar for long lists. */

/* --- favicon: inject assets/favicon.svg on every page --- */
(function injectFavicon(){
  if(document.querySelector('link[rel="icon"]')){ return; }
  var css = document.querySelector('link[href*="assets/style.css"]');
  var prefix = 'assets/';
  if(css){
    var href = css.getAttribute('href') || '';
    var idx = href.indexOf('assets/');
    if(idx !== -1){ prefix = href.slice(0, idx + 7); }
  }
  var link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  link.href = prefix + 'favicon.svg';
  document.head.appendChild(link);
})();

var MOON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
var SUN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

/* --- theme: light is the default; the saved choice wins --- */
var root = document.documentElement;
var toggle = document.getElementById('themeToggle');
function applyTheme(t){
  root.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
  if(toggle){ toggle.innerHTML = (t === 'dark') ? SUN_SVG : MOON_SVG; }
}
var saved = null;
try{ saved = localStorage.getItem('chasidus-theme'); }catch(e){}
applyTheme(saved === 'dark' ? 'dark' : 'light');
if(toggle){
  toggle.addEventListener('click', function(){
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try{ localStorage.setItem('chasidus-theme', next); }catch(e){}
    applyTheme(next);
  });
}

/* --- keyboard shortcut: press '/' to focus search --- */
document.addEventListener('keydown', function(e){
  if(e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey){ return; }
  var tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
  if(tag === 'input' || tag === 'textarea' || tag === 'select'){ return; }
  var input = document.querySelector('.home-head .searchbar input, .topbar .searchbar input, #q');
  if(input){
    e.preventDefault();
    input.focus();
  }
});

/* --- lightbox: click any figure picture to see it larger --- */
var box = null;
function onKey(e){ if(e.key === 'Escape'){ closeBox(); } }
function closeBox(){
  if(box){ box.remove(); box = null; document.removeEventListener('keydown', onKey); }
}
document.addEventListener('click', function(e){
  var img = (e.target && e.target.closest) ? e.target.closest('figure img') : null;
  if(!img){ return; }
  e.preventDefault();
  closeBox();
  box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'תמונה מוגדלת');
  var big = document.createElement('img');
  big.src = img.currentSrc || img.src;
  big.alt = img.alt || '';
  box.appendChild(big);
  var fig = img.closest('figure');
  var cap = fig ? fig.querySelector('figcaption') : null;
  if(cap && cap.textContent.trim()){
    var c = document.createElement('div');
    c.className = 'lb-cap';
    c.textContent = cap.textContent.trim();
    box.appendChild(c);
  }
  var x = document.createElement('button');
  x.className = 'lb-close';
  x.type = 'button';
  x.setAttribute('aria-label', 'סגירה');
  x.textContent = '\u00d7';
  box.appendChild(x);
  box.addEventListener('click', closeBox);
  document.body.appendChild(box);
  document.addEventListener('keydown', onKey);
});

/* --- contents sidebar: highlight the section currently in view --- */
/* Rebbe pages ship <nav class="toc">; unify with the topic/town
   <details class="toc"> at runtime (Grokipedia-style Contents) so
   narrow screens get a collapsible TOC instead of none at all. */
var tocNav = document.querySelector('nav.toc');
if(tocNav){
  var det = document.createElement('details');
  det.className = 'toc';
  det.setAttribute('open', '');
  if(tocNav.getAttribute('aria-label')){
    det.setAttribute('aria-label', tocNav.getAttribute('aria-label'));
  }
  var tocTitle = tocNav.querySelector('.toc-title');
  var sum = document.createElement('summary');
  sum.className = 'toc-title';
  sum.textContent = tocTitle ? tocTitle.textContent : 'תוכן';
  det.appendChild(sum);
  var tocList = tocNav.querySelector('ul');
  if(tocList){ det.appendChild(tocList); }
  tocNav.parentNode.replaceChild(det, tocNav);
}
var toc = document.querySelector('.toc');
if(toc && window.innerWidth <= 900){ toc.removeAttribute('open'); }
if(toc && 'IntersectionObserver' in window){
  var links = {};
  toc.querySelectorAll('a[href^="#sec-"]').forEach(function(a){
    links[a.getAttribute('href').slice(1)] = a;
  });
  var heads = Object.keys(links).map(function(id){
    return document.getElementById(id);
  }).filter(function(h){ return !!h; });
  var current = null;
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){
        var id = en.target.id;
        if(current){ current.classList.remove('active'); }
        current = links[id];
        if(current){ current.classList.add('active'); }
      }
    });
  }, {rootMargin: '-15% 0px -70% 0px'});
  heads.forEach(function(h){ obs.observe(h); });
}

/* --- directory quick filter for long lists (rebbes, towns, timeline) --- */
function norm(s){
  return (s || '').toLowerCase()
    .replace(/[\u05f3\u2018\u2019`]/g, "'")
    .replace(/[\u05f4\u201c\u201d]/g, '"');
}
function attachDirFilter(container, itemSelector){
  var items = Array.prototype.slice.call(container.querySelectorAll(itemSelector));
  if(items.length < 30){ return; }
  var isEn = (typeof window.chsLang === 'function' && window.chsLang() === 'en');
  var bar = document.createElement('div');
  bar.className = 'dir-filter';
  var inp = document.createElement('input');
  inp.type = 'search';
  inp.placeholder = isEn ? 'Filter this list...' : 'סינון מהיר ברשימה (שם, עיר, שנה)...';
  var cnt = document.createElement('span');
  cnt.className = 'dir-count';
  cnt.textContent = items.length + ' / ' + items.length;
  bar.appendChild(inp);
  bar.appendChild(cnt);
  container.parentNode.insertBefore(bar, container);
  inp.addEventListener('input', function(){
    var q = norm(inp.value).trim();
    var shown = 0;
    items.forEach(function(el){
      var match = !q || norm(el.textContent).indexOf(q) !== -1;
      el.style.display = match ? '' : 'none';
      if(match){ shown++; }
    });
    cnt.textContent = shown + ' / ' + items.length;
  });
}

function initDirEnhancements(){
  var rlist = document.querySelector('.rlist');
  if(rlist && !document.getElementById('results')){
    attachDirFilter(rlist, '.rrow');
  }
  var tlFirst = document.querySelector('.tl-row');
  if(tlFirst && tlFirst.parentNode){
    attachDirFilter(tlFirst.parentNode, '.tl-row');
  }
  if(location.pathname.indexOf('dynasties') !== -1){
    document.querySelectorAll('.dyn > p').forEach(function(p){
      if((p.textContent || '').length > 220){
        p.classList.add('dyn-excerpt');
      }
    });
  }
}
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', initDirEnhancements);
} else {
  initDirEnhancements();
}

/* --- print / PDF options (Motti, 2026-12-17): clicking הדפס / PDF
   opens a small popover — notes / selected bibliography / images,
   defaults on, remembered in localStorage — then Print applies body
   classes the @media print rules honor. Footer gains the print date. --- */
(function printPdf(){
  var btn = document.querySelector('.print-btn');
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var foot = document.querySelector('.print-footer');
  if(foot){
    var d = new Date().toLocaleDateString(en ? 'en-GB' : 'he-IL');
    foot.textContent += en ? ' · Printed ' + d : ' · הודפס ' + d;
  }
  if(!btn) return;
  btn.textContent = en ? 'Print / PDF' : 'הדפס / PDF';
  btn.title = en ? 'Print options, or save as PDF from the print dialog'
                 : 'אפשרויות הדפסה, או שמירה כ־PDF מתוך חלון ההדפסה';
  btn.removeAttribute('onclick');
  var KEY = 'chs-print-opts';
  var opts = {notes:true, biblio:true, images:true, footnotes:true, facts:true,
              pageSize:'letter'};
  try{
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for(var k in opts) if(typeof saved[k] === 'boolean') opts[k] = saved[k];
    if(['letter','A4','statement','booklet'].indexOf(saved.pageSize) >= 0)
      opts.pageSize = saved.pageSize;
  }catch(e){}
  /* Statement = half-Letter 5.5x8.5in; booklet lays out Statement
     pages, then imposes them 2-up on Letter landscape sheets for
     folding (Motti, 2026-12-20). No CSS 'statement' keyword, so
     explicit dimensions. */
  var PAGE_SIZES = {letter:'letter', A4:'A4',
                    statement:'5.5in 8.5in', booklet:'5.5in 8.5in'};
  function smallPage(){ return opts.pageSize === 'statement' ||
                               opts.pageSize === 'booklet'; }
  var pop = null;
  var footBuilt = false;
  function buildFootnotes(){
    if(footBuilt) return; footBuilt = true;
    document.querySelectorAll('sup.fn a[href^="#note-"]').forEach(function(a){
      var li = document.getElementById(a.getAttribute('href').slice(1));
      var sup = a.closest('sup.fn');
      if(!li || !sup) return;
      var span = document.createElement('span');
      span.className = 'fn-foot';
      var clone = li.cloneNode(true);
      clone.querySelectorAll('.backref').forEach(function(b){ b.remove(); });
      span.innerHTML = clone.innerHTML;
      sup.parentNode.insertBefore(span, sup.nextSibling);
    });
  }
  function apply(){
    /* Footnotes are a sub-selection of notes (Motti, 2026-12-20):
       notes off means footnotes off. */
    if(!opts.notes) opts.footnotes = false;
    if(opts.footnotes && opts.notes) buildFootnotes();
    document.body.classList.toggle('print-no-notes', !opts.notes);
    document.body.classList.toggle('print-no-biblio', !opts.biblio);
    document.body.classList.toggle('print-no-images', !opts.images);
    document.body.classList.toggle('print-no-facts', !opts.facts);
    document.body.classList.toggle('print-footnotes', !!opts.footnotes && opts.notes);
    /* Page size applies only to the Paged.js footnotes preview
       (Motti, 2026-12-20): plain browser print must not get an
       injected @page size -- the browser dialog controls paper. */
    var ps = document.getElementById('chs-print-pagesize');
    if(ps) ps.remove();
    try{ localStorage.setItem(KEY, JSON.stringify(opts)); }catch(e){}
  }
  function close(){
    if(pop){ pop.remove(); pop = null;
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', escKey, true); }
  }
  function outside(e){ if(pop && !pop.contains(e.target) && e.target !== btn) close(); }
  function escKey(e){ if(e.key === 'Escape') close(); }

  /* Paged.js preview (Motti, 2026-12-17): true footnotes at page
     bottom in the browser. Vendored MIT build, lazy-loaded only here.
     RTL note: Paged.js pagination breaks under dir=rtl on <html>
     (verified headless: 1 page), so the preview iframe shell is
     dir=ltr and the article root carries dir=rtl. */
  function assetBase(){
    var s = document.querySelector('script[src*="assets/ui.js"]');
    return s ? s.src.replace(/ui\.js.*$/, '') : 'assets/';
  }
  /* Booklet imposition: reorder the Statement pages Paged.js produced
     into Letter-landscape sheets, 2-up, saddle-stitch order, padded
     with blanks to a multiple of 4. Hebrew binds on the right, so the
     first page sits on the right half of the outside sheet; English
     mirrors. Print double-sided, flip on short edge, fold in half. */
  function imposeBooklet(doc){
    var pages = Array.prototype.slice.call(
      doc.querySelectorAll('.pagedjs_page'));
    if(!pages.length) return 0;
    var total = Math.ceil(pages.length / 4) * 4;
    /* Freeze page numbers as text: margin-box counters renumber in
       DOM order once pages move into sheets. */
    pages.forEach(function(p, i){
      var mc = p.querySelector(
        '.pagedjs_margin-bottom-center .pagedjs_margin-content');
      if(mc) mc.textContent = (i + 1) + ' / ' + pages.length;
    });
    function pageAt(n){ /* 1-based; blank past the end */
      if(n <= pages.length) return pages[n - 1];
      var blank = doc.createElement('div');
      blank.className = 'pagedjs_page booklet-blank';
      return blank;
    }
    var wrap = doc.createElement('div');
    wrap.className = 'booklet-sheets';
    var sheets = 0;
    for(var i = 0; i < total / 4; i++){
      var a = 2 * i + 1, b = total - 2 * i;      /* outside: a | b */
      var c = b - 1, d = a + 1;                  /* inside:  d | c */
      /* Outside sheet, both languages: back cover left, page a right.
         Inside sheet: English reads left-to-right (d left, c right);
         Hebrew right-to-left (d right, c left). */
      [[b, a], en ? [d, c] : [c, d]].forEach(function(halves){
        var sheet = doc.createElement('div');
        sheet.className = 'booklet-sheet';
        halves.forEach(function(n){ sheet.appendChild(pageAt(n)); });
        wrap.appendChild(sheet); sheets++;
      });
    }
    doc.body.innerHTML = '';
    doc.body.appendChild(wrap);
    var st = doc.createElement('style');
    st.textContent =
      '.booklet-sheet{display:flex;width:11in;height:8.5in;' +
      'margin:12px auto;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.35)}' +
      '.booklet-sheet .pagedjs_page{margin:0;box-shadow:none;flex:none}' +
      '.booklet-sheet .pagedjs_margin-bottom-center ' +
      '.pagedjs_margin-content::after{content:none!important}' +
      '@media print{.booklet-sheet{margin:0;box-shadow:none;' +
      'page-break-after:always}}';
    doc.head.appendChild(st);
    return sheets;
  }
  function pagedPreview(){
    buildFootnotes();
    var art = document.querySelector('article.art');
    if(!art){ window.print(); return; }
    var root = document.createElement('div');
    root.className = 'paged-root print-footnotes' +
      (opts.biblio ? '' : ' print-no-biblio') +
      (opts.images ? '' : ' print-no-images') +
      (opts.facts ? '' : ' print-no-facts');
    root.setAttribute('dir', en ? 'ltr' : 'rtl');
    root.appendChild(art.cloneNode(true));
    var foot = document.querySelector('.print-footer');
    if(foot) root.appendChild(foot.cloneNode(true));
    var overlay = document.createElement('div');
    overlay.className = 'paged-overlay';
    var bar = document.createElement('div');
    bar.className = 'paged-bar';
    var printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.textContent = en ? 'Print / PDF' : 'הדפס / PDF';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : 'סגירה';
    var status = document.createElement('span');
    status.textContent = en ? 'Preparing pages…' : 'מכין עמודים…';
    bar.appendChild(printBtn); bar.appendChild(closeBtn); bar.appendChild(status);
    var iframe = document.createElement('iframe');
    iframe.className = 'paged-frame';
    overlay.appendChild(bar); overlay.appendChild(iframe);
    document.body.appendChild(overlay);
    closeBtn.addEventListener('click', function(){ overlay.remove(); });
    printBtn.addEventListener('click', function(){
      iframe.contentWindow.focus(); iframe.contentWindow.print();
    });
    var doc = iframe.contentDocument;
    doc.open();
    doc.write('<!DOCTYPE html><html dir="ltr" lang="' + (en ? 'en' : 'he') +
      '"><head><meta charset="utf-8">' +
      /* Same fonts as the page itself; without these the preview fell
         back to default fonts (Motti, 2026-12-17). */
      '<link rel="preconnect" href="https://fonts.googleapis.com">' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=David+Libre:wght@500;700&family=Heebo:wght@400;500;600;700;800&family=Rubik:wght@500;700;900&display=swap" rel="stylesheet">' +
      '<style>' +
      'body{background:#888;margin:0}.pagedjs_page{background:#fff;margin:12px auto;box-shadow:0 2px 12px rgba(0,0,0,.35)}' +
      '@media print{body{background:#fff}.pagedjs_page{margin:0;box-shadow:none}' +
      '@page{size:' + (opts.pageSize === 'booklet' ? 'letter landscape'
                        : PAGE_SIZES[opts.pageSize]) + ';margin:0}}' +
      '</style></head><body></body></html>');
    doc.close();
    iframe.contentWindow.PagedConfig = {auto:false};
    var base = assetBase();
    var script = doc.createElement('script');
    script.src = base + 'paged.polyfill.js';
    script.onload = function(){
      Promise.all([
        fetch(base + 'style.css').then(function(r){ return r.text(); }),
        fetch(base + 'print-paged.css').then(function(r){ return r.text(); }),
        /* Paginate with the real fonts loaded, not fallback metrics. */
        doc.fonts ? doc.fonts.ready : Promise.resolve()
      ]).then(function(texts){
        var mk = function(t){
          return iframe.contentWindow.URL.createObjectURL(
            new iframe.contentWindow.Blob([t], {type:'text/css'}));
        };
        var css = texts[0].replace(/@import[^;]+;/g, '');
        var pagedCss = texts[1].replace(/size:\s*[^;]+;/,
                                        'size:' + PAGE_SIZES[opts.pageSize] + ';');
        if(smallPage())
          pagedCss = pagedCss.replace(/margin:\s*20mm 18mm 18mm;/,
                                      'margin:14mm 12mm 12mm;');
        var prev = new iframe.contentWindow.Paged.Previewer();
        return prev.preview(root.outerHTML, [mk(css), mk(pagedCss)], doc.body);
      }).then(function(flow){
        var sheets = opts.pageSize === 'booklet' ? imposeBooklet(doc) : 0;
        status.textContent = en
          ? flow.pages.length + ' pages' +
            (sheets ? ' · ' + sheets + ' booklet sheets (print double-sided, flip on short edge)' : '')
          : flow.pages.length + ' עמודים' +
            (sheets ? ' · ' + sheets + ' דפי חוברת (הדפסה דו־צדדית, היפוך על הצלע הקצרה)' : '');
      }).catch(function(){
        status.textContent = en ? 'Preview failed — printing endnotes instead'
                                : 'התצוגה נכשלה — מדפיס הערות בסוף';
        overlay.remove(); window.print();
      });
    };
    script.onerror = function(){ overlay.remove(); window.print(); };
    doc.head.appendChild(script);
  }
  btn.addEventListener('click', function(){
    if(pop){ close(); return; }
    pop = document.createElement('div');
    pop.className = 'print-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', en ? 'Print options' : 'אפשרויות הדפסה');
    var rows = [
      ['notes',  en ? 'Notes' : 'הערות'],
      ['footnotes', en ? 'Footnotes at page bottom' : 'הערות בתחתית העמוד'],
      ['biblio', en ? 'Selected bibliography' : 'מקורות נבחרים'],
      ['images', en ? 'Images' : 'תמונות'],
      ['facts', en ? 'Facts box' : 'תיבת עובדות']
    ];
    var sizeLab = null;
    var cbs = {};
    function syncSizeRow(){
      /* Size only with notes+footnotes (Paged.js preview); footnotes
         row disabled+unchecked while notes are off. */
      if(cbs.footnotes){
        cbs.footnotes.disabled = !opts.notes;
        cbs.footnotes.checked = !!opts.footnotes;
        cbs.footnotes.closest('label').classList.toggle(
          'print-pop-disabled', !opts.notes);
      }
      if(sizeLab) sizeLab.style.display =
        (opts.notes && opts.footnotes) ? '' : 'none';
    }
    rows.forEach(function(r){
      var lab = document.createElement('label');
      lab.className = 'print-pop-row' +
        (r[0] === 'footnotes' ? ' print-pop-sub' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = opts[r[0]];
      cbs[r[0]] = cb;
      cb.addEventListener('change', function(){
        opts[r[0]] = cb.checked; apply(); syncSizeRow(); });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(' ' + r[1]));
      pop.appendChild(lab);
    });
    sizeLab = document.createElement('label');
    sizeLab.className = 'print-pop-row print-pop-sub';
    sizeLab.appendChild(document.createTextNode(
      (en ? 'Page size' : 'גודל עמוד') + ' '));
    var sizeSel = document.createElement('select');
    sizeSel.className = 'print-pop-size';
    [['letter','Letter (8.5×11″)'],['A4','A4'],
     ['statement','Statement (5.5×8.5″)'],
     ['booklet', en ? 'Booklet (half-Letter, folded)'
                    : 'חוברת (חצי־Letter, מקופלת)']].forEach(function(s){
      var o = document.createElement('option');
      o.value = s[0]; o.textContent = s[1];
      if(opts.pageSize === s[0]) o.selected = true;
      sizeSel.appendChild(o);
    });
    sizeSel.addEventListener('change', function(){
      opts.pageSize = sizeSel.value; apply(); });
    sizeLab.appendChild(sizeSel);
    pop.appendChild(sizeLab);
    syncSizeRow();
    var go = document.createElement('button');
    go.type = 'button'; go.className = 'print-pop-go';
    go.textContent = en ? 'Print / PDF' : 'הדפס / PDF';
    go.addEventListener('click', function(){
      apply(); close();
      if(opts.footnotes && opts.notes){ pagedPreview(); }
      else{ window.print(); }
    });
    pop.appendChild(go);
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect();
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
    if(en){ pop.style.left = Math.max(8, r.left + window.scrollX) + 'px'; }
    else{ pop.style.left = Math.max(8, r.right + window.scrollX - pop.offsetWidth) + 'px'; }
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', escKey, true);
    go.focus();
  });
  apply();
})();
})();
