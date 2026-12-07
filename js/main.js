(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');

  // Mobile menu
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.querySelectorAll('#navLinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // "Request a sample" links preselect the stone in the form
  document.querySelectorAll('[data-stone]').forEach((a) =>
    a.addEventListener('click', () => {
      const radio = document.querySelector(`input[name="stone"][value="${a.dataset.stone}"]`);
      if (radio) radio.checked = true;
    })
  );

  // Lightbox
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');
  const lbClose = document.getElementById('lbClose');
  let lastFocus = null;

  const openLb = (src, cap) => {
    lastFocus = document.activeElement;
    lbImg.src = src;
    lbImg.alt = cap || '';
    lbCap.textContent = cap || '';
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('show'));
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  };
  const closeLb = () => {
    lb.classList.remove('show');
    document.body.style.overflow = '';
    setTimeout(() => { lb.hidden = true; lbImg.src = ''; }, 220);
    if (lastFocus) lastFocus.focus();
  };
  document.querySelectorAll('[data-lightbox]').forEach((el) =>
    el.addEventListener('click', () => openLb(el.dataset.lightbox, el.dataset.caption))
  );
  lbClose.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!lb.hidden) closeLb();
    else if (nav.classList.contains('open')) setMenu(false);
  });

  // Enquiry form: opens the visitor's email app with the enquiry written out
  const form = document.getElementById('enquiryForm');
  const status = document.getElementById('formStatus');
  const TO = 'hello@rrpavers.com';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name;
    const email = form.elements.email;
    let ok = true;
    [name, email].forEach((f) => {
      const valid = f.value.trim() && (f.type !== 'email' || /.+@.+\..+/.test(f.value));
      f.closest('.field').classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) { status.textContent = 'Add your name and a valid email'; return; }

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
    status.textContent = 'Your email app should open with the enquiry ready to send';
  });

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
