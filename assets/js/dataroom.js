// Sala privada: descifra assets/data/dataroom.enc.json con la clave entregada al prospecto.
// AES-256-GCM + PBKDF2-SHA256. Sin la clave el contenido es ilegible, aunque el archivo sea público.
const form = document.getElementById('vaultForm');
const input = document.getElementById('vaultPw');
const msg = document.getElementById('vaultMsg');
const vault = document.getElementById('vault');
const content = document.getElementById('vaultContent');

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function decrypt(password) {
  const res = await fetch('assets/data/dataroom.enc.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('fetch');
  const p = await res.json();
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(p.salt), iterations: p.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(p.iv) }, key, b64(p.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}

form?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!window.crypto?.subtle) { msg.textContent = 'Su navegador no permite abrir la sala privada (se requiere HTTPS).'; return; }
  const btn = form.querySelector('button');
  btn.disabled = true; msg.textContent = 'Verificando…';
  try {
    const data = await decrypt(input.value);
    input.value = ''; msg.textContent = '';
    render(data);
  } catch (err) {
    msg.textContent = err.message === 'fetch' ? 'No fue posible cargar la información. Intente de nuevo.' : 'Clave incorrecta.';
  } finally { btn.disabled = false; }
});

// ---------- Formato ----------
const nf = (d = 0) => new Intl.NumberFormat('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
const cop = v => '$' + nf(0).format(v);
const mill = (v, d = 0) => '$' + nf(d).format(v / 1e6) + ' M';
const m2 = v => nf(2).format(v) + ' m²';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SERIES = ['#2a78d6', '#eb6834', '#1baf7a'];

function render(d) {
  const maxDir = Math.max(...d.costos_directos.map(r => r[1]));
  const totalRes = d.resumen_total;

  content.innerHTML = `
  <div class="vr-head">
    <div><p class="eyebrow">Sala privada · confidencial</p><h2>Plazuela del Country: <em>números del proyecto</em></h2></div>
    <button class="btn" id="vaultClose" type="button">Cerrar sala</button>
  </div>
  <div class="vr-tabs" role="tablist">
    <button role="tab" aria-selected="true" data-t="resumen">Resumen</button>
    <button role="tab" aria-selected="false" data-t="presupuesto">Presupuesto</button>
    <button role="tab" aria-selected="false" data-t="renta">Modelo de renta</button>
    <button role="tab" aria-selected="false" data-t="licencia">Licencia y áreas</button>
  </div>

  <section class="vr-panel is-on" data-p="resumen">
    <div class="vr-grid">
      <div class="vr-kpi"><span>Costo total del proyecto</span><b>${mill(totalRes)}</b><small>lote + directos + indirectos</small></div>
      <div class="vr-kpi"><span>Ventas estimadas</span><b>${mill(d.ventas_total)}</b><small>unidades terminadas</small></div>
      <div class="vr-kpi is-accent"><span>Utilidad estimada</span><b>${mill(d.utilidad.valor)}</b><small>margen ${nf(2).format(d.utilidad.margen)}% sobre ventas</small></div>
      <div class="vr-kpi"><span>Recursos ya invertidos</span><b>${mill(d.recursos_invertidos_total)}</b><small>incluye ${mill(d.recursos_invertidos[3][1])} en estudios, diseños y licencia</small></div>
    </div>
    <div class="vr-card">
      <h3>Composición del costo total</h3>
      <div class="stack" role="img" aria-label="Composición del costo: ${d.resumen.map(r => `${r[0]} ${nf(1).format(r[1] / totalRes * 100)}%`).join(', ')}">
        ${d.resumen.map((r, i) => `<div style="flex:${r[1]};background:${SERIES[i]}" title="${esc(r[0])}: ${mill(r[1])}">${nf(1).format(r[1] / totalRes * 100)}%</div>`).join('')}
      </div>
      <div class="legend">${d.resumen.map((r, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(r[0])} · <b>${mill(r[1])}</b></span>`).join('')}</div>
    </div>
    <div class="vr-two">
      <div class="vr-card">
        <h3>Valor estimado de unidades terminadas</h3>
        <table class="vr-table">
          <thead><tr><th>Concepto</th><th class="n">Área</th><th class="n">Valor / m²</th><th class="n">Total</th></tr></thead>
          <tbody>${d.ventas.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${m2(r[1])}</td><td class="n">${cop(r[2])}</td><td class="n">${cop(r[3])}</td></tr>`).join('')}
          <tr class="tot"><td>Total</td><td></td><td></td><td class="n">${cop(d.ventas_total)}</td></tr></tbody>
        </table>
      </div>
      <div class="vr-card">
        <h3>Recursos invertidos en el proyecto (2026)</h3>
        <table class="vr-table"><tbody>
          ${d.recursos_invertidos.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${cop(r[1])}</td></tr>`).join('')}
          <tr class="tot"><td>Total recursos invertidos</td><td class="n">${cop(d.recursos_invertidos_total)}</td></tr>
        </tbody></table>
      </div>
    </div>
  </section>

  <section class="vr-panel" data-p="presupuesto">
    <div class="vr-card">
      <h3>Costos directos</h3>
      <table class="vr-table">
        <thead><tr><th>Capítulo</th><th class="barcell"></th><th class="n">Valor</th><th class="n">%</th></tr></thead>
        <tbody>${d.costos_directos.map((r, i) => `<tr><td>${i + 1}. ${esc(r[0])}</td><td class="barcell"><i style="width:${(r[1] / maxDir * 100).toFixed(1)}%"></i></td><td class="n">${cop(r[1])}</td><td class="n">${nf(1).format(r[1] / d.costos_directos_total * 100)}%</td></tr>`).join('')}
        <tr class="tot"><td>Total costos directos</td><td></td><td class="n">${cop(d.costos_directos_total)}</td><td class="n">100%</td></tr></tbody>
      </table>
    </div>
    <div class="vr-two">
      <div class="vr-card">
        <h3>Costos indirectos</h3>
        <table class="vr-table">
          <thead><tr><th>Concepto</th><th class="n">Valor</th><th class="n">%</th></tr></thead>
          <tbody>${d.costos_indirectos.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${cop(r[1])}</td><td class="n">${nf(2).format(r[1] / d.costos_indirectos_total * 100)}%</td></tr>`).join('')}
          <tr class="tot"><td>Total costos indirectos</td><td class="n">${cop(d.costos_indirectos_total)}</td><td class="n">100%</td></tr></tbody>
        </table>
      </div>
      <div class="vr-card">
        <h3>Resumen general</h3>
        <table class="vr-table">
          <tbody>${d.resumen.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${cop(r[1])}</td><td class="n">${nf(2).format(r[1] / totalRes * 100)}%</td></tr>`).join('')}
          <tr class="tot"><td>Total</td><td class="n">${cop(totalRes)}</td><td class="n">100%</td></tr></tbody>
        </table>
        <h3 style="margin-top:24px">Diferencia o utilidad</h3>
        <table class="vr-table"><tbody>
          <tr><td>Valor estimado unidades terminadas</td><td class="n">${cop(d.ventas_total)}</td></tr>
          <tr><td>Valor total invertido en el proyecto</td><td class="n">${cop(totalRes)}</td></tr>
          <tr class="tot"><td>Utilidad · ${nf(2).format(d.utilidad.margen)}%</td><td class="n">${cop(d.utilidad.valor)}</td></tr>
        </tbody></table>
      </div>
    </div>
  </section>

  <section class="vr-panel" data-p="renta">
    <div class="vr-grid">
      <div class="vr-kpi is-accent"><span>TIR del equity</span><b>${esc(d.renta.tir_equity)}</b><small>según apalancamiento</small></div>
      <div class="vr-kpi"><span>Ingreso bruto anual</span><b>${mill(d.renta.ingreso_bruto_anual)}</b><small>escenario medio conservador</small></div>
      <div class="vr-kpi"><span>NOI estimado</span><b>$2.100 M</b><small>${esc(d.renta.noi_rango)}</small></div>
      <div class="vr-kpi"><span>Valor de salida año 10</span><b>${mill(d.renta.valor_salida_10)}</b><small>cap rate ${d.renta.cap_rate}%</small></div>
    </div>
    <figure class="chart vr-card" id="vrNoi" style="margin:0 0 16px">
      <figcaption><span class="chart__title">NOI proyectado a 10 años</span><span class="chart__sub">Millones de COP · crecimiento anual del 3%</span></figcaption>
      <div class="chart__plot"></div><div class="chart__tip" role="status" aria-live="polite"></div>
      <details class="chart__table"><summary>Ver tabla</summary><table></table></details>
    </figure>
    <div class="vr-two">
      <div class="vr-card">
        <h3>Supuestos operativos conservadores</h3>
        <table class="vr-table"><tbody>${d.renta.supuestos.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${esc(r[1])}</td></tr>`).join('')}</tbody></table>
        <h3 style="margin-top:24px">Escenario medio</h3>
        <table class="vr-table"><tbody>${d.renta.escenario.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${esc(r[1])}</td></tr>`).join('')}</tbody></table>
      </div>
      <div class="vr-card">
        <h3>Valoración</h3>
        <table class="vr-table"><tbody>
          <tr><td>Costo total estimado (modelo operativo)</td><td class="n">${mill(d.renta.costo_total)}</td></tr>
          <tr><td>Valor del activo estabilizado (cap 9%)</td><td class="n">≈ ${mill(d.renta.valor_estabilizado)}</td></tr>
          <tr><td>Valor de salida año 10 (cap 9%)</td><td class="n">${mill(d.renta.valor_salida_10, 1)}</td></tr>
        </tbody></table>
        <h3 style="margin-top:24px">Cap rate frente a clases de activo</h3>
        <table class="vr-table"><tbody>${d.renta.comparables.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${esc(r[1])}</td></tr>`).join('')}</tbody></table>
        <p class="vr-note"><b>Soporte del valor del lote.</b> ${esc(d.renta.valor_lote_soporte)}</p>
        <p class="vr-note"><b>Riesgos y mitigantes.</b> ${esc(d.renta.riesgos)}</p>
        <p class="vr-note">${esc(d.renta.nota)}</p>
      </div>
    </div>
  </section>

  <section class="vr-panel" data-p="licencia">
    <div class="vr-two">
      <div class="vr-card">
        <h3>Licencia de construcción</h3>
        <dl class="vr-dl" style="grid-template-columns:1fr">
          <div><dt>Curaduría</dt><dd>${esc(d.licencia.curaduria)}</dd></div>
          <div><dt>Acto administrativo</dt><dd>${esc(d.licencia.acto)}</dd></div>
          <div><dt>Radicación</dt><dd>${esc(d.licencia.radicacion)}</dd></div>
          <div><dt>Expedición / ejecutoria</dt><dd>${esc(d.licencia.expedicion)} / ${esc(d.licencia.ejecutoria)}</dd></div>
          <div><dt>Modalidades</dt><dd>${esc(d.licencia.modalidades)}</dd></div>
          <div><dt>Prórroga</dt><dd>${esc(d.licencia.prorroga)}</dd></div>
          <div><dt>Vigente hasta</dt><dd>${esc(d.licencia.vence)}</dd></div>
          <div><dt>Norma</dt><dd>${esc(d.licencia.norma)}</dd></div>
          <div><dt>Tratamiento</dt><dd>${esc(d.licencia.tratamiento)}</dd></div>
          <div><dt>Área de actividad</dt><dd>${esc(d.licencia.area_actividad)}</dd></div>
          <div><dt>Uso</dt><dd>${esc(d.licencia.uso)}</dd></div>
        </dl>
      </div>
      <div>
        <div class="vr-card">
          <h3>Edificabilidad aprobada</h3>
          <dl class="vr-dl" style="grid-template-columns:1fr">${d.licencia.volumetria.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
        </div>
        <div class="vr-card">
          <h3>Cuadro de áreas</h3>
          <table class="vr-table"><thead><tr><th>Licencia</th><th class="n">m²</th></tr></thead><tbody>${d.licencia.areas.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${nf(2).format(r[1])}</td></tr>`).join('')}</tbody></table>
          <table class="vr-table" style="margin-top:16px"><thead><tr><th>Proyecto (presupuesto)</th><th class="n">m²</th></tr></thead><tbody>${d.cuadro_areas.map(r => `<tr><td>${esc(r[0])}</td><td class="n">${nf(2).format(r[1])}</td></tr>`).join('')}
          <tr class="tot"><td>Total</td><td class="n">${nf(2).format(d.cuadro_areas_total)}</td></tr></tbody></table>
        </div>
      </div>
    </div>
  </section>
  <p class="footnote footnote--dark">Fuente: ${esc(d.fuente)}. Información confidencial para uso exclusivo del prospecto. Cifras estimadas, sujetas a verificación.</p>`;

  content.hidden = false;
  vault.classList.add('is-open');

  const tabs = [...content.querySelectorAll('.vr-tabs button')];
  let chartDone = false;
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === b));
    content.querySelectorAll('.vr-panel').forEach(p => p.classList.toggle('is-on', p.dataset.p === b.dataset.t));
    if (b.dataset.t === 'renta' && !chartDone && window.PDC) {
      window.PDC.barChart(document.getElementById('vrNoi'), { labels: d.renta.noi.map((_, i) => String(i + 1)), values: d.renta.noi, unit: ' M COP', xLabel: 'Año' });
      chartDone = true;
    }
  }));
  document.getElementById('vaultClose').addEventListener('click', () => {
    content.innerHTML = ''; content.hidden = true; vault.classList.remove('is-open');
    document.getElementById('sala-privada').scrollIntoView();
  });
  document.getElementById('sala-privada').scrollIntoView({ behavior: 'smooth' });
}
