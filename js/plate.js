/* ==========================================================================
   Laser plate: a red laser head traces cut paths across a steel plate,
   throwing sparks; cut parts drop out and leave through-holes.
   Used by 404.html (cuts "404") and coming-soon.html (part-cuts a logo).

   Markup contract (inside .plate):
     svg.plate__svg
       .plate__laser                 laser head group (positioned here)
       .part                         one cut job, run in DOM order
         .part__hole                 shown when the part falls out
         .part__cut                  traced in order (stroke-dash reveal)
         .part__slug                 dropped in order after the cuts
       data-until on a .part__cut    stop the trace part-way (0–1)
     canvas.plate__sparks            spark overlay, same box as the svg
     [data-plate-status]             optional live status text
     [data-plate-progress]           optional live percentage
     [data-plate-replay]             optional replay button
   ========================================================================== */
(function () {
  'use strict';

  var plate = document.querySelector('.plate');
  if (!plate) return;

  var svg = plate.querySelector('.plate__svg');
  var laser = plate.querySelector('.plate__laser');
  var canvas = plate.querySelector('.plate__sparks');
  var ctx = canvas.getContext('2d');
  var statusEl = document.querySelector('[data-plate-status]');
  var progressEl = document.querySelector('[data-plate-progress]');
  var replayBtn = document.querySelector('[data-plate-replay]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SPEED = 1050;         // svg units per second along the cut path
  var run = 0;              // bumps on replay so stale loops stop
  var sparks = [];
  var emitting = false;
  var emitPoint = null;
  var looping = false;
  var dpr = 1;

  /* --- Coming-soon: swap in the clicked network's logo -------------------- */
  var ICONS = {
    linkedin: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h3.96V21H3zM9.5 9.75h3.8v1.54h.05c.53-1 1.82-2.05 3.75-2.05 4 0 4.74 2.64 4.74 6.07V21h-3.96v-5.04c0-1.2-.02-2.75-1.68-2.75-1.68 0-1.94 1.31-1.94 2.66V21H9.5z',
    instagram: 'M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z'
  };

  function gearPath() {
    // 12-tooth gear with a bore, centred on 12,12 in a 24-unit box.
    var teeth = 12, ro = 10.4, ri = 8.4, d = '';
    for (var i = 0; i < teeth; i++) {
      var a = (i / teeth) * Math.PI * 2;
      var step = (Math.PI * 2) / teeth;
      var pts = [
        [ri, a], [ro, a + step * 0.12], [ro, a + step * 0.42], [ri, a + step * 0.54]
      ];
      pts.forEach(function (p, j) {
        var x = (12 + p[0] * Math.cos(p[1])).toFixed(2);
        var y = (12 + p[0] * Math.sin(p[1])).toFixed(2);
        d += (i === 0 && j === 0 ? 'M' : 'L') + x + ' ' + y + ' ';
      });
    }
    d += 'Z M15.6 12a3.6 3.6 0 1 0 -7.2 0a3.6 3.6 0 1 0 7.2 0Z';
    return d;
  }

  var iconGroup = svg.querySelector('[data-plate-icon]');
  if (iconGroup) {
    var on = new URLSearchParams(window.location.search).get('on');
    var d = ICONS[on] || gearPath();
    var ghost = iconGroup.querySelector('.part__ghost');
    var job = iconGroup.querySelector('.part');
    var tmpl = job.querySelector('.part__cut');
    var stopAt = parseFloat(tmpl.getAttribute('data-until') || '1');
    ghost.setAttribute('d', d);

    // One cut path per closed outline, so each can be traced (and stopped)
    // on its own. A relative "m" after "z" is relative to the previous
    // outline's start point, so rewrite it as an absolute "M".
    var subs = d.match(/[Mm][^Mm]*/g);
    var cuts = [];
    var prevStart = { x: 0, y: 0 };
    subs.forEach(function (sd, i) {
      if (sd[0] === 'm' && i > 0) {
        var nums = sd.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/i);
        var rest = sd.slice(1).replace(/^\s*-?\d*\.?\d+(?:e-?\d+)?[\s,]*/i, '');
        var dy = parseFloat(rest);
        rest = rest.replace(/^-?\d*\.?\d+(?:e-?\d+)?/i, '');
        rest = rest.replace(/^[\s,]+/, '');
        // Numbers straight after a moveto are implicit relative linetos.
        if (/^[-\d.]/.test(rest)) rest = 'l' + rest;
        sd = 'M' + (prevStart.x + parseFloat(nums[0])) + ' ' + (prevStart.y + dy) + ' ' + rest;
      }
      var c = tmpl.cloneNode(false);
      c.removeAttribute('data-until');
      c.setAttribute('d', sd);
      job.appendChild(c);
      var p0 = c.getPointAtLength(0);
      prevStart = { x: p0.x, y: p0.y };
      cuts.push(c);
    });
    job.removeChild(tmpl);

    // Spread the stop point across the outlines by length.
    var total = cuts.reduce(function (n, c) { return n + c.getTotalLength(); }, 0);
    var budget = total * stopAt;
    var before = 0;
    cuts.forEach(function (c) {
      var len = c.getTotalLength();
      var take = Math.max(0, Math.min(len, budget - before));
      c.setAttribute('data-until', String(take / len));
      c.setAttribute('data-before', String(before));
      c.setAttribute('data-total', String(total));
      before += len;
    });
    job.classList.add('part--wip');

    // Fit the logo into the area described by data-fit="x y w h".
    var fit = iconGroup.getAttribute('data-fit').split(' ').map(Number);
    var box = ghost.getBBox();
    var s = Math.min(fit[2] / box.width, fit[3] / box.height);
    var tx = fit[0] + (fit[2] - box.width * s) / 2 - box.x * s;
    var ty = fit[1] + (fit[3] - box.height * s) / 2 - box.y * s;
    iconGroup.setAttribute('transform', 'translate(' + tx + ' ' + ty + ') scale(' + s + ')');
    // Keep line weights the same as the rest of the plate despite the scale.
    iconGroup.querySelectorAll('path').forEach(function (p) {
      var w = parseFloat(p.getAttribute('data-w') || '2');
      p.style.strokeWidth = String(w / s);
      if (p.classList.contains('part__ghost')) p.style.strokeDasharray = (6 / s) + ' ' + (5 / s);
    });
  }

  /* --- Geometry helpers --------------------------------------------------- */

  function toPlate(el, pt) {
    // Element-local point -> root svg user space.
    var m = svg.getScreenCTM().inverse().multiply(el.getScreenCTM());
    var p = svg.createSVGPoint();
    p.x = pt.x; p.y = pt.y;
    return p.matrixTransform(m);
  }

  function toCanvas(pt) {
    var p = svg.createSVGPoint();
    p.x = pt.x; p.y = pt.y;
    var sp = p.matrixTransform(svg.getScreenCTM());
    var r = canvas.getBoundingClientRect();
    return { x: (sp.x - r.left) * dpr, y: (sp.y - r.top) * dpr };
  }

  function moveLaser(pt) {
    laser.setAttribute('transform', 'translate(' + pt.x.toFixed(2) + ' ' + pt.y.toFixed(2) + ')');
  }

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
  }

  /* --- Sparks ------------------------------------------------------------- */

  function emit(n) {
    if (!emitPoint) return;
    var c = toCanvas(emitPoint);
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
      var sp = (90 + Math.random() * 260) * dpr;
      sparks.push({
        x: c.x, y: c.y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.7,
        life: 1, decay: 1.6 + Math.random() * 1.8
      });
    }
    startLoop();
  }

  var last = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (emitting) emit(3);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.vy += 900 * dpr * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, s.life * 1.4);
      ctx.strokeStyle = s.life > 0.6 ? '#FFF4D6' : (s.life > 0.3 ? '#FFB347' : '#F8030C');
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (sparks.length || emitting) {
      requestAnimationFrame(frame);
    } else {
      looping = false;
      last = 0;
    }
  }

  function startLoop() {
    if (looping) return;
    looping = true;
    requestAnimationFrame(frame);
  }

  /* --- Sequencing --------------------------------------------------------- */

  function wait(ms, id) {
    return new Promise(function (res, rej) {
      setTimeout(function () { id === run ? res() : rej(); }, ms);
    });
  }

  function tween(ms, fn, id) {
    return new Promise(function (res, rej) {
      var t0 = performance.now();
      function tick(now) {
        if (id !== run) return rej();
        var p = Math.min(1, (now - t0) / ms);
        fn(p);
        if (p < 1) requestAnimationFrame(tick); else res();
      }
      requestAnimationFrame(tick);
    });
  }

  function travel(to, id) {
    // Rapid, laser-off move between cuts.
    var from = laser.__pt || to;
    laser.classList.remove('is-firing');
    return tween(180, function (p) {
      var e = p * (2 - p);
      var pt = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      laser.__pt = pt;
      moveLaser(pt);
    }, id);
  }

  function trace(path, id) {
    var len = path.getTotalLength();
    var until = parseFloat(path.getAttribute('data-until') || '1');
    path.style.strokeDasharray = len + ' ' + len;
    path.style.strokeDashoffset = String(len);
    if (until <= 0) return Promise.resolve();
    var before = parseFloat(path.getAttribute('data-before') || '0');
    var total = parseFloat(path.getAttribute('data-total') || String(len));
    var start = toPlate(path, path.getPointAtLength(0));
    return travel(start, id).then(function () {
      laser.classList.add('is-firing');
      emitting = true;
      startLoop();
      return tween((len * until) / SPEED * 1000, function (p) {
        var at = len * until * p;
        path.style.strokeDashoffset = String(len - at);
        var pt = toPlate(path, path.getPointAtLength(at));
        laser.__pt = pt;
        emitPoint = pt;
        moveLaser(pt);
        if (progressEl) progressEl.textContent = Math.round((before + at) / total * 100) + '%';
      }, id);
    }).then(function () {
      if (until >= 1) path.classList.add('is-done');
      // Keep sparks going across outlines of a job that stops part-way.
      if (!path.closest('.part--wip')) emitting = false;
    });
  }

  function cutPart(part, id) {
    var cuts = [].slice.call(part.querySelectorAll('.part__cut'));
    var chain = Promise.resolve();
    cuts.forEach(function (c) { chain = chain.then(function () { return trace(c, id); }); });
    return chain.then(function () {
      var slugs = [].slice.call(part.querySelectorAll('.part__slug'));
      if (!slugs.length) return;
      return wait(60, id).then(function () {
        part.classList.add('is-cut');
        slugs.forEach(function (s, i) {
          setTimeout(function () { if (id === run) s.classList.add('is-dropped'); }, i * 140);
        });
      });
    });
  }

  function setStatus(t) { if (statusEl) statusEl.textContent = t; }

  function reset() {
    plate.querySelectorAll('.part').forEach(function (p) { p.classList.remove('is-cut'); });
    plate.querySelectorAll('.part__slug').forEach(function (s) { s.classList.remove('is-dropped'); });
    plate.querySelectorAll('.part__cut').forEach(function (c) {
      c.classList.remove('is-done');
      var len = c.getTotalLength();
      c.style.strokeDasharray = len + ' ' + len;
      c.style.strokeDashoffset = String(len);
    });
    laser.classList.remove('is-firing', 'is-idle', 'is-on');
    emitting = false;
    if (progressEl) progressEl.textContent = '0%';
  }

  function finishInstantly() {
    plate.querySelectorAll('.part__cut').forEach(function (c) {
      var len = c.getTotalLength();
      var until = parseFloat(c.getAttribute('data-until') || '1');
      c.style.strokeDasharray = len + ' ' + len;
      c.style.strokeDashoffset = String(len * (1 - until));
      if (until >= 1) c.classList.add('is-done');
      if (until > 0 && until < 1) {
        var pt = toPlate(c, c.getPointAtLength(len * until));
        moveLaser(pt);
        laser.classList.add('is-on', 'is-idle');
        var before = parseFloat(c.getAttribute('data-before') || '0');
        var total = parseFloat(c.getAttribute('data-total') || String(len));
        if (progressEl) progressEl.textContent = Math.round((before + len * until) / total * 100) + '%';
      }
    });
    plate.querySelectorAll('.part').forEach(function (p) {
      if (p.querySelector('.part__slug')) p.classList.add('is-cut');
    });
    plate.querySelectorAll('.part__slug').forEach(function (s) { s.classList.add('is-dropped'); });
    setStatus(plate.getAttribute('data-done-status') || '');
  }

  var idleTimer = null;

  function start() {
    run++;
    var id = run;
    clearInterval(idleTimer);
    reset();
    if (reduce) { finishInstantly(); return; }
    setStatus(plate.getAttribute('data-run-status') || 'Cutting');
    if (replayBtn) replayBtn.disabled = true;
    laser.classList.add('is-on');
    var parts = [].slice.call(plate.querySelectorAll('.part'));
    var chain = wait(350, id);
    parts.forEach(function (p) { chain = chain.then(function () { return cutPart(p, id); }); });
    chain.then(function () {
      var partial = plate.querySelector('.part--wip');
      if (partial) {
        // Job paused part-way: keep the head parked and spitting the odd spark.
        emitting = false;
        laser.classList.remove('is-firing');
        laser.classList.add('is-idle');
        idleTimer = setInterval(function () { if (!document.hidden) emit(6); }, 1100);
      } else {
        laser.classList.remove('is-on');
      }
      setStatus(plate.getAttribute('data-done-status') || '');
      if (replayBtn) replayBtn.disabled = false;
    }).catch(function () { /* superseded by a replay */ });
  }

  sizeCanvas();
  window.addEventListener('resize', sizeCanvas);
  if (replayBtn) replayBtn.addEventListener('click', start);

  // Start when the plate is on screen (it is, on load, but this also covers
  // tiny viewports where the copy pushes it below the fold).
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); start(); }
    }, { threshold: 0.35 });
    io.observe(plate);
  } else {
    start();
  }
})();
