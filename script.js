// Dimora del Gufo — interazioni leggere
(function () {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  // Menu trasparente sopra l'hero, chiaro dopo lo scorrimento
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
    // il pulsante WhatsApp fisso compare solo dopo l'hero, che ha già il suo
    const contatti = document.getElementById('contatti');
    const inContatti = contatti && contatti.getBoundingClientRect().top < window.innerHeight * 0.7;
    document.body.classList.toggle('past-hero', window.scrollY > window.innerHeight * 0.6 && !inContatti);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', onScroll);
  window.addEventListener('pageshow', onScroll);

  // Menu mobile
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }));

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle.click(); toggle.focus(); } });

  // Anno nel piè di pagina sempre aggiornato
  const anno = () => document.querySelectorAll('.anno').forEach(a => { a.textContent = new Date().getFullYear(); });
  anno(); document.addEventListener('lingua', anno);

  // Recensioni: scorrimento automatico + a mano (dito, trascinamento, frecce, tastiera)
  const track = document.getElementById('rvTrack');
  if (track) {
    const cards = [...track.querySelectorAll('.rv')];
    const box0 = track.parentNode;
    const count = document.getElementById('rvCount');
    cards.forEach(c => { const p = c.querySelector('.rv-text'); if (p.textContent.length < 140) p.classList.add('short'); });
    let cur = 0, timer;
    // avanza da solo solo mentre si vede: altrimenti, cambiando altezza, farebbe saltare la pagina a chi legge più sotto
    let visibile = !('IntersectionObserver' in window);
    if (!visibile) new IntersectionObserver(e => { visibile = e[e.length - 1].isIntersecting; }, { threshold: 0.4 }).observe(box0);
    // tempo di lettura in base alla lunghezza: minimo 7 s, circa 70 ms a carattere, massimo 30 s
    const durata = i => Math.min(30000, Math.max(7000, 3000 + cards[i].querySelector('.rv-text').textContent.length * 70));
    const fit = () => { track.style.height = cards[cur].offsetHeight + 'px'; };
    const setCur = i => { cur = i; count.textContent = (i + 1) + ' / ' + cards.length; fit(); };
    const go = i => { i = (i + cards.length) % cards.length; track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: 'smooth' }); setCur(i); };
    // un solo orologio: dopo ogni gesto riparte da capo, con qualche secondo in più per leggere
    const plan = (extra = 0) => { clearTimeout(timer); timer = setTimeout(() => { if (visibile) go(cur + 1); plan(); }, durata(cur) + extra); };
    const manual = () => plan(4000);
    document.getElementById('rvPrev').addEventListener('click', () => { go(cur - 1); manual(); });
    document.getElementById('rvNext').addEventListener('click', () => { go(cur + 1); manual(); });
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(cur + 1); manual(); } if (e.key === 'ArrowLeft') { go(cur - 1); manual(); } });
    let st;
    track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== cur && cards[i]) { setCur(i); manual(); }
    }, 120); }, { passive: true });
    track.addEventListener('touchstart', manual, { passive: true });
    track.addEventListener('touchend', manual, { passive: true });
    track.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) manual(); }, { passive: true });
    // trascinamento col mouse sul PC
    let dragX = null, dragL = 0;
    track.addEventListener('mousedown', e => { dragX = e.pageX; dragL = track.scrollLeft; track.classList.add('dragging'); clearTimeout(timer); });
    window.addEventListener('mousemove', e => { if (dragX !== null) track.scrollLeft = dragL - (e.pageX - dragX); });
    window.addEventListener('mouseup', e => {
      if (dragX === null) return;
      const dx = e.pageX - dragX; dragX = null; track.classList.remove('dragging');
      go(Math.abs(dx) > 50 ? cur + (dx < 0 ? 1 : -1) : cur); manual();
    });
    window.addEventListener('resize', () => { track.scrollLeft = cards[cur].offsetLeft - track.offsetLeft; fit(); });
    window.addEventListener('load', fit);
    setCur(0); plan();
  }

  // Apertura: il video si vede intero, i lati vuoti sono riempiti dallo stesso video sfocato
  const heroV = document.querySelector('.hero-media video');
  const heroC = document.querySelector('.hero-blur');
  if (heroV && heroC && heroC.getContext) {
    const ctx = heroC.getContext('2d');
    const size = () => { const r = heroC.parentNode.getBoundingClientRect(); heroC.width = 48; heroC.height = Math.max(1, Math.round(48 * r.height / r.width)); };
    let last = 0;
    const draw = t => {
      if (!heroV.paused && heroV.readyState >= 2 && t - last > 80) {
        last = t;
        const vw = heroV.videoWidth, vh = heroV.videoHeight, cw = heroC.width, ch = heroC.height;
        const s = Math.max(cw / vw, ch / vh), w = vw * s, h = vh * s;
        try { ctx.drawImage(heroV, (cw - w) / 2, (ch - h) / 2, w, h); } catch (e) {}
      }
      requestAnimationFrame(draw);
    };
    size(); window.addEventListener('resize', size); requestAnimationFrame(draw);
  }

  // Musica: la canzone sta in un file audio a parte, il video d'apertura è sempre muto. Parte appena si apre il sito; se il browser blocca l'audio
  // automatico (succede su molti telefoni e browser), parte al primo tocco, clic o tasto sulla pagina
  const canzone = document.getElementById('canzone');
  let musica = false, spentaDaUtente = false;
  const btnM = document.getElementById('soundBtn');
  if (btnM && !canzone) btnM.hidden = true;
  const setMusica = on => {
    musica = on;
    if (!canzone) return;
    if (on) canzone.play().catch(() => { if (canzone.paused) { musica = false; aggiornaBtn(); } });
    else canzone.pause();
    aggiornaBtn();
  };
  const aggiornaBtn = () => { if (btnM) { btnM.classList.toggle('on', musica); btnM.setAttribute('aria-pressed', musica); btnM.setAttribute('aria-label', (window.T || String)(musica ? 'Spegni la musica' : 'Accendi la musica')); } };
  document.addEventListener('lingua', () => aggiornaBtn());
  if (btnM) btnM.addEventListener('click', e => { e.stopPropagation(); spentaDaUtente = musica; setMusica(!musica); });
  const primoGesto = e => {
    if (btnM && btnM.contains(e.target)) return;
    // resta in ascolto finché la musica non parte davvero (il primo tocco a volte non basta al browser)
    if (!spentaDaUtente && !musica) setMusica(true);
  };
  const GESTI = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'];
  GESTI.forEach(t => document.addEventListener(t, primoGesto, true));
  // tentativo all'apertura: se il browser lo permette la musica parte subito
  if (canzone) {
    setMusica(true);
    setTimeout(() => { if (musica && canzone.paused) { musica = false; aggiornaBtn(); } }, 600);
  }
  // se si cambia scheda o app la musica si ferma, e riprende al ritorno
  document.addEventListener('visibilitychange', () => { if (canzone && musica) { if (document.hidden) canzone.pause(); else canzone.play().catch(() => {}); } });

  // Gallerie delle stanze: video a 360° e foto si scambiano dalle miniature, dalle frecce o scorrendo col dito
  document.querySelectorAll('.gal').forEach(g => {
    const items = [...g.querySelectorAll('.gal-item')];
    const ths = [...g.querySelectorAll('.gal-th')];
    if (items.length < 2) return;
    let cur = items.findIndex(i => i.classList.contains('is-on'));
    const show = i => {
      i = (i + items.length) % items.length;
      items[cur].classList.remove('is-on'); if (ths[cur]) ths[cur].classList.remove('is-on');
      if (items[cur].tagName === 'VIDEO') items[cur].pause();
      cur = i;
      items[cur].classList.add('is-on'); if (ths[cur]) { ths[cur].classList.add('is-on'); ths[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      if (items[cur].tagName === 'VIDEO') items[cur].play().catch(() => {});
    };
    ths.forEach((t, i) => t.addEventListener('click', () => show(i)));
    const prev = g.querySelector('.gal-prev'), next = g.querySelector('.gal-next');
    if (prev) prev.addEventListener('click', () => show(cur - 1));
    if (next) next.addEventListener('click', () => show(cur + 1));
    const stage = g.querySelector('.gal-stage');
    let x0 = null, y0 = 0;
    stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  });

  // Video: partono solo quando sono visibili
  const vids = document.querySelectorAll('video');
  if (vids.length && 'IntersectionObserver' in window) {
    const vo = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { if (!e.target.classList.contains('gal-item') || e.target.classList.contains('is-on')) e.target.play().catch(() => {}); }
        else e.target.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(v => vo.observe(v));
  }

  // Mappa di Google: si carica solo quando il visitatore la chiede (privacy)
  const mapBtn = document.getElementById('mapBtn');
  if (mapBtn) mapBtn.addEventListener('click', () => {
    const box = document.getElementById('mappa');
    const f = document.createElement('iframe');
    f.src = box.dataset.src; f.title = (window.T || String)('Mappa: Dimora del Gufo, Contrada Donnagnora, Ostuni');
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    box.innerHTML = ''; box.appendChild(f);
  });

  // Informativa privacy in una finestra sopra la pagina
  const priv = document.getElementById('privacy');
  const privBtn = document.getElementById('privacyBtn');
  if (priv && privBtn) {
    privBtn.addEventListener('click', () => { if (priv.showModal) priv.showModal(); else priv.setAttribute('open', ''); });
    document.getElementById('privacyClose').addEventListener('click', () => { if (priv.close) priv.close(); else priv.removeAttribute('open'); });
    priv.addEventListener('click', e => { if (e.target === priv && priv.close) priv.close(); });
  }

  // Comparsa morbida allo scorrimento
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  items.forEach(el => io.observe(el));
})();
