/* Plazuela del Country — interacciones generales */
(() => {
  // ---- Configuración de contacto: completar antes de publicar ----
  const CONFIG = {
    // Envío principal: Web3Forms (la access key es pública por diseño; entrega en el correo de gerencia
    // configurado en la cuenta de Web3Forms, sin exponer la dirección en la página)
    web3formsKey: '6212574e-85ca-4ccb-a4e5-1244e9c6b696',
    // Respaldo: alias de FormSubmit (mismo correo de gerencia)
    formEndpoint: 'https://formsubmit.co/ajax/04be412f55bc2ccceeebfee155dd7d81',
    // Celular para el aviso por WhatsApp, formato internacional sin '+' (Colombia 57 + 310 395 5790)
    whatsapp: '573103955790',
    // Aviso automático por WhatsApp (CallMeBot) cuando llega una solicitud; vacío = sin aviso.
    callmebotApiKey: '9143839'
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

  // NAV móvil
  const nav = $('.nav'), toggle = $('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', false); }));

  // Aparición al hacer scroll
  const revealEls = $$('.section__head, .pillar, .lot, .map-wrap, .access article, .compare, .timeline, .viewer, .deliverables, .plans, .kpi, .chart, .steps li, .contact__form');
  revealEls.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .12 });
    revealEls.forEach(el => io.observe(el));
  } else revealEls.forEach(el => el.classList.add('is-in'));

  // Lightbox
  const lb = $('#lightbox'), lbImg = $('img', lb);
  const openLb = (src, alt) => { lbImg.src = src; lbImg.alt = alt || ''; lb.hidden = false; };
  document.addEventListener('click', e => {
    const item = e.target.closest('.g-item');
    if (item) openLb(item.dataset.full, $('img', item).alt);
    if (e.target.id === 'planImg') openLb(e.target.src, e.target.alt);
  });
  lb.addEventListener('click', e => { if (e.target !== lbImg) lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });

  // Mapa: pestañas
  $$('.map-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.map-tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    $$('.map-panel').forEach(p => p.classList.toggle('is-active', p.id === 'map-' + b.dataset.map));
    if (b.dataset.map === 'real') {
      const box = $('.map-real');
      if (!box.querySelector('iframe')) {
        box.innerHTML = `<iframe title="Mapa de ubicación del lote" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${box.dataset.src}"></iframe>`;
      }
    }
  }));
  // Mapa: capas
  $$('.map-layers input').forEach(cb => cb.addEventListener('change', () => {
    $$(`[data-layer-g="${cb.dataset.layer}"]`).forEach(g => g.classList.toggle('is-off', !cb.checked));
  }));
  // Mapa: resaltar puntos
  const hl = (id, on) => $$(`[data-poi="${id}"]`).forEach(el => el.classList.toggle('is-hl', on));
  $$('[data-poi]').forEach(el => {
    el.addEventListener('mouseenter', () => hl(el.dataset.poi, true));
    el.addEventListener('mouseleave', () => hl(el.dataset.poi, false));
  });

  // Planos
  const plans = { tipo: ['assets/img/planta-tipo.jpg', 'Planta tipo con 7 unidades por piso'], p1: ['assets/img/planta-piso1-sotano.jpg', 'Plantas de sótano y primer piso'], p7: ['assets/img/planta-piso7.jpg', 'Planta del piso 7 con penthouses y terraza'] };
  $$('.plans__tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.plans__tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    const [src, alt] = plans[b.dataset.plan]; const img = $('#planImg'); img.src = src; img.alt = alt;
  }));

  // ---- Gráfico de barras reutilizable (también lo usa la sala privada) ----
  function barChart(fig, { labels, values, unit = '', xLabel = '' }) {
    const plot = $('.chart__plot', fig), tip = $('.chart__tip', fig);
    const W = 900, H = 300, m = { t: 26, r: 8, b: 34, l: 54 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = Math.max(...values);
    const step = niceStep(max / 4); const top = Math.ceil(max / step) * step;
    const bw = iw / values.length, gap = Math.max(2, bw * .28);
    const y = v => m.t + ih - (v / top) * ih;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${fig.querySelector('.chart__title').textContent}"><g class="grid axis">`;
    for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text x="${m.l - 10}" y="${y(v) + 4}" text-anchor="end">${fmt.format(v)}</text>`;
    s += `</g><g class="axis">`;
    values.forEach((v, i) => {
      const x = m.l + i * bw + gap / 2, w = bw - gap, h = (v / top) * ih, yy = y(v), r = Math.min(4, w / 2);
      s += `<path class="bar" data-i="${i}" d="M${x},${m.t + ih} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + w - r} Q${x + w},${yy} ${x + w},${yy + r} V${m.t + ih} Z"/>`;
      s += `<text x="${x + w / 2}" y="${H - 12}" text-anchor="middle">${labels[i]}</text>`;
      if (i === 0 || i === values.length - 1) s += `<text class="val" x="${x + w / 2}" y="${yy - 8}">${fmt.format(v)}</text>`;
      s += `<rect class="hit" data-i="${i}" x="${m.l + i * bw}" y="${m.t}" width="${bw}" height="${ih}"/>`;
    });
    s += `</g></svg>`;
    plot.innerHTML = s;
    const bars = $$('.bar', plot);
    $$('.hit', plot).forEach(h => {
      const show = () => {
        const i = +h.dataset.i, b = bars[i].getBBox(), svg = plot.querySelector('svg'), k = svg.clientWidth / W;
        bars.forEach((x, j) => x.classList.toggle('is-dim', j !== i));
        tip.innerHTML = `${xLabel} ${labels[i]}<b>${fmt.format(values[i])}${unit}</b>`;
        tip.style.left = (plot.offsetLeft + (b.x + b.width / 2) * k) + 'px';
        tip.style.top = (plot.offsetTop + b.y * k - 6) + 'px';
        tip.style.opacity = 1;
      };
      h.addEventListener('mouseenter', show); h.addEventListener('click', show);
    });
    plot.addEventListener('mouseleave', () => { tip.style.opacity = 0; bars.forEach(x => x.classList.remove('is-dim')); });
    const tbl = $('.chart__table table', fig);
    if (tbl) tbl.innerHTML = `<tr><th>${xLabel || ''}</th>${labels.map(l => `<th>${l}</th>`).join('')}</tr><tr><td>${unit.trim()}</td>${values.map(v => `<td>${fmt.format(v)}</td>`).join('')}</tr>`;
  }
  function niceStep(x) { const p = Math.pow(10, Math.floor(Math.log10(x))); const n = x / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
  window.PDC = { barChart, fmt };

  barChart($('#noiChart'), {
    labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    values: [2000.0, 2060.0, 2121.8, 2185.5, 2251.0, 2318.5, 2388.1, 2459.7, 2533.5, 2609.5],
    unit: ' M COP', xLabel: 'Año'
  });

  // Contacto
  const form = $('#contactForm'), msg = $('#contactMsg');
  const waLink = text => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  const waBtn = $('#waDirect');
  if (waBtn) waBtn.href = waLink('Hola, me interesa recibir información de Plazuela del Country.');

  // Aviso al WhatsApp del equipo (CallMeBot). Normalmente solo avisa que llegó un correo;
  // si el correo falla, envía la solicitud completa para no perderla.
  function notifyWhatsApp(text = 'Plazuela del Country: llegó una nueva solicitud de un prospecto al correo de gerencia. Revise la bandeja de entrada.') {
    if (!CONFIG.callmebotApiKey) return false;
    const url = `https://api.callmebot.com/whatsapp.php?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(CONFIG.callmebotApiKey)}`;
    fetch(url, { mode: 'no-cors' }).catch(() => {});
    return true;
  }

  const THANKS = 'Gracias. Recibimos su solicitud y le escribiremos pronto.';

  // Regreso del envío clásico (plan C): el servicio redirige aquí con ?enviado=1
  if (new URLSearchParams(location.search).get('enviado') === '1') {
    msg.textContent = THANKS;
    history.replaceState(null, '', location.pathname + '#contacto');
    notifyWhatsApp();
  }

  // Plan C: envío clásico del formulario a Web3Forms (sin fetch ni CORS)
  function classicSubmit(fields) {
    const f = document.createElement('form');
    f.method = 'POST';
    f.action = 'https://api.web3forms.com/submit';
    f.style.display = 'none';
    const redirect = location.origin + location.pathname + '?enviado=1#contacto';
    Object.entries({ access_key: CONFIG.web3formsKey, ...fields, redirect }).forEach(([k, v]) => {
      const i = document.createElement('input');
      i.type = 'hidden'; i.name = k; i.value = v ?? '';
      f.appendChild(i);
    });
    document.body.appendChild(f);
    f.submit();
  }

  async function postJSON(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || out.success === 'false' || out.success === false) throw new Error(out.message || `HTTP ${res.status}`);
    return out;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const subject = `Plazuela del Country – solicitud de ${d.nombre}`;
    const data = { Nombre: d.nombre, Empresa: d.empresa, Correo: d.correo, 'Teléfono': d.telefono, Perfil: d.perfil, Mensaje: d.mensaje };
    const w3f = { subject, from_name: 'Plazuela del Country (web)', replyto: d.correo, botcheck: '', ...data };

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; msg.style.color = ''; msg.textContent = 'Enviando…';
    const done = () => { form.reset(); msg.textContent = THANKS; btn.disabled = false; };

    // 1) Web3Forms
    try {
      await postJSON('https://api.web3forms.com/submit', { access_key: CONFIG.web3formsKey, ...w3f });
      notifyWhatsApp(); return done();
    } catch (err) { console.warn('Web3Forms falló:', err && err.message); }

    // 2) Respaldo: FormSubmit
    try {
      await postJSON(CONFIG.formEndpoint, { _subject: subject, _template: 'table', _captcha: 'false', _replyto: d.correo, ...data });
      notifyWhatsApp(); return done();
    } catch (err) { console.warn('FormSubmit falló:', err && err.message); }

    // 3) Si ambos correos fallan, la solicitud completa llega por WhatsApp
    const lead = `Plazuela del Country – SOLICITUD (el correo falló)\nNombre: ${d.nombre}\nEmpresa: ${d.empresa || '-'}\nCorreo: ${d.correo}\nTeléfono: ${d.telefono || '-'}\nPerfil: ${d.perfil}\nMensaje: ${d.mensaje || '-'}`;
    if (notifyWhatsApp(lead)) return done();

    // 4) Último recurso: envío clásico
    try { classicSubmit(w3f); }
    catch {
      msg.style.color = '#b23a2e';
      msg.innerHTML = `No pudimos enviar su solicitud en este momento. Por favor intente de nuevo o escríbanos <a href="${waLink('Hola, me interesa recibir información de Plazuela del Country.')}" target="_blank" rel="noopener">por WhatsApp</a>.`;
      btn.disabled = false;
    }
  });
})();
