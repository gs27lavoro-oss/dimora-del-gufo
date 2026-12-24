// Dimora del Gufo — lingue del sito: italiano (testo della pagina), inglese, francese, spagnolo, tedesco.
// Le traduzioni stanno in DIZ: la chiave è il testo italiano esatto, poi [inglese, francese, spagnolo, tedesco].
// Le recensioni restano sempre nella lingua originale in cui sono state scritte.
(function () {
  const LINGUE = ['it', 'en', 'fr', 'es', 'de'];
  const DIZ = window.DIZ_GUFO || {};
  const PAESI = {
    'Italia': ['Italy', 'Italie', 'Italia', 'Italien'],
    'Svizzera': ['Switzerland', 'Suisse', 'Suiza', 'Schweiz'],
    'Irlanda': ['Ireland', 'Irlande', 'Irlanda', 'Irland'],
    'Francia': ['France', 'France', 'Francia', 'Frankreich'],
    'Regno Unito': ['United Kingdom', 'Royaume-Uni', 'Reino Unido', 'Vereinigtes Königreich'],
    'Portogallo': ['Portugal', 'Portugal', 'Portugal', 'Portugal'],
    'Bulgaria': ['Bulgaria', 'Bulgarie', 'Bulgaria', 'Bulgarien'],
    'Paesi Bassi': ['Netherlands', 'Pays-Bas', 'Países Bajos', 'Niederlande'],
    'Germania': ['Germany', 'Allemagne', 'Alemania', 'Deutschland'],
    'Brasile': ['Brazil', 'Brésil', 'Brasil', 'Brasilien'],
    'Stati Uniti': ['United States', 'États-Unis', 'Estados Unidos', 'USA'],
    'Svezia': ['Sweden', 'Suède', 'Suecia', 'Schweden'],
    'Austria': ['Austria', 'Autriche', 'Austria', 'Österreich'],
    'Belgio': ['Belgium', 'Belgique', 'Bélgica', 'Belgien'],
    'Spagna': ['Spain', 'Espagne', 'España', 'Spanien'],
    'Polonia': ['Poland', 'Pologne', 'Polonia', 'Polen'],
    'Danimarca': ['Denmark', 'Danemark', 'Dinamarca', 'Dänemark'],
    'Norvegia': ['Norway', 'Norvège', 'Noruega', 'Norwegen'],
    'Finlandia': ['Finland', 'Finlande', 'Finlandia', 'Finnland'],
    'Repubblica Ceca': ['Czech Republic', 'République tchèque', 'República Checa', 'Tschechien'],
    'Romania': ['Romania', 'Roumanie', 'Rumanía', 'Rumänien'],
    'Ungheria': ['Hungary', 'Hongrie', 'Hungría', 'Ungarn'],
    'Grecia': ['Greece', 'Grèce', 'Grecia', 'Griechenland'],
    'Canada': ['Canada', 'Canada', 'Canadá', 'Kanada'],
    'Australia': ['Australia', 'Australie', 'Australia', 'Australien'],
    'Argentina': ['Argentina', 'Argentine', 'Argentina', 'Argentinien']
  };
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const ESCLUSI = '.rv-text, .rv-meta, script, style, svg, select, .tel, .brand-name';
  const ATTR = ['alt', 'aria-label', 'title'];
  const testi = [], attributi = [], paesi = [];
  let cur = 'it';
  window.__gufoMancanti = [];

  // traduzione di una frase italiana (usata anche da script.js)
  window.T = s => {
    if (cur === 'it') return s;
    const t = DIZ[norm(s)];
    return t ? t[LINGUE.indexOf(cur) - 1] : s;
  };

  const raccogli = () => {
    const tutti = document.querySelectorAll('body *, title');
    tutti.forEach(el => {
      if (el.closest(ESCLUSI)) return;
      const diretto = [...el.childNodes].some(n => n.nodeType === 3 && /[A-Za-zÀ-ÿ]/.test(n.nodeValue));
      if (diretto && !testi.some(x => x.el.contains(el))) testi.push({ el, orig: el.innerHTML });
    });
    document.querySelectorAll('[alt], [aria-label], [title]').forEach(el => {
      if (el.closest('.rv-text') || el.id === 'soundBtn') return;
      ATTR.forEach(a => { const v = el.getAttribute(a); if (v && /[A-Za-zÀ-ÿ]/.test(v)) attributi.push({ el, a, orig: v }); });
    });
    const md = document.querySelector('meta[name="description"]');
    if (md) attributi.push({ el: md, a: 'content', orig: md.content });
    document.querySelectorAll('.rv-meta span:first-child').forEach(el => {
      const m = /^(.*) · (.+)$/.exec(el.textContent);
      if (m && PAESI[m[2]]) paesi.push({ el, nome: m[1], paese: m[2] });
    });
  };

  const applica = lingua => {
    cur = LINGUE.includes(lingua) ? lingua : 'it';
    const i = LINGUE.indexOf(cur) - 1;
    const mancanti = [];
    testi.forEach(x => {
      if (cur === 'it') { x.el.innerHTML = x.orig; return; }
      const t = DIZ[norm(x.orig)];
      if (t && t[i]) x.el.innerHTML = t[i]; else { x.el.innerHTML = x.orig; mancanti.push(norm(x.orig)); }
    });
    attributi.forEach(x => {
      if (cur === 'it') { x.el.setAttribute(x.a, x.orig); return; }
      const t = DIZ[norm(x.orig)];
      if (t && t[i]) x.el.setAttribute(x.a, t[i]); else { x.el.setAttribute(x.a, x.orig); mancanti.push(norm(x.orig)); }
    });
    paesi.forEach(x => { x.el.textContent = x.nome + ' · ' + (cur === 'it' ? x.paese : PAESI[x.paese][i]); });
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a => {
      // il messaggio già pronto segue la lingua scelta
      if (a.dataset.msg === undefined) a.dataset.msg = new URL(a.href).searchParams.get('text') || '';
      if (a.dataset.msg) a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(window.T(a.dataset.msg));
    });
    document.documentElement.lang = cur;
    const sel = document.getElementById('langSel');
    if (sel) sel.value = cur;
    window.__gufoMancanti = [...new Set(mancanti)];
    document.dispatchEvent(new CustomEvent('lingua', { detail: cur }));
  };

  const iniziale = () => {
    const p = new URLSearchParams(location.search).get('lang');
    if (p && LINGUE.includes(p)) return p;
    try { const s = localStorage.getItem('dg-lingua'); if (s && LINGUE.includes(s)) return s; } catch (e) {}
    for (const l of (navigator.languages || [navigator.language || 'it'])) {
      const c = String(l).slice(0, 2).toLowerCase();
      if (LINGUE.includes(c)) return c;
    }
    return 'it';
  };

  raccogli();
  applica(iniziale());
  const sel = document.getElementById('langSel');
  if (sel) sel.addEventListener('change', () => {
    try { localStorage.setItem('dg-lingua', sel.value); } catch (e) {}
    applica(sel.value);
    try {
      const u = new URL(location.href);
      if (sel.value === 'it') u.searchParams.delete('lang'); else u.searchParams.set('lang', sel.value);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  });
  window.gufoLingua = applica;
})();
