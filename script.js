(function () {
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  // barrinha de rolagem minimalista, a barra nativa fica escondida
  var ind = document.createElement('div');
  ind.className = 'scroll-ind';
  ind.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ind);
  var ticking = false, idleT, dragging = false, dragStartY = 0, dragStartScroll = 0;
  function updateInd() {
    ticking = false;
    var de = document.documentElement, vh = window.innerHeight;
    var dh = Math.max(de.scrollHeight, document.body.scrollHeight);
    if (dh <= vh + 4) { ind.classList.add('off'); return; }
    ind.classList.remove('off');
    var th = Math.max(44, vh * vh / dh);
    var y = (window.pageYOffset || de.scrollTop) / (dh - vh) * (vh - th);
    ind.style.height = th + 'px';
    ind.style.transform = 'translateY(' + y + 'px)';
    ind.classList.add('on');
    clearTimeout(idleT);
    idleT = setTimeout(function () { if (!dragging) ind.classList.remove('on'); }, 1100);
  }
  function reqInd() { if (!ticking) { ticking = true; requestAnimationFrame(updateInd); } }
  window.addEventListener('scroll', reqInd, { passive: true });
  window.addEventListener('resize', reqInd);
  window.addEventListener('load', reqInd);
  reqInd();

  // arrastar a barrinha para rolar a página
  var docEl = document.documentElement;
  ind.addEventListener('pointerdown', function (e) {
    dragging = true;
    dragStartY = e.clientY;
    dragStartScroll = window.pageYOffset || docEl.scrollTop;
    docEl.style.scrollBehavior = 'auto';
    ind.classList.add('drag', 'on');
    try { ind.setPointerCapture(e.pointerId); } catch (err) { }
    e.preventDefault();
  });
  ind.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var vh = window.innerHeight;
    var dh = Math.max(docEl.scrollHeight, document.body.scrollHeight);
    var th = ind.offsetHeight;
    var ratio = (dh - vh) / Math.max(1, vh - th);
    window.scrollTo(0, dragStartScroll + (e.clientY - dragStartY) * ratio);
  });
  var endDrag = function (e) {
    if (!dragging) return;
    dragging = false;
    docEl.style.scrollBehavior = '';
    ind.classList.remove('drag');
    try { ind.releasePointerCapture(e.pointerId); } catch (err) { }
    reqInd();
  };
  ind.addEventListener('pointerup', endDrag);
  ind.addEventListener('pointercancel', endDrag);

  // carrossel infinito
  var mTrack = document.querySelector('.marquee-track');
  if (mTrack) {
    var rmQ = false;
    try { rmQ = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    var baseGroup = mTrack.querySelector('.marquee-group');
    if (!rmQ && baseGroup) {
      var gw = 0, pos = 0, lastT = 0, hovering = false, rz, SPEED = 38;
      var buildLoop = function () {
        Array.prototype.slice.call(mTrack.querySelectorAll('.marquee-group.clone')).forEach(function (n) { n.parentNode.removeChild(n); });
        gw = baseGroup.getBoundingClientRect().width;
        if (!gw) return;
        var copies = Math.ceil(window.innerWidth / gw) + 1;
        for (var i = 0; i < copies; i++) {
          var cl = baseGroup.cloneNode(true);
          cl.className += ' clone';
          cl.setAttribute('aria-hidden', 'true');
          mTrack.appendChild(cl);
        }
        pos = pos % gw;
      };
      var tick = function (t) {
        if (!lastT) lastT = t;
        var dt = Math.min(64, t - lastT) / 1000; lastT = t;
        if (!hovering && gw) {
          pos += SPEED * dt;
          if (pos >= gw) pos -= gw;
          mTrack.style.transform = 'translate3d(' + (-pos) + 'px,0,0)';
        }
        requestAnimationFrame(tick);
      };
      buildLoop();
      window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(buildLoop, 150); });
      var mqBox = mTrack.parentNode;
      mqBox.addEventListener('mouseenter', function () { hovering = true; });
      mqBox.addEventListener('mouseleave', function () { hovering = false; });
      requestAnimationFrame(tick);
    }
  }

  // copiar e-mail + aviso na tela
  var toastEl = document.getElementById('toast'), toastT;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = '\u2713  ' + msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function fallbackCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(ta);
  }
  Array.prototype.slice.call(document.querySelectorAll('[data-copy]')).forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var txt = el.getAttribute('data-copy'), msg = el.getAttribute('data-toast') || 'Copied';
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(txt).catch(function () { fallbackCopy(txt); });
      } else { fallbackCopy(txt); }
      showToast(msg);
    });
  });

  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }

  function settle(el) {
    el.classList.remove('reveal');
    el.classList.remove('is-visible');
    el.style.animationDelay = '';
    el.style.opacity = '';
    el.style.transform = '';
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { settle(el); });
  } else {
    revealEls.forEach(function (el) {
      var parent = el.parentElement;
      var siblings = parent ? Array.prototype.filter.call(parent.children, function (c) {
        return c.classList.contains('reveal');
      }) : [el];
      var idx = siblings.indexOf(el);
      el.style.animationDelay = (Math.max(idx, 0) * 90) + 'ms';
      el.addEventListener('animationend', function () { settle(el); });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    revealEls.forEach(function (el) { io.observe(el); });
  }
})();
