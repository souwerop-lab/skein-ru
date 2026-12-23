(function(){
  var D=document,W=window,qs=function(s,r){return (r||D).querySelector(s)},qa=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))};
  var params=new URLSearchParams(location.search);
  var reduce=W.matchMedia('(prefers-reduced-motion:reduce)').matches||params.has('static');
  var dbg=params.has('debug');

  /* --vh: set once per width, so browser bars in Telegram or Safari do not change section lengths */
  var VH=0,lastW=0;
  function setVH(force){if(force||W.innerWidth!==lastW||!VH){lastW=W.innerWidth;VH=W.innerHeight/100;D.documentElement.style.setProperty('--vh',VH+'px')}}
  setVH(true);W.addEventListener('resize',function(){setVH(false)});

  /* reveal */
  var rvs=qa('.rv');
  if(reduce||!('IntersectionObserver' in W)){rvs.forEach(function(e){e.classList.add('in')})}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});
    rvs.forEach(function(el,i){el.style.transitionDelay=(120+(i%4)*110)+'ms';io.observe(el)});
  }

  /* scroll progress over the fixed background: from top to the end of screen 2 */
  var s2=qs('#s2'),endf=qs('#endf'),vid=qs('#vid');
  var stage=qs('.stage'),mobq=W.matchMedia('(max-width:820px)');
  var target=0,smooth=0,range=1,dur=0,vidReady=false;
  function measure(){range=Math.max(1,s2.offsetTop+s2.offsetHeight-VH*100)}
  measure();W.addEventListener('resize',measure);W.addEventListener('load',measure);
  function frame(){
    target=Math.min(1,Math.max(0,W.scrollY/range));
    smooth+=(target-smooth)*(reduce?1:.12);
    if(Math.abs(target-smooth)<.0005)smooth=target;
    if(!mobq.matches)stage.style.setProperty('--sx',(12+2*smooth).toFixed(2)+'vw');
    if(vidReady&&dur){
      var t=smooth*dur;
      if(Math.abs(vid.currentTime-t)>.02)vid.currentTime=t;
    }else{
      endf.style.opacity=smooth.toFixed(3);
    }
    if(dbgEl)dbgEl.textContent='progress '+smooth.toFixed(3)+' | video '+(vidReady?'on t='+vid.currentTime.toFixed(2)+'/'+dur.toFixed(2)+' '+(vid.currentSrc||'').split('/').pop():'frames')+' | vh '+VH.toFixed(1);
    W.requestAnimationFrame(frame);
  }
  var dbgEl=null;
  if(dbg){dbgEl=D.createElement('div');dbgEl.style.cssText='position:fixed;left:0;bottom:0;z-index:99;background:#000;color:#0f0;font:11px monospace;padding:4px 6px';D.body.appendChild(dbgEl)}
  frame();

  /* video: load whole file after page load, only when the section is near; Safari always gets mp4 */
  var started=false;
  function loadVideo(){
    if(started||reduce)return;started=true;
    var safari=/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent)||/iP(hone|ad|od)/.test(navigator.userAgent);
    var mobile=W.matchMedia('(max-width:820px)').matches;
    var webm=!safari&&!mobile&&vid.canPlayType('video/webm; codecs="av01.0.05M.08"');
    var base='assets/video/b-threads';
    var tries=mobile?['-m.mp4','.mp4']:(webm?['.webm','.mp4']:['.mp4']);
    (function next(i){
      if(i>=tries.length)return;
      fetch(base+tries[i]).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(use).catch(function(){next(i+1)});
    })(0);
    function use(b){
      vid.src=URL.createObjectURL(b);
      vid.addEventListener('loadedmetadata',function(){
        dur=vid.duration||0;
        var p=vid.play();
        var done=function(){vid.pause();vid.currentTime=0;vidReady=true;vid.classList.add('on');setTimeout(function(){stage.classList.add('vready')},600)};
        if(p&&p.then)p.then(done,done);else done();
      },{once:true});
      vid.addEventListener('error',function(){vidReady=false;vid.classList.remove('on');stage.classList.remove('vready')});
      vid.load();
    }
  }
  if(D.readyState==='complete')setTimeout(loadVideo,300);else W.addEventListener('load',function(){setTimeout(loadVideo,300)});

  /* header turns dark over the light sections */
  var hd=qs('header'),lt=qs('.light');
  function hdr(){if(lt)hd.classList.toggle('dk',lt.getBoundingClientRect().top<44);hd.classList.toggle('sc',W.scrollY>40)}
  hdr();W.addEventListener('scroll',hdr,{passive:true});

  /* mobile menu */
  var bg=qs('.burger');
  function menu(open){hd.classList.toggle('open',open);bg.setAttribute('aria-expanded',open)}
  bg.addEventListener('click',function(e){e.stopPropagation();menu(!hd.classList.contains('open'))});
  qa('#mainnav a').forEach(function(a){a.addEventListener('click',function(){menu(false)})});
  D.addEventListener('click',function(e){if(hd.classList.contains('open')&&!hd.contains(e.target))menu(false)});
  D.addEventListener('keydown',function(e){if(e.key==='Escape'&&hd.classList.contains('open')){menu(false);bg.focus()}});
  W.addEventListener('scroll',function(){if(hd.classList.contains('open'))menu(false)},{passive:true});
  W.addEventListener('resize',function(){if(W.innerWidth>820)menu(false)});

  /* logo goes to top */
  qa('[data-top]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();W.scrollTo({top:0,behavior:reduce?'auto':'smooth'})})});

  /* in-page anchors scroll smoothly (done in script, so reload restore stays exact) */
  qa('a[href^="#"]:not([data-top])').forEach(function(a){a.addEventListener('click',function(e){
    var t=qs(a.getAttribute('href'));if(!t)return;e.preventDefault();
    t.scrollIntoView({behavior:reduce?'auto':'smooth'});
  })});

  /* tabs */
  var tabs=qa('[role=tab]');
  function pick(t,focus){
    tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;qs('#'+x.getAttribute('aria-controls')).classList.toggle('on',on)});
    if(focus)t.focus();
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){pick(t)});
    t.addEventListener('keydown',function(e){
      var n=null;if(e.key==='ArrowRight'||e.key==='ArrowDown')n=tabs[(i+1)%tabs.length];else if(e.key==='ArrowLeft'||e.key==='ArrowUp')n=tabs[(i+tabs.length-1)%tabs.length];else if(e.key==='Home')n=tabs[0];else if(e.key==='End')n=tabs[tabs.length-1];
      if(n){e.preventDefault();pick(n,true)}
    });
  });

  /* plan buttons fill the form and scroll to it */
  var plan=qs('#f-plan');
  qa('[data-plan]').forEach(function(b){b.addEventListener('click',function(){
    plan.value=b.getAttribute('data-plan');
    qs('#demo').scrollIntoView({behavior:reduce?'auto':'smooth'});
    setTimeout(function(){qs('#f-name').focus({preventScroll:true})},reduce?0:600);
  })});

  /* demo form */
  var form=qs('#demo-form'),ok=qs('#demo-ok');
  function setErr(id,msg){
    var f=qs('#f-'+id),e=qs('#e-'+id);e.textContent=msg;f.parentNode.classList.toggle('bad',!!msg);
    if(msg){f.setAttribute('aria-invalid','true');f.setAttribute('aria-describedby','e-'+id)}else{f.removeAttribute('aria-invalid');f.removeAttribute('aria-describedby')}
    return !msg;
  }
  var checks={
    name:function(v){return v.trim().length<2?'Введите имя.':''},
    email:function(v){return !v.trim()?'Введите рабочую почту.':(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())?'':'Проверьте адрес почты.')},
    size:function(v){return v?'':'Выберите размер компании.'}
  };
  Object.keys(checks).forEach(function(k){qs('#f-'+k).addEventListener('blur',function(){setErr(k,checks[k](this.value))});qs('#f-'+k).addEventListener('input',function(){if(this.parentNode.classList.contains('bad'))setErr(k,checks[k](this.value))})});
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var first=null;
    Object.keys(checks).forEach(function(k){var good=setErr(k,checks[k](qs('#f-'+k).value));if(!good&&!first)first=qs('#f-'+k)});
    if(first){first.focus();return}
    qs('#ok-name').textContent=qs('#f-name').value.trim().split(/\s+/)[0];
    form.hidden=true;ok.hidden=false;ok.focus();
  });
  qs('#ok-edit').addEventListener('click',function(){ok.hidden=true;form.hidden=false;qs('#f-name').focus()});

})();

(function(){var pl=document.querySelector('.plans'),dd=document.querySelector('.plan-dots');if(!pl||!dd)return;
var ar=pl.querySelectorAll('article'),is=dd.querySelectorAll('i'),tx=dd.querySelector('span');
function up(){var c=pl.scrollLeft+pl.clientWidth/2,b=0,bd=1e9;ar.forEach(function(a,i){var d=Math.abs(a.offsetLeft+a.offsetWidth/2-c);if(d<bd){bd=d;b=i}});
if(pl.scrollLeft+pl.clientWidth>=pl.scrollWidth-4)b=ar.length-1;
is.forEach(function(x,i){x.classList.toggle('on',i===b)});tx.textContent=(b+1)+' / '+ar.length}
pl.addEventListener('scroll',up,{passive:true});up()})();
