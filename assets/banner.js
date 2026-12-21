(function(){
var s = document.currentScript;
var assets = (s && s.getAttribute('data-assets')) || 'assets/';
function fill(raw){
  var en = document.documentElement.lang === 'en';
  var d = raw[en ? 'en' : 'he'] || raw;
  document.querySelectorAll('[data-banner="count"]').forEach(function(el){
    el.setAttribute('data-n', d.count);
    el.textContent = window.chsT ? window.chsT('banner_count', {n: d.count})
      : (en ? d.count + ' entries fully edited'
            : d.count + ' ערכים נערכו');
  });
  if(d.week > 0){
    document.querySelectorAll('[data-banner="weekwrap"]').forEach(function(el){
      el.hidden = false;
    });
    document.querySelectorAll('[data-banner="week"]').forEach(function(el){
      el.setAttribute('data-n', d.week);
      el.textContent = window.chsT ? window.chsT('banner_week', {n: d.week})
        : (en ? d.week + ' added this week'
              : d.week + ' נוספו השבוע');
    });
  }
}
fetch(assets + 'banner.json').then(function(r){ return r.json(); })
  .then(fill).catch(function(){});
})();
