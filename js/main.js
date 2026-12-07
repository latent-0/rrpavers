(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Mobile menu
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    nav.classList.remove('is-hidden');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.querySelectorAll('#navLinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // Hero headline: wrap each word so it can rise out of a mask
  const h1 = document.querySelector('.hero h1');
  if (h1 && !reduce) {
    const words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.innerHTML = words
      .map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`)
      .join(' ');
  }

  // Hero slabs drift a few pixels with the cursor
  const hero = document.querySelector('.hero');
  const shelf = document.querySelector('.shelf');
  if (hero && shelf && finePointer && !reduce) {
    let raf = 0;
    hero.addEventListener('mousemove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        shelf.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        shelf.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
    });
    hero.addEventListener('mouseleave', () => {
      shelf.style.setProperty('--mx', 0);
      shelf.style.setProperty('--my', 0);
    });
  }

  // Scroll reveals
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion');
    const groups = [
      ['.kicker', 0],
      ['.section-head h2, .section-head p, .enq-intro h2, .enq-intro p, .enq-intro dl', 70],
      ['.about-text', 0],
      ['.points li', 90],
      ['.plate-img', 0],
      ['.stone-body h3, .stone-line, .stone-desc, .finishes, .placard, .stone-body > .text-link', 60],
      ['.mount', 80],
      ['.print', 90],
      ['.ledger li', 80],
      ['.sheet', 0],
      ['.form', 0],
    ];
    const seen = new Set();
    groups.forEach(([sel, step]) => {
      const byParent = new Map();
      document.querySelectorAll(sel).forEach((el) => {
        if (seen.has(el) || el.closest('.hero, .nav, .footer')) return;
        seen.add(el);
        const n = byParent.get(el.parentElement) || 0;
        byParent.set(el.parentElement, n + 1);
        el.classList.add('reveal');
        el.style.setProperty('--d', `${Math.min(n * step, 480)}ms`);
      });
    });
    // a clipped element measures as invisible, so plates are watched through their frame
    const watched = new Map();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        (watched.get(en.target) || en.target).classList.add('in');
        io.unobserve(en.target);
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    seen.forEach((el) => {
      const target = el.matches('.plate-img') ? el.parentElement : el;
      watched.set(target, el);
      io.observe(target);
    });
  }

  // Loupe on the large stone plates
  if (finePointer) {
    document.querySelectorAll('.plate-img').forEach((btn) => {
      const img = btn.querySelector('img');
      if (!img) return;
      const loupe = document.createElement('span');
      loupe.className = 'loupe';
      loupe.setAttribute('aria-hidden', 'true');
      loupe.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      const hint = document.createElement('span');
      hint.className = 'loupe-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'Click to see the full slab';
      btn.append(loupe, hint);
      btn.classList.add('has-loupe');
      const Z = 2.6;
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        loupe.style.left = `${x}px`;
        loupe.style.top = `${y}px`;
        loupe.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
        loupe.style.backgroundPosition = `${-(x * Z - 84)}px ${-(y * Z - 84)}px`;
      });
    });
  }

  // Nav: progress line, hide on the way down, show on the way up, mark the current section
  const bar = nav.querySelector('.nav-progress');
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    if (!nav.classList.contains('open') && !reduce) {
      if (y > 400 && y > lastY + 4) nav.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 400) nav.classList.remove('is-hidden');
    }
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));

  const links = [...document.querySelectorAll('#navLinks a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${en.target.id}`));
      }),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((s) => spy.observe(s));
  }

  // "Request a sample" links preselect the stone and flash it
  document.querySelectorAll('[data-stone]').forEach((a) =>
    a.addEventListener('click', () => {
      const radio = document.querySelector(`input[name="stone"][value="${a.dataset.stone}"]`);
      if (!radio) return;
      radio.checked = true;
      const pick = radio.closest('.pick');
      if (pick && !reduce) {
        setTimeout(() => {
          pick.classList.remove('flash');
          void pick.offsetWidth;
          pick.classList.add('flash');
        }, 700);
      }
    })
  );

  // Lightbox with previous / next
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');
  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const lbCount = document.getElementById('lbCount');
  const items = [...document.querySelectorAll('[data-lightbox]')];
  let idx = 0;
  let lastFocus = null;

  const show = (i, animate) => {
    idx = (i + items.length) % items.length;
    const el = items[idx];
    const set = () => {
      lbImg.src = el.dataset.lightbox;
      lbImg.alt = el.dataset.caption || '';
      lbCap.textContent = el.dataset.caption || '';
      lbCount.textContent = `${idx + 1} / ${items.length}`;
    };
    if (!animate || reduce) { set(); return; }
    lbImg.classList.add('swap');
    setTimeout(() => {
      set();
      const done = () => lbImg.classList.remove('swap');
      if (lbImg.complete) requestAnimationFrame(done);
      else lbImg.addEventListener('load', done, { once: true });
    }, 180);
  };
  const openLb = (i) => {
    lastFocus = document.activeElement;
    show(i, false);
    lb.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('show')));
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  };
  const closeLb = () => {
    lb.classList.remove('show');
    document.body.style.overflow = '';
    setTimeout(() => { lb.hidden = true; lbImg.src = ''; }, 220);
    if (lastFocus) lastFocus.focus();
  };
  items.forEach((el, i) => el.addEventListener('click', () => openLb(i)));
  lbClose.addEventListener('click', closeLb);
  lbPrev.addEventListener('click', () => show(idx - 1, true));
  lbNext.addEventListener('click', () => show(idx + 1, true));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (!lb.hidden) {
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') show(idx - 1, true);
      else if (e.key === 'ArrowRight') show(idx + 1, true);
      return;
    }
    if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false);
  });

  // Footer wordmark: the slab cycles through the stones while hovered
  const wm = document.querySelector('.wordmark');
  const wmSlab = document.querySelector('.wm-slab');
  if (wm && wmSlab && !reduce) {
    const tex = ['tandur-yellow', 'kadapa-black', 'tandur-blue', 'kurnool-grey']
      .map((k) => `url("assets/img/${k}-texture.jpg")`);
    let t = 0;
    let timer = null;
    wm.addEventListener('mouseenter', () => {
      timer = setInterval(() => { t = (t + 1) % tex.length; wmSlab.style.backgroundImage = tex[t]; }, 650);
    });
    wm.addEventListener('mouseleave', () => {
      clearInterval(timer);
      t = 0;
      wmSlab.style.backgroundImage = '';
    });
  }

  // Enquiry form: opens the visitor's email app with the enquiry written out
  const form = document.getElementById('enquiryForm');
  const status = document.getElementById('formStatus');
  const TO = 'hello@rrpavers.com';
  const say = (msg) => {
    status.textContent = msg;
    status.classList.remove('pop');
    void status.offsetWidth;
    status.classList.add('pop');
  };

  form.querySelectorAll('input').forEach((f) =>
    f.addEventListener('input', () => f.closest('.field')?.classList.remove('invalid'))
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name;
    const email = form.elements.email;
    let ok = true;
    [name, email].forEach((f) => {
      const field = f.closest('.field');
      const valid = f.value.trim() && (f.type !== 'email' || /.+@.+\..+/.test(f.value));
      field.classList.remove('invalid');
      if (!valid) { void field.offsetWidth; field.classList.add('invalid'); ok = false; }
    });
    if (!ok) { say('Add your name and a valid email'); (name.value.trim() ? email : name).focus(); return; }

    const stone = (form.querySelector('input[name="stone"]:checked') || {}).value || 'Not sure yet';
    const interests = [...form.querySelectorAll('input[name="interest"]:checked')].map((i) => i.value);
    const lines = [
      `Name: ${name.value.trim()}`,
      `Email: ${email.value.trim()}`,
      `Stone: ${stone}`,
      interests.length ? `I'd like: ${interests.join(', ')}` : null,
      form.elements.area.value ? `Approximate area: ${form.elements.area.value} m²` : null,
      form.elements.use.value ? `Where it will be used: ${form.elements.use.value}` : null,
      '',
      form.elements.message.value,
    ].filter((l) => l !== null);

    const subject = `Enquiry: ${stone}, ${name.value.trim()}`;
    window.location.href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    say('Your email app should open with the enquiry ready to send');
  });

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
