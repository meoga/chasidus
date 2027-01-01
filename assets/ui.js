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
   <details class="toc"> at runtime (editorial style-style Contents) so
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
  if(container.querySelector('.topbar')){
    var firstMatch = container.querySelector(itemSelector);
    if(firstMatch){ container.insertBefore(bar, firstMatch); }
    else { container.appendChild(bar); }
  } else {
    container.parentNode.insertBefore(bar, container);
  }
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

/* --- print / PDF options (2026-12-17): clicking הדפס / PDF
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
  var opts = {notes:true, biblio:true, images:true, footnotes:true, facts:true, unknown:true,
              booklet:false, pageSize:'letter', fontPt:12};
  try{
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for(var k in opts) if(typeof saved[k] === 'boolean') opts[k] = saved[k];
    if(['letter','A4','statement'].indexOf(saved.pageSize) >= 0)
      opts.pageSize = saved.pageSize;
    if([10,11,12,13].indexOf(saved.fontPt) >= 0) opts.fontPt = saved.fontPt;
  }catch(e){}
  /* Statement = half-Letter 5.5x8.5in. No CSS 'statement' keyword,
     so explicit dimensions. */
  var PAGE_SIZES = {letter:'letter', A4:'A4', statement:'5.5in 8.5in'};
  /* Booklet (2026-12-22, restored after Dec 20 removal):
     paginate at half-sheet size, then impose 2-up on landscape
     sheets. English binds at the left edge, Hebrew at the right
     edge, so Hebrew imposition mirrors English (see imposeBooklet).
     Duplex: flip on short edge. */
  var BOOKLET = {
    letter:{sheet:'11in 8.5in', page:'5.5in 8.5in',
            sheetW:'11in', sheetH:'8.5in'},
    A4:{sheet:'297mm 210mm', page:'148.5mm 210mm',
        sheetW:'297mm', sheetH:'210mm'}
  };
  function bookletSpec(){ return BOOKLET[opts.pageSize] || BOOKLET.letter; }
  function smallPage(){ return opts.pageSize === 'statement' || opts.booklet; }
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
      span.setAttribute('data-note', a.getAttribute('href').slice(1));
      var clone = li.cloneNode(true);
      clone.querySelectorAll('.backref').forEach(function(b){ b.remove(); });
      span.innerHTML = clone.innerHTML;
      sup.parentNode.insertBefore(span, sup.nextSibling);
    });
  }
  function apply(){
    /* Footnotes are a sub-selection of notes (2026-12-20):
       notes off means footnotes off. */
    if(!opts.notes) opts.footnotes = false;
    if(opts.footnotes && opts.notes) buildFootnotes();
    document.body.classList.toggle('print-no-notes', !opts.notes);
    document.body.classList.toggle('print-no-biblio', !opts.biblio);
    document.body.classList.toggle('print-no-images', !opts.images);
    document.body.classList.toggle('print-no-facts', !opts.facts);
    document.body.classList.toggle('print-no-unknown', !opts.unknown);
    document.body.classList.toggle('print-footnotes', !!opts.footnotes && opts.notes);
    /* Print font size (2026-12-21): 10/11/12/13pt, default 12
       = current. --pf scales body/headings/footnotes in print CSS;
       Statement's smaller base multiplies by the same factor. */
    document.body.style.setProperty('--pf', opts.fontPt / 12);
    /* Page size applies only to the Paged.js footnotes preview
       (2026-12-20): plain browser print must not get an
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

  /* Paged.js preview (2026-12-17): true footnotes at page
     bottom in the browser. Vendored MIT build, lazy-loaded only here.
     RTL note: Paged.js pagination breaks under dir=rtl on <html>
     (verified headless: 1 page), so the preview iframe shell is
     dir=ltr and the article root carries dir=rtl. */
  function assetBase(){
    var s = document.querySelector('script[src*="assets/ui.js"]');
    return s ? s.src.replace(/ui\.js.*$/, '') : 'assets/';
  }
  /* Impose paginated pages 2-up for fold-and-staple booklet.
     Logical pages padded with blanks to a multiple of 4. For sheet i
     of total/4, English (left-edge binding):
       front [total-2i | 2i+1]   back [2i+2 | total-2i-1]
     so page 2 falls behind the cover and the opened spread reads
     [2|3]. Hebrew binds at the right edge: mirror each side,
       front [2i+1 | total-2i]   back [total-2i-1 | 2i+2]
     cover on the left half, page 2 behind it, spread reads [3|2]
     right-to-left. Print duplex flip-on-short-edge either way. */
  function imposeBooklet(doc){
    var pages = [].slice.call(doc.querySelectorAll('.pagedjs_page'));
    var n = pages.length;
    var total = Math.ceil(n / 4) * 4;
    var wrap = doc.createElement('div');
    /* Keep Paged.js's counter scope: .pagedjs_pages carries
       counter-reset for pages/footnotes and --pagedjs-page-count.
       Dropping it made every footer read "n / 0" ('s booklet
       screenshot, 2026-12-22). Copy its inline --pagedjs-* vars. */
    wrap.className = 'booklet-wrap pagedjs_pages';
    var area = doc.querySelector('.pagedjs_pages');
    if(area){
      for(var vi = 0; vi < area.style.length; vi++){
        var vn = area.style[vi];
        if(vn.indexOf('--pagedjs') === 0)
          wrap.style.setProperty(vn, area.style.getPropertyValue(vn));
      }
    }
    wrap.style.setProperty('--pagedjs-page-count', n);
    function slot(pnum){
      var d = doc.createElement('div');
      d.className = 'booklet-slot';
      d.setAttribute('data-page', pnum <= n ? pnum : 'blank');
      if(pnum <= n){
        var pg = pages[pnum - 1];
        pg.style.margin = '0';
        pg.style.boxShadow = 'none';
        /* Imposed DOM order is not reading order, so the automatic
           page counter would renumber pages by sheet position.
           Pin each page's counter to its logical page number. */
        pg.style.counterIncrement = 'none';
        pg.style.counterReset = 'page ' + pnum;
        d.appendChild(pg);
      } else {
        d.className += ' booklet-blank';
      }
      return d;
    }
    for(var i = 0; i < total / 4; i++){
      var sides = en
        ? [[total - 2*i, 2*i + 1], [2*i + 2, total - 2*i - 1]]
        : [[2*i + 1, total - 2*i], [total - 2*i - 1, 2*i + 2]];
      sides.forEach(function(side, s){
        var sheet = doc.createElement('div');
        sheet.className = 'booklet-sheet';
        sheet.setAttribute('data-sheet', i + 1);
        sheet.setAttribute('data-side', s === 0 ? 'front' : 'back');
        side.forEach(function(pnum){ sheet.appendChild(slot(pnum)); });
        wrap.appendChild(sheet);
      });
    }
    doc.body.innerHTML = '';
    doc.body.appendChild(wrap);
    /* CRITICAL (2026-12-22: booklet printed portrait Letter,
       one half-page centered): Paged.js injects its own
       @page{size:5.5in 8.5in} AFTER our preview <style>, so it won
       the cascade and the landscape sheet never reached print.
       Append the sheet @page LAST, after pagination/imposition,
       so landscape Letter/A4 is what the print dialog receives.
       Sheet height is 1px under the paper height in print so an
       exact-size sheet cannot spill onto a blank page. */
    var spec = bookletSpec();
    var st = doc.createElement('style');
    st.id = 'booklet-print-page';
    st.textContent =
      '@page{size:' + spec.sheet + ';margin:0}' +
      '@media print{' +
      'html,body{margin:0!important;padding:0!important;background:#fff}' +
      '.booklet-wrap{margin:0;padding:0}' +
      '.booklet-sheet{display:flex;width:' + spec.sheetW +
      ';height:calc(' + spec.sheetH + ' - 1px);margin:0;box-shadow:none;' +
      'overflow:hidden;page-break-after:always;break-after:page}' +
      '.booklet-sheet:last-child{page-break-after:auto;break-after:auto}' +
      '.booklet-slot{flex:0 0 50%;height:100%;overflow:hidden}}';
    doc.head.appendChild(st);
    return total / 4;
  }
  function pagedPreview(){
    if(opts.footnotes && opts.notes) buildFootnotes();
    var art = document.querySelector('article.art');
    if(!art){ window.print(); return; }
    var root = document.createElement('div');
    root.className = 'paged-root' +
      ((opts.footnotes && opts.notes) ? ' print-footnotes' : '') +
      (opts.notes ? '' : ' print-no-notes') +
      (opts.biblio ? '' : ' print-no-biblio') +
      (opts.images ? '' : ' print-no-images') +
      (opts.facts ? '' : ' print-no-facts') +
      (opts.unknown ? '' : ' print-no-unknown');
    root.setAttribute('dir', en ? 'ltr' : 'rtl');
    root.style.setProperty('--pf', opts.fontPt / 12);
    var artClone = art.cloneNode(true);
    /* Same note cited repeatedly = one footnote ('s Maggid PDF
       showed notes 1-3 identical). Later citations become a plain
       superscript with the first footnote's number. */
    var seenNotes = {}, noteSeq = 0;
    artClone.querySelectorAll('.fn-foot').forEach(function(sp){
      var id = sp.getAttribute('data-note') || sp.textContent;
      if(seenNotes[id]){
        var sup = document.createElement('sup');
        sup.className = 'fn-dup'; sup.textContent = seenNotes[id];
        sp.parentNode.replaceChild(sup, sp);
      } else { seenNotes[id] = ++noteSeq; }
    });
    root.appendChild(artClone);
    var foot = document.querySelector('.print-footer');
    if(foot) root.appendChild(foot.cloneNode(true));
    var overlay = document.createElement('div');
    overlay.className = 'paged-overlay';
    var bar = document.createElement('div');
    bar.className = 'paged-bar';
    var printBtn = document.createElement('button');
    printBtn.type = 'button';
    /* Disabled until pagination (+ booklet imposition and its
       landscape @page) is done — printing mid-preparation sends
       the un-imposed portrait pages to the dialog. */
    printBtn.disabled = true;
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
    var plainFallback = false;
    printBtn.addEventListener('click', function(){
      if(plainFallback){ overlay.remove(); window.print(); return; }
      iframe.contentWindow.focus(); iframe.contentWindow.print();
    });
    var doc = iframe.contentDocument;
    doc.open();
    doc.write('<!DOCTYPE html><html dir="ltr" lang="' + (en ? 'en' : 'he') +
      '"><head><meta charset="utf-8">' +
      /* No CDN fonts (2026-12-28):  filter blocks external
         loads; a hanging font stylesheet must never stall booklet
         pagination. Local fallbacks paginate correctly. */
      '<style>' +
      'body{background:#888;margin:0}.pagedjs_page{background:#fff;margin:12px auto;box-shadow:0 2px 12px rgba(0,0,0,.35)}' +
      (opts.booklet
        ? '.booklet-sheet{display:flex;background:#fff;margin:12px auto;' +
          'width:' + bookletSpec().sheetW + ';height:' + bookletSpec().sheetH + ';' +
          'box-shadow:0 2px 12px rgba(0,0,0,.35);overflow:hidden}' +
          '.booklet-slot{flex:0 0 50%;height:100%;overflow:hidden;background:#fff}' +
          '@media screen{.booklet-slot+.booklet-slot{border-left:1px dashed #bbb}}' +
          '@media print{body{background:#fff}.booklet-sheet{margin:0;box-shadow:none;' +
          'height:calc(' + bookletSpec().sheetH + ' - 1px);' +
          'page-break-after:always;break-after:page}' +
          '.booklet-sheet:last-child{page-break-after:auto;break-after:auto}}' +
          /* Re-asserted last after imposition (Paged.js injects its
             own portrait @page during pagination; see imposeBooklet). */
          '@page{size:' + bookletSpec().sheet + ';margin:0}'
        : '@media print{body{background:#fff}.pagedjs_page{margin:0;box-shadow:none}' +
          '@page{size:' + PAGE_SIZES[opts.pageSize] + ';margin:0}}') +
      '</style></head><body></body></html>');
    doc.close();
    iframe.contentWindow.PagedConfig = {auto:false};
    var base = assetBase();
    var script = doc.createElement('script');
    script.src = base + 'paged.polyfill.js';
    script.onload = function(){
      /* CSS via script tag, not fetch (2026-12-27: booklet
         stopped working; his filter blocks fetch() like the
         yahrtzeit/updates JSON, so the preview fell back to plain
         portrait print). print-css-data.js is generated at build
         from style.css + print-paged.css. No fetch anywhere. */
      var cssTexts = new Promise(function(resolve, reject){
        if(window.CHS_PRINT_CSS){ resolve(window.CHS_PRINT_CSS); return; }
        var ds = document.createElement('script');
        ds.src = base + 'print-css-data.js?v=2';
        ds.onload = function(){
          if(window.CHS_PRINT_CSS) resolve(window.CHS_PRINT_CSS);
          else reject(new Error('print css data missing'));
        };
        ds.onerror = function(){
          reject(new Error('print-css-data.js did not load'));
        };
        document.head.appendChild(ds);
      });
      var previewTimeout = new Promise(function(_, reject){
        setTimeout(function(){
          reject(new Error('pagination timed out after 45s'));
        }, 45000);
      });
      Promise.race([previewTimeout, Promise.all([
        cssTexts.then(function(c){ return c.style; }),
        cssTexts.then(function(c){ return c.paged; }),
        /* Paginate with the real fonts loaded, not fallback metrics;
           but never hang on a blocked font stylesheet. */
        doc.fonts ? Promise.race([doc.fonts.ready,
          new Promise(function(r){ setTimeout(r, 3000); })])
                  : Promise.resolve()
      ]).then(function(texts){
        /* Strip @import whole: the Google Fonts URL in style.css
           contains semicolons (wght@400;500;...), so /@import[^;]+;/
           stopped mid-URL and left garbage CSS that crashed
           Paged.js (booklet silently fell back to plain print,
           2026-12-27). Fonts load via the iframe <link> instead. */
        var css = texts[0].replace(
          /@import\s+(?:url\([^)]*\)|"[^"]*"|'[^']*')\s*;/g, '');
        var pagedCss = texts[1].replace(/size:\s*[^;]+;/,
          'size:' + (opts.booklet ? bookletSpec().page
                                  : PAGE_SIZES[opts.pageSize]) + ';');
        if(smallPage()){
          pagedCss = pagedCss.replace(/margin:\s*20mm 18mm 18mm;/,
                                      'margin:14mm 12mm 12mm;');
          /* Statement type scaled down (2026-12-20): Letter
             12pt body is huge on half-Letter. ~10pt body, headings
             proportional, footnotes smaller. */
          pagedCss += '.paged-root{font-size:calc(10pt*var(--pf,1))}' +
            '.paged-root .art p{font-size:calc(10pt*var(--pf,1));line-height:1.65;margin:0 0 10px}' +
            '.paged-root .art li{font-size:calc(10pt*var(--pf,1));line-height:1.65}' +
            '.paged-root .art h2{font-size:calc(22pt*var(--pf,1))}' +
            '.paged-root .art h3{font-size:calc(13.5pt*var(--pf,1));margin:22px 0 8px}' +
            '.paged-root .art .subtitle{font-size:calc(10.5pt*var(--pf,1))}' +
            '.paged-root .art .dates{font-size:calc(9.5pt*var(--pf,1))}' +
            '.paged-root blockquote{font-size:calc(11pt*var(--pf,1));line-height:1.6}' +
            '.paged-root .facts{grid-template-columns:repeat(2,1fr)}' +
            '.fn-foot[data-footnote-marker]{font-size:calc(8.5pt*var(--pf,1));line-height:1.45}';
        }
        var prev = new iframe.contentWindow.Paged.Previewer();
        /* Object form: Paged.js uses the CSS text directly.
           URL form (even blob:) makes it XHR the stylesheet,
           which a fetch/XHR-blocking filter kills. */
        var sheets = [{}, {}];
        sheets[0][base + 'style.css'] = css;
        sheets[1][base + 'print-paged.css'] = pagedCss;
        return prev.preview(root.outerHTML, sheets, doc.body);
      })]).then(function(flow){
        if(opts.booklet){
          var sheets = imposeBooklet(doc);
          status.textContent = en
            ? flow.pages.length + ' pages · ' + sheets +
              ' sheets — print double-sided (flip on short edge), fold & staple'
            : flow.pages.length + ' עמודים · ' + sheets +
              ' גיליונות — הדפסה דו־צדדית (היפוך על הצד הקצר), קיפול וסיכה; הכריכה מימין';
        } else {
          status.textContent = en
            ? flow.pages.length + ' pages'
            : flow.pages.length + ' עמודים';
        }
        printBtn.disabled = false;
      }).catch(function(err){
        /* No silent fallback (2026-12-27): booklet used to drop
           straight into plain portrait print with no sign why.
           Keep the overlay, name the failure, let  choose. */
        if(window.console) console.error('Paged preview failed:', err);
        status.textContent = en
          ? 'Booklet preview failed: ' + (err && err.message || err)
          : 'תצוגת החוברת נכשלה: ' + (err && err.message || err);
        printBtn.disabled = false;
        printBtn.textContent = en ? 'Print plain instead' : 'הדפסה רגילה במקום';
        plainFallback = true;
      });
    };
    script.onerror = function(){
      status.textContent = en
        ? 'Booklet preview failed: paged.polyfill.js did not load'
        : 'תצוגת החוברת נכשלה: paged.polyfill.js לא נטען';
      printBtn.disabled = false;
      printBtn.textContent = en ? 'Print plain instead' : 'הדפסה רגילה במקום';
      plainFallback = true;
    };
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
      ['facts', en ? 'Facts box' : 'תיבת עובדות'],
      ['unknown', en ? 'Open questions' : 'שאלות פתוחות'],
      ['booklet', en ? 'Booklet (fold & staple)' : 'חוברת (קיפול וסיכה)']
    ];
    var sizeLab = null;
    var sizeSelRef = null;
    var bookletHint = null;
    var cbs = {};
    function syncSizeRow(){
      /* Size only with the Paged.js preview (notes+footnotes, or
         booklet); footnotes row disabled+unchecked while notes off.
         Booklet sheets are Letter/A4 landscape — no Statement. */
      if(cbs.footnotes){
        cbs.footnotes.disabled = !opts.notes;
        cbs.footnotes.checked = !!opts.footnotes;
        cbs.footnotes.closest('label').classList.toggle(
          'print-pop-disabled', !opts.notes);
      }
      if(opts.booklet && opts.pageSize === 'statement'){
        opts.pageSize = 'letter';
        if(sizeSelRef) sizeSelRef.value = 'letter';
        apply();
      }
      if(sizeLab) sizeLab.style.display =
        ((opts.notes && opts.footnotes) || opts.booklet) ? '' : 'none';
      if(bookletHint) bookletHint.style.display = opts.booklet ? '' : 'none';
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
    bookletHint = document.createElement('div');
    bookletHint.className = 'print-pop-hint';
    bookletHint.textContent = en
      ? 'Double-sided, flip on short edge; fold & staple at the left.'
      : 'דו־צדדי, היפוך על הצד הקצר; קיפול וסיכה מימין.';
    pop.appendChild(bookletHint);
    var fontLab = document.createElement('label');
    fontLab.className = 'print-pop-row';
    fontLab.appendChild(document.createTextNode(
      (en ? 'Font size' : 'גודל גופן') + ' '));
    var fontSel = document.createElement('select');
    fontSel.className = 'print-pop-size';
    [[10, en ? '10pt small' : '10 קטן'],[11,'11'],
     [12, en ? '12pt regular' : '12 רגיל'],
     [13, en ? '13pt large' : '13 גדול']].forEach(function(s){
      var o = document.createElement('option');
      o.value = s[0]; o.textContent = s[1];
      if(opts.fontPt === s[0]) o.selected = true;
      fontSel.appendChild(o);
    });
    fontSel.addEventListener('change', function(){
      opts.fontPt = parseInt(fontSel.value, 10); apply(); });
    fontLab.appendChild(fontSel);
    pop.appendChild(fontLab);
    sizeLab = document.createElement('label');
    sizeLab.className = 'print-pop-row print-pop-sub';
    sizeLab.appendChild(document.createTextNode(
      (en ? 'Page size' : 'גודל עמוד') + ' '));
    var sizeSel = document.createElement('select');
    sizeSel.className = 'print-pop-size';
    [['letter','Letter (8.5×11″)'],['A4','A4'],
     ['statement','Statement (5.5×8.5″)']].forEach(function(s){
      var o = document.createElement('option');
      o.value = s[0]; o.textContent = s[1];
      if(opts.pageSize === s[0]) o.selected = true;
      sizeSel.appendChild(o);
    });
    sizeSel.addEventListener('change', function(){
      opts.pageSize = sizeSel.value; apply(); });
    sizeSelRef = sizeSel;
    sizeLab.appendChild(sizeSel);
    pop.appendChild(sizeLab);
    syncSizeRow();
    var go = document.createElement('button');
    go.type = 'button'; go.className = 'print-pop-go';
    go.textContent = en ? 'Print / PDF' : 'הדפס / PDF';
    go.addEventListener('click', function(){
      apply(); close();
      if(opts.booklet || (opts.footnotes && opts.notes)){ pagedPreview(); }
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
/* === Rebbe pages: 3-column infobox + favicon === */
(function(){
  var isRebbe = /\/rebbe\/[^/]+(?:\.html)?$/i.test(location.pathname);
  if (!isRebbe) return;

  // Ensure favicon is linked
  if (!document.querySelector('link[rel="icon"]')) {
    var en = document.documentElement.getAttribute('lang') === 'en';
    var fav = document.createElement('link');
    fav.rel = 'icon';
    fav.type = 'image/svg+xml';
    fav.href = (en ? '../../' : '../') + 'assets/favicon.svg';
    document.head.appendChild(fav);
  }

  // Move dl.facts into a sticky 3rd-column infobox inside .art-layout
  var layout = document.querySelector('.art-layout');
  var art = layout ? layout.querySelector('article.art') : null;
  var facts = art ? art.querySelector('dl.facts') : null;
  if (layout && art && facts && !layout.querySelector('.rebbe-infobox')) {
    var isEn = document.documentElement.getAttribute('lang') === 'en';
    var titleText = isEn ? 'Quick Facts' : 'פרטים עיקריים';
    var aside = document.createElement('aside');
    aside.className = 'rebbe-infobox';
    aside.setAttribute('aria-label', titleText);
    aside.innerHTML =
      '<div class="rebbe-infobox-head">' +
      '<span class="rebbe-infobox-title">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>' +
      titleText + '</span></div>';
    aside.appendChild(facts);
    layout.appendChild(aside);
    layout.classList.add('has-rebbe-infobox');
  }
})();
/* === Dynasty pages: hero stats bar, always-open TOC & tabbed explorer === */
(function(){
  if (!/\/dynasty\/[^/]+\.html$/i.test(location.pathname) && !/\/dynasty\/[^/]+$/i.test(location.pathname)) return;
  var art = document.querySelector('article.art');
  if (!art || document.querySelector('.dyn-layout')) return;
  var isEn = document.documentElement.getAttribute('lang') === 'en';

  // Grab title + variants
  var titleEl = art.querySelector(':scope > h2, :scope > h1');
  if (!titleEl) return;
  var variantsEl = art.querySelector(':scope > p.variants');

  // Extract optional Founder line ("מייסד: ..." or "Founder: ...")
  var founderText = '';
  Array.prototype.slice.call(art.querySelectorAll(':scope > p')).forEach(function(p){
    var t = (p.textContent || '').trim();
    if (/^(מייסד:|Founder:)/.test(t) && !founderText) {
      founderText = t.replace(/^(מייסד:|Founder:)/, '').trim();
      p.remove();
    }
  });

  // Identify heavy data sections directly inside article.art
  function findSectionByClass(cls) {
    var el = art.querySelector(':scope > .' + cls);
    if (!el) return null;
    var nodes = [el];
    var prev = el.previousElementSibling;
    if (prev && prev.tagName === 'H3') nodes.unshift(prev);
    return nodes;
  }

  var rlistCount = art.querySelectorAll(':scope > .rlist > *').length;
  var treeCount = art.querySelectorAll(':scope > .tree-scroll .tnode').length;
  var tlCount = art.querySelectorAll(':scope > .dytl > li').length;
  var offCount = art.querySelectorAll(':scope > .linkchips > a').length;

  // Build hero card
  var hero = document.createElement('header');
  hero.className = 'dyn-hero';
  var eye = document.createElement('span');
  eye.className = 'dyn-eyebrow';
  eye.textContent = isEn ? 'Hasidic Dynasty' : 'שושלת חסידית';
  hero.appendChild(eye);

  var h1 = document.createElement('h1');
  h1.textContent = titleEl.textContent;
  hero.appendChild(h1);
  titleEl.remove();

  if (variantsEl) hero.appendChild(variantsEl);

  var stats = [];
  if (founderText) stats.push({ label: isEn ? 'Founder:' : 'מייסד:', val: founderText, valFirst: false });
  if (rlistCount) stats.push({ label: isEn ? 'Rebbes' : 'אדמו״רים בשושלת', val: String(rlistCount), valFirst: true });
  if (treeCount) stats.push({ label: isEn ? 'Connections in tree' : 'קשרים בעץ', val: String(treeCount), valFirst: true });
  if (tlCount) stats.push({ label: isEn ? 'Timeline events' : 'אירועים בציר הזמן', val: String(tlCount), valFirst: true });
  if (offCount) stats.push({ label: isEn ? 'Branches' : 'ענפים', val: String(offCount), valFirst: true });

  if (stats.length) {
    var bar = document.createElement('div');
    bar.className = 'dyn-stats-bar';
    stats.forEach(function(s){
      var pill = document.createElement('div');
      pill.className = 'dyn-stat-pill';
      if (s.valFirst) {
        pill.innerHTML = '<strong>' + s.val + '</strong> <span>' + s.label + '</span>';
      } else {
        pill.innerHTML = '<span>' + s.label + '</span> <strong></strong>';
        pill.querySelector('strong').textContent = s.val;
      }
      bar.appendChild(pill);
    });
    hero.appendChild(bar);
  }

  // Group heavy sections into tabs if 2+ exist
  var sections = [
    { key: 'rebbes', cls: 'rlist', label: isEn ? 'Rebbes' : 'אדמו״רים', tocLabel: isEn ? 'Rebbes' : 'אדמו״רי השושלת', count: rlistCount },
    { key: 'tree', cls: 'tree-scroll', label: isEn ? 'Family Tree' : 'עץ השושלת', tocLabel: isEn ? 'Family Tree' : 'עץ השושלת', count: treeCount },
    { key: 'timeline', cls: 'dytl', label: isEn ? 'Timeline' : 'ציר זמן', tocLabel: isEn ? 'Timeline' : 'ציר זמן', count: tlCount },
    { key: 'offshoots', cls: 'linkchips', label: isEn ? 'Branches' : 'ענפים', tocLabel: isEn ? 'Branches' : 'ענפים', count: offCount }
  ];
  var activeSecs = sections.map(function(s){
    s.nodes = findSectionByClass(s.cls);
    return s;
  }).filter(function(s){ return s.nodes && s.nodes.length; });

  var tabHandlers = null;
  if (activeSecs.length >= 2) {
    var wrap = document.createElement('section');
    wrap.className = 'dyn-tabs-wrap';
    wrap.id = 'dyn-explorer';
    var tablist = document.createElement('div');
    tablist.className = 'dyn-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', isEn ? 'Dynasty sections' : 'מדורי השושלת');
    wrap.appendChild(tablist);

    var panels = [];
    var buttons = [];

    function activate(targetId) {
      buttons.forEach(function(b){
        var on = b.getAttribute('data-panel') === targetId;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function(p){
        if (targetId === '__all__' || p.id === targetId) p.removeAttribute('hidden');
        else p.setAttribute('hidden', 'hidden');
      });
    }

    activeSecs.forEach(function(s, i){
      var pid = 'dyn-panel-' + s.key;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dyn-tab';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-panel', pid);
      btn.setAttribute('aria-selected', 'false');
      btn.innerHTML = s.label + ' <span class="cnt">' + s.count + '</span>';
      btn.addEventListener('click', function(){ activate(pid); });
      tablist.appendChild(btn);
      buttons.push(btn);

      var panel = document.createElement('div');
      panel.className = 'dyn-panel';
      panel.id = pid;
      panel.setAttribute('role', 'tabpanel');
      // All panels visible by default under הכול
      s.nodes.forEach(function(n){ panel.appendChild(n); });
      if (s.key === 'tree') {
        var tbar = document.createElement('div');
        tbar.className = 'dyn-tree-bar';
        var th = panel.querySelector('h3');
        if (th) tbar.appendChild(th);
        var fsBtn = document.createElement('button');
        fsBtn.type = 'button';
        fsBtn.className = 'dyn-fs-btn';
        var EXPAND_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
        var CLOSE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        function syncFs(on) {
          panel.classList.toggle('is-fullscreen', on);
          document.body.classList.toggle('dyn-tree-fs-open', on);
          fsBtn.innerHTML = on
            ? (CLOSE_SVG + (isEn ? 'Exit fullscreen' : 'סגור מסך מלא'))
            : (EXPAND_SVG + (isEn ? 'Fullscreen' : 'מסך מלא'));
        }
        syncFs(false);
        fsBtn.addEventListener('click', function(){
          syncFs(!panel.classList.contains('is-fullscreen'));
        });
        document.addEventListener('keydown', function(ev){
          if (ev.key === 'Escape' && panel.classList.contains('is-fullscreen')) syncFs(false);
        });
        tbar.appendChild(fsBtn);
        panel.insertBefore(tbar, panel.firstChild);
      }
      wrap.appendChild(panel);
      panels.push(panel);
    });

    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'dyn-tab active';
    allBtn.setAttribute('role', 'tab');
    allBtn.setAttribute('data-panel', '__all__');
    allBtn.setAttribute('aria-selected', 'true');
    allBtn.textContent = isEn ? 'All' : 'הכול';
    allBtn.addEventListener('click', function(){ activate('__all__'); });
    tablist.insertBefore(allBtn, tablist.firstChild);
    buttons.unshift(allBtn);

    var anchor = art.querySelector(':scope > .unknown, :scope > .notes');
    if (anchor) art.insertBefore(wrap, anchor);
    else art.appendChild(wrap);
    tabHandlers = activate;
  }

  art.insertBefore(hero, art.firstChild);

  // Build always-open right TOC when there are meaningful sections
  var tocItems = [];
  Array.prototype.slice.call(art.querySelectorAll(':scope > h3[id]')).forEach(function(h){
    tocItems.push({ href: '#' + h.id, text: h.textContent.trim(), tab: null });
  });
  if (tabHandlers) {
    activeSecs.forEach(function(s){
      tocItems.push({ href: '#dyn-explorer', text: s.tocLabel, tab: 'dyn-panel-' + s.key });
    });
  }
  Array.prototype.slice.call(art.querySelectorAll(':scope > .unknown h3[id], :scope > .notes h3[id]')).forEach(function(h){
    tocItems.push({ href: '#' + h.id, text: h.textContent.trim(), tab: null });
  });

  if (tocItems.length >= 2) {
    var existingToc = document.querySelector('.toc');
    var layout = document.createElement('div');
    layout.className = 'dyn-layout';
    var nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', isEn ? 'Table of contents' : 'תוכן העניינים');
    var tTitle = document.createElement('div');
    tTitle.className = 'toc-title';
    tTitle.textContent = isEn ? 'Contents' : 'תוכן';
    nav.appendChild(tTitle);
    var ul = document.createElement('ul');
    tocItems.forEach(function(it){
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = it.href;
      a.textContent = it.text;
      if (it.tab && tabHandlers) {
        a.addEventListener('click', function(){ tabHandlers(it.tab); });
      }
      li.appendChild(a);
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    if (existingToc) existingToc.remove();
    art.parentNode.insertBefore(layout, art);
    layout.appendChild(nav);
    layout.appendChild(art);
  }
})();
/* === Active top-nav highlighting & consistent footer updates link === */
(function(){
  var path = (location.pathname || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '').replace(/\/+$/, '') || '/';
  var isEn = document.documentElement.getAttribute('lang') === 'en';

  // Map sub-sections to their parent nav slug
  var section = path;
  if (/\/rebbe(\/|$)/i.test(path)) section = 'rebbes';
  else if (/\/dynasty(\/|$)/i.test(path)) section = 'dynasties';
  else if (/\/town(\/|$)/i.test(path)) section = 'towns';
  else if (/\/topic(\/|$)/i.test(path)) section = 'topics';
  else if (/^\/(en\/)?$/i.test(path) || /\/en$/i.test(path)) section = 'home';
  else section = path.split('/').pop().toLowerCase();

  var navLinks = document.querySelectorAll('header.topbar .nav a');
  Array.prototype.forEach.call(navLinks, function(a){
    var href = (a.getAttribute('href') || '').split('#')[0].split('?')[0];
    var clean = href.replace(/\/index\.html$/i, '/').replace(/^\.\.\//g, '').replace(/^\.\//g, '').replace(/\.html$/i, '').replace(/\/+$/, '');
    var target = (clean === '' || clean === 'index' || clean === 'en') ? 'home' : clean.split('/').pop().toLowerCase();
    if (target === section) {
      a.setAttribute('aria-current', 'page');
    } else {
      a.removeAttribute('aria-current');
    }
  });

  // Ensure Hebrew footers consistently include יומן עדכונים
  if (!isEn) {
    var footer = document.querySelector('footer');
    if (footer && !footer.querySelector('a[href*="updates"]')) {
      var inSub = /\/(rebbe|dynasty|town|topic)\//i.test(location.pathname || '');
      var prefix = inSub ? '../' : '';
      var sep = document.createTextNode(' · ');
      var link = document.createElement('a');
      link.href = prefix + 'updates.html';
      link.textContent = 'יומן עדכונים';
      footer.appendChild(sep);
      footer.appendChild(link);
    }
  }
})();

/* ===== Minimal topbar & collapsible navigation drawer ===== */
(function initMinimalTopbarDrawer() {
  function run() {
    var topbar = document.querySelector("header.topbar");
    if (!topbar || topbar.dataset.drawerReady === "1") return;
    topbar.dataset.drawerReady = "1";

    var nav = topbar.querySelector("nav.nav");
    var actions = topbar.querySelector(".top-actions");
    var searchForm = topbar.querySelector("form.searchbar");
    if (!nav || !actions) return;

    var isEn = document.documentElement.lang === "en";
    topbar.classList.add("topbar-minimal");

    // 1. Place searchbar as centered pill slot inside topbar (keeps action & listeners intact)
    if (searchForm) {
      var slot = document.createElement("div");
      slot.className = "topbar-search-slot";
      slot.appendChild(searchForm);
      if (!searchForm.querySelector(".tb-search-ico")) {
        var svgNS = "http://www.w3.org/2000/svg";
        var sico = document.createElementNS(svgNS, "svg");
        sico.setAttribute("class", "tb-search-ico");
        sico.setAttribute("viewBox", "0 0 24 24");
        sico.setAttribute("fill", "none");
        sico.setAttribute("stroke", "currentColor");
        sico.setAttribute("stroke-width", "2");
        sico.setAttribute("stroke-linecap", "round");
        sico.setAttribute("aria-hidden", "true");
        var c = document.createElementNS(svgNS, "circle");
        c.setAttribute("cx", "11"); c.setAttribute("cy", "11"); c.setAttribute("r", "8");
        var p = document.createElementNS(svgNS, "path");
        p.setAttribute("d", "m21 21-4.3-4.3");
        sico.appendChild(c); sico.appendChild(p);
        searchForm.insertBefore(sico, searchForm.firstChild);
      }
      topbar.insertBefore(slot, actions);
    }

    // 2. Build collapsible menu button
    var menuBtn = document.createElement("button");
    menuBtn.id = "navDrawerBtn";
    menuBtn.className = "tb-menu-btn";
    menuBtn.type = "button";
    menuBtn.setAttribute("aria-label", isEn ? "Open menu" : "פתח תפריט");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "navDrawer");
    menuBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    actions.appendChild(menuBtn);

    // 3. Build slide-over drawer + backdrop using existing nav links (preserving active state & hrefs)
    var bg = document.createElement("div");
    bg.className = "nav-drawer-bg";
    bg.id = "navDrawerBg";

    var drawer = document.createElement("aside");
    drawer.className = "nav-drawer";
    drawer.id = "navDrawer";
    drawer.setAttribute("aria-label", isEn ? "Site navigation" : "תפריט ניווט");
    drawer.setAttribute("aria-hidden", "true");

    var head = document.createElement("div");
    head.className = "nav-drawer-head";
    var title = document.createElement("span");
    title.textContent = isEn ? "Navigation" : "ניווט באתר";
    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "nav-drawer-close";
    closeBtn.setAttribute("aria-label", isEn ? "Close menu" : "סגור תפריט");
    closeBtn.textContent = "✕";
    head.appendChild(title);
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    var drawerNav = document.createElement("nav");
    drawerNav.className = "nav-drawer-links";
    var hasUpdates = false;
    var baseHref = "";
    var homeLink = nav.querySelector('a[data-i18n="nav_home"]') || nav.querySelector("a");
    if (homeLink) baseHref = homeLink.getAttribute("href") || "";
    if (baseHref && baseHref !== "./" && !baseHref.endsWith("/")) baseHref += "/";

    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
      var href = a.getAttribute("href") || "";
      if (/updates/.test(href)) hasUpdates = true;
      drawerNav.appendChild(a.cloneNode(true));
    });

    if (!hasUpdates) {
      var upd = document.createElement("a");
      var prefix = baseHref === "./" ? "" : baseHref;
      upd.href = prefix + "updates";
      upd.textContent = isEn ? "Updates log" : "יומן עדכונים";
      if (/\/updates(\.html)?\/?$/.test(location.pathname)) {
        upd.setAttribute("aria-current", "page");
      }
      drawerNav.appendChild(upd);
    }

    drawer.appendChild(drawerNav);
    document.body.appendChild(bg);
    document.body.appendChild(drawer);

    function openDrawer() {
      drawer.classList.add("open");
      bg.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      menuBtn.setAttribute("aria-expanded", "true");
    }
    function closeDrawer() {
      drawer.classList.remove("open");
      bg.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", function () {
      if (drawer.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
    closeBtn.addEventListener("click", closeDrawer);
    bg.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();

/* ===== Responsive TOC: always-open sidebar on desktop; floating pill + drawer on narrow screens ===== */
(function initResponsiveToc() {
  var mq = window.matchMedia("(min-width: 1120px)");

  function setup() {
    var toc = document.querySelector("details.toc, .dyn-layout > nav.toc, .art-layout > nav.toc");
    if (!toc) return;
    if (toc.tagName === "DETAILS" && mq.matches) toc.setAttribute("open", "");

    if (document.getElementById("tocFloatBtn")) return;
    var isEn = document.documentElement.lang === "en";

    // Collect links from TOC
    var links = toc.querySelectorAll("a[href^='#']");
    if (!links.length) return;

    // Floating pill button (visible only < 1120px via CSS)
    var btn = document.createElement("button");
    btn.id = "tocFloatBtn";
    btn.className = "toc-float-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", isEn ? "Table of contents" : "תוכן העניינים");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "tocDrawer");
    btn.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h14"/></svg>' +
      '<span>' + (isEn ? "Contents" : "תוכן") + '</span>';

    // Blurred backdrop
    var bg = document.createElement("div");
    bg.id = "tocDrawerBg";
    bg.className = "toc-drawer-bg";

    // Full-height slide-over drawer
    var drawer = document.createElement("aside");
    drawer.id = "tocDrawer";
    drawer.className = "toc-drawer";
    drawer.setAttribute("aria-label", isEn ? "Table of contents" : "תוכן העניינים");
    drawer.setAttribute("aria-hidden", "true");

    var head = document.createElement("div");
    head.className = "toc-drawer-head";
    var title = document.createElement("span");
    title.textContent = isEn ? "Contents" : "תוכן העניינים";
    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toc-drawer-close";
    closeBtn.setAttribute("aria-label", isEn ? "Close contents" : "סגור תוכן עניינים");
    closeBtn.textContent = "✕";
    head.appendChild(title);
    head.appendChild(closeBtn);
    drawer.appendChild(head);

    var list = document.createElement("nav");
    list.className = "toc-drawer-links";
    Array.prototype.forEach.call(links, function (a) {
      var clone = a.cloneNode(true);
      clone.addEventListener("click", function () { closeDrawer(); });
      list.appendChild(clone);
    });
    drawer.appendChild(list);

    document.body.appendChild(btn);
    document.body.appendChild(bg);
    document.body.appendChild(drawer);

    function openDrawer() {
      drawer.classList.add("open");
      bg.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      btn.setAttribute("aria-expanded", "true");
    }
    function closeDrawer() {
      drawer.classList.remove("open");
      bg.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      btn.setAttribute("aria-expanded", "false");
    }

    btn.addEventListener("click", function () {
      if (drawer.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
    closeBtn.addEventListener("click", closeDrawer);
    bg.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer();
    });

    function sync() {
      if (toc.tagName === "DETAILS" && mq.matches) toc.setAttribute("open", "");
      if (mq.matches) closeDrawer();
    }
    if (mq.addEventListener) mq.addEventListener("change", sync);
    else if (mq.addListener) mq.addListener(sync);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();

/* ===== Wordmark enhancer (B2 seal + Rashi HE / Newsreader Italic EN) ===== */
(function initWordmark() {
  function run() {
    var brand = document.querySelector("header.topbar a.brand");
    if (!brand || brand.dataset.wm === "1") return;
    brand.dataset.wm = "1";

    var isEn = document.documentElement.lang === "en";
    var raw = (brand.textContent || "").trim();
    if (!raw) raw = isEn ? "Encyclopedia Chasidica" : "אנציקלופדיה חסידית";
    var parts = raw.split(/\s+/);
    var first = parts[0] || "";
    var rest = parts.slice(1).join(" ");

    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "wm-seal");
    svg.setAttribute("viewBox", "0 0 32 32");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    var rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", "1");
    rect.setAttribute("y", "1");
    rect.setAttribute("width", "30");
    rect.setAttribute("height", "30");
    rect.setAttribute("rx", "8");

    var txt = document.createElementNS(svgNS, "text");
    txt.setAttribute("x", "16");
    txt.setAttribute("y", isEn ? "22" : "22.5");
    txt.setAttribute("text-anchor", "middle");
    txt.setAttribute("font-size", isEn ? "19" : "19");
    if (isEn) {
      txt.setAttribute("font-family", "Newsreader, Georgia, serif");
      txt.setAttribute("font-weight", "600");
      txt.setAttribute("font-style", "italic");
      txt.textContent = "C";
    } else {
      txt.setAttribute("font-family", "Noto Rashi Hebrew, Noto Sans Hebrew, serif");
      txt.setAttribute("font-weight", "700");
      txt.textContent = "א";
    }
    svg.appendChild(rect);
    svg.appendChild(txt);

    var span = document.createElement("span");
    span.className = "wm-text";
    span.appendChild(document.createTextNode(first));
    if (rest) {
      span.appendChild(document.createTextNode(" "));
      var hi = document.createElement("span");
      hi.className = "wm-hi";
      hi.textContent = rest;
      span.appendChild(hi);
    }

    brand.textContent = "";
    brand.appendChild(svg);
    brand.appendChild(span);
    brand.classList.add("wm-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
