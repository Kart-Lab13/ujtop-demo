(function(){
  var d=document,h=d.querySelector('.site-header'),nav=d.getElementById('nav'),burger=d.getElementById('burger');
  var yr=d.getElementById('year'); if(yr) yr.textContent=new Date().getFullYear();

  // header state
  function onScroll(){h.classList.toggle('solid',window.scrollY>40)}
  onScroll();window.addEventListener('scroll',onScroll,{passive:true});

  // mobile menu
  function setMenu(o){nav.classList.toggle('open',o);h.classList.toggle('menu-open',o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Menü bezárása':'Menü megnyitása');d.body.style.overflow=o?'hidden':''}
  burger.addEventListener('click',function(){setMenu(!nav.classList.contains('open'))});
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
  d.addEventListener('keydown',function(e){if(e.key==='Escape')setMenu(false)});
  window.addEventListener('resize',function(){if(window.innerWidth>1180)setMenu(false)});

  // reveal: content visible by default; animate only if IntersectionObserver exists and motion is allowed
  var els=[].slice.call(d.querySelectorAll('.reveal'));
  var reduceAll=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if('IntersectionObserver' in window && !reduceAll){
    d.documentElement.classList.add('js-anim');
    try{
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08,rootMargin:'0px 0px -4% 0px'});
      els.forEach(function(el){io.observe(el)});
    }catch(err){d.documentElement.classList.remove('js-anim')}
    setTimeout(function(){els.forEach(function(el){el.classList.add('in')})},2500);
  }

  // scrollspy
  var links=[].slice.call(nav.querySelectorAll('a'));
  var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a});
  if('IntersectionObserver' in window){
    var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(l){l.classList.remove('active')});var l=map[e.target.id];if(l)l.classList.add('active')}})},{rootMargin:'-45% 0px -50% 0px'});
    Object.keys(map).forEach(function(id){var s=d.getElementById(id);if(s)so.observe(s)});
  }

  // hero video: plays exactly once, then holds on the final frame (no loop attribute, no scroll/visibility restarts)
  var v=d.getElementById('heroVideo'),rp=d.getElementById('replay');
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(v){
    v.loop=false;v.removeAttribute('loop');
    var holdEnd=function(){
      try{v.pause()}catch(e){}
      // some browsers stop a few ms before duration: pin to the last frame
      try{if(isFinite(v.duration)&&v.duration>0&&v.duration-v.currentTime>0.08)v.currentTime=Math.max(0,v.duration-0.04)}catch(e){}
    };
    v.addEventListener('ended',holdEnd); // "↻ Újra" button stays hidden: the video plays once and holds
    if(reduce){
      // reduced motion: no animation, show the finished house (final frame; poster is the same finished house)
      v.removeAttribute('autoplay');
      var toEnd=function(){try{v.pause()}catch(e){};try{if(isFinite(v.duration)&&v.duration>0)v.currentTime=Math.max(0,v.duration-0.04)}catch(e){}};
      if(v.readyState>=1)toEnd();
      v.addEventListener('loadedmetadata',toEnd);
      v.addEventListener('loadeddata',toEnd);
    }else{
      var p=v.play();if(p&&p.catch)p.catch(function(){});
    }
    if(rp)rp.addEventListener('click',function(){rp.hidden=true;try{v.currentTime=0}catch(e){};var q=v.play();if(q&&q.catch)q.catch(function(){})});
  }


  // v2.5 scroll-driven hero build-up: after the intro video has played once and holds on the finished house,
  // scrolling draws a technical overlay (grid, outline, measuring tape, Víz/Gáz/Fűtés callouts) over the held frame
  var wrapH=d.getElementById('fooldal'),fx=d.getElementById('heroFx');
  if(v&&wrapH&&fx&&d.documentElement.classList.contains('hs')){
    var stage=wrapH.querySelector('.hero'),copy=wrapH.querySelector('.hero-copy'),cue=wrapH.querySelector('.scroll-cue');
    var items=[].slice.call(fx.querySelectorAll('[data-a]')).map(function(el){
      var k=el.getAttribute('data-k');
      return {el:el,a:parseFloat(el.getAttribute('data-a')),b:parseFloat(el.getAttribute('data-b')),k:k,
        cnt:el.getAttribute('data-count'),ca:parseFloat(el.getAttribute('data-ca')),cb:parseFloat(el.getAttribute('data-cb')),
        x0:parseFloat(el.getAttribute('data-x0')),y0:parseFloat(el.getAttribute('data-y0')),x1:parseFloat(el.getAttribute('data-x1')),y1:parseFloat(el.getAttribute('data-y1')),last:-1};
    });
    var cnts=[].slice.call(fx.querySelectorAll('[data-count]')).map(function(el){
      var pr=el.getAttribute('data-count').split('|').map(function(x){return parseFloat(x.replace(',','.'))});
      return {el:el,v0:pr[0],v1:pr[1],ca:parseFloat(el.getAttribute('data-ca')),cb:parseFloat(el.getAttribute('data-cb'))};
    });
    var introDone=false,cur=0,target=0,raf=0;
    var clamp=function(x){return x<0?0:x>1?1:x};
    var ease=function(t){return t*t*(3-2*t)};
    function finishIntro(){
      if(introDone)return;introDone=true;
      var toEnd=function(){try{v.pause()}catch(e){};try{if(isFinite(v.duration)&&v.duration>0)v.currentTime=Math.max(0,v.duration-0.04)}catch(e){}};
      toEnd();
      if(!(v.readyState>=1))v.addEventListener('loadedmetadata',toEnd,{once:true});
    }
    v.addEventListener('ended',function(){introDone=true});
    function layout(){
      var W=stage.clientWidth,H=stage.clientHeight;
      fx.setAttribute('data-layout',W/H<0.8?'narrow':'wide');
      fx.style.setProperty('--u',(1/Math.max(W/854,H/480)).toFixed(4));
    }
    function readTarget(){
      var r=wrapH.getBoundingClientRect(),range=wrapH.offsetHeight-stage.offsetHeight;
      var y=window.scrollY||window.pageYOffset||0;
      if(!introDone&&y>2)finishIntro();
      target=(introDone&&range>0)?clamp(-r.top/range):0;
    }
    function apply(p){
      for(var i=0;i<items.length;i++){
        var it=items[i],t=ease(clamp((p-it.a)/(it.b-it.a)));
        if(Math.abs(t-it.last)<0.001)continue;it.last=t;var s=it.el.style;
        if(it.k==='draw'){s.opacity=t>0.001?1:0;s.strokeDashoffset=(1-t).toFixed(4)}
        else if(it.k==='follow'){s.opacity=t>0.001&&t<0.999?1:(t>=0.999?1:0);it.el.setAttribute('transform','translate('+(it.x0+(it.x1-it.x0)*t).toFixed(1)+','+(it.y0+(it.y1-it.y0)*t).toFixed(1)+')')}
        else s.opacity=t.toFixed(3);
      }
      for(var c=0;c<cnts.length;c++){
        var ci=cnts[c],ct=clamp((p-ci.ca)/(ci.cb-ci.ca));
        var txt=(ci.v0+(ci.v1-ci.v0)*ct).toFixed(2).replace('.',',')+' m';
        if(ci.el.textContent!==txt)ci.el.textContent=txt;
      }
      var f=ease(clamp((p-0.22)/0.55));
      if(copy)copy.style.opacity=(1-0.25*f).toFixed(3);
      if(cue)cue.style.opacity=(1-clamp(p*8)).toFixed(3);
      stage.style.setProperty('--z',(1+0.055*ease(p)).toFixed(4));
      fx.setAttribute('data-p',p.toFixed(3));
    }
    function tick(){
      raf=0;cur+=(target-cur)*0.2;
      if(Math.abs(target-cur)<0.0007)cur=target;
      apply(cur);
      if(cur!==target)raf=requestAnimationFrame(tick);
    }
    function onS(){readTarget();if(!raf)raf=requestAnimationFrame(tick)}
    window.addEventListener('scroll',onS,{passive:true});
    window.addEventListener('resize',function(){layout();onS()},{passive:true});
    layout();items.forEach(function(it){it.last=-1});readTarget();apply(target);cur=target;
  }

  // CTA buttons preselect the service in the form
  var sel=d.getElementById('svcSelect');
  if(sel) d.querySelectorAll('[data-service]').forEach(function(a){a.addEventListener('click',function(){sel.value=a.getAttribute('data-service')})});

  // form: UI only, no backend
  var f=d.getElementById('contactForm'),note=d.getElementById('formNote');
  if(f) f.addEventListener('submit',function(e){
    e.preventDefault();
    var bad=[].slice.call(f.querySelectorAll('[required]')).filter(function(i){return i.type==='checkbox'?!i.checked:!i.value.trim()});
    note.classList.remove('ok');
    if(bad.length){note.textContent='Kérjük, töltse ki a név és telefon mezőt, és fogadja el az adatkezelési tájékoztatót.';bad[0].focus();return}
    note.classList.add('ok');note.textContent='Köszönjük! (Előnézet: az űrlap még nincs bekötve, az üzenet nem lett elküldve.)';
  });
})();
