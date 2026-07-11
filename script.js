(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav scroll state + progress bar ---------- */
  const nav = document.getElementById('nav');
  const progress = document.getElementById('scroll-progress');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 24);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById('nav-burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('menu-open');
    burger.classList.toggle('open', open);
  });
  nav.querySelectorAll('.nav-links a').forEach(a =>
    a.addEventListener('click', () => {
      nav.classList.remove('menu-open');
      burger.classList.remove('open');
    })
  );

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- Animated counters ---------- */
  const counters = document.querySelectorAll('.stat-num');
  const runCounter = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = target + suffix; return; }
    const dur = 1400; const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- Copy buttons ---------- */
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const old = btn.textContent;
        btn.textContent = 'Copied!'; btn.classList.add('copied');
        setTimeout(() => { btn.textContent = old; btn.classList.remove('copied'); }, 1600);
      } catch (_) { /* clipboard unavailable */ }
    });
  });

  /* ---------- Terminal typing animation ---------- */
  const tc = document.getElementById('terminal-content');
  if (tc) {
    const lines = [
      { t: '<span class="t-prompt">$</span> <span class="t-cmd">sarvam</span>', d: 60 },
      { t: '<span class="t-dim">  booting sovereign agent…</span>', d: 22 },
      { t: '<span class="t-accent">  ◢◤ Sarvam CLI</span> <span class="t-dim">· model</span> <span class="t-ok">sarvam/sarvam-m</span>', d: 22 },
      { t: '', d: 10 },
      { t: '<span class="t-blue">› build</span> <span class="t-cmd">add a /health endpoint with tests</span>', d: 40 },
      { t: '<span class="t-dim">  ↳ reading</span> <span class="t-cmd">src/server.ts</span>', d: 24 },
      { t: '<span class="t-dim">  ↳ writing</span> <span class="t-cmd">src/routes/health.ts</span>', d: 24 },
      { t: '<span class="t-dim">  ↳ writing</span> <span class="t-cmd">tests/health.test.ts</span>', d: 24 },
      { t: '<span class="t-ok">  ✓ 2 files created · 3 tests passing</span>', d: 24 },
      { t: '', d: 10 },
      { t: '<span class="t-dim">  [Tab] switch agent · plan ⇄ build</span>', d: 30 },
    ];
    const cursorHTML = '<span class="cursor"></span>';

    const typeLine = (html, speed) => new Promise((resolve) => {
      // strip tags to type char-by-char, then set final HTML
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      const text = tmp.textContent;
      let i = 0;
      const base = tc.dataset.acc || '';
      const step = () => {
        i++;
        tc.innerHTML = base + escapeHtml(text.slice(0, i)) + cursorHTML;
        if (i < text.length) { setTimeout(step, speed); }
        else { tc.dataset.acc = base + html + '\n'; tc.innerHTML = tc.dataset.acc + cursorHTML; resolve(); }
      };
      if (text.length === 0) { tc.dataset.acc = base + '\n'; tc.innerHTML = tc.dataset.acc + cursorHTML; resolve(); }
      else step();
    });

    const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

    const run = async () => {
      tc.dataset.acc = '';
      for (const ln of lines) {
        await typeLine(ln.t, reduceMotion ? 0 : ln.d);
        if (!reduceMotion) await new Promise((r) => setTimeout(r, 160));
      }
    };

    if (reduceMotion) {
      tc.innerHTML = lines.map((l) => l.t).join('\n');
    } else if ('IntersectionObserver' in window) {
      const tio = new IntersectionObserver((entries, obs) => {
        entries.forEach((e) => { if (e.isIntersecting) { run(); obs.disconnect(); } });
      }, { threshold: 0.4 });
      tio.observe(tc);
    } else { run(); }
  }

  /* ---------- Particle canvas ---------- */
  const canvas = document.getElementById('bg-canvas');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, particles = [];
    const COLORS = ['255,153,51', '25,179,107', '111,168,255'];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
      canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
      const count = Math.min(70, Math.floor((innerWidth * innerHeight) / 22000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.18 * dpr, vy: (Math.random() - 0.5) * 0.18 * dpr,
        r: (Math.random() * 1.6 + 0.6) * dpr,
        c: COLORS[(Math.random() * COLORS.length) | 0],
      }));
    };
    const LINK = 130;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.c + ',0.7)'; ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          const max = LINK * dpr;
          if (dist < max) {
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(' + p.c + ',' + (0.12 * (1 - dist / max)) + ')';
            ctx.lineWidth = dpr * 0.6; ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    };
    resize(); draw();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 200); });
  }

  /* ---------- Card tilt on pointer ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `translateY(-7px) perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
