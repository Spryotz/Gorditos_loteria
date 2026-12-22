/* SPRYOTZ - Generador de tablas. Utiliza exclusivamente 1.jpg ... 54.jpg. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PX_CM = 100;
  const MARGEN_CM = 0.5;
  const estado = { cartas: [], tablas: [], config: null, fondoImagen: null };

  function cargarImagen(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`No se pudo cargar ${src}. Verifica que el archivo exista en la raíz del repositorio.`));
      img.src = new URL(src, document.baseURI).href;
    });
  }
  async function cargarCartas() {
    const lista = await Promise.all(Array.from({ length: 54 }, (_, i) => cargarImagen(`./${i + 1}.jpg`)));
    estado.cartas = lista;
  }
  function config() {
    const n = (id, d) => Number($(id).value || d);
    return {
      cantidad: Math.floor(n('tblCantidad', 1)), ancho: n('tblAncho', 10), alto: n('tblAlto', 15),
      lado: Math.floor(n('tblFormato', 3)), separacion: Math.max(0, n('tblSeparacion', 0.5)),
      fondo: $('tblFondo').value, color: $('tblColorFondo').value
    };
  }
  function validar(c) {
    if (!Number.isInteger(c.cantidad) || c.cantidad < 1 || c.cantidad > 100) throw new Error('La cantidad debe estar entre 1 y 100 tablas.');
    if (!(c.ancho > 0 && c.alto > 0 && c.ancho <= 100 && c.alto <= 100)) throw new Error('Las medidas deben ser mayores que cero y no superar 100 cm.');
    if (![3,4,5,6].includes(c.lado)) throw new Error('Selecciona una cuadrícula de 3×3, 4×4, 5×5 o 6×6.');
  }
  function mezclar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pintarFondo(ctx, w, h, c) {
    if (c.fondo === 'imagen' && estado.fondoImagen) { ctx.drawImage(estado.fondoImagen, 0, 0, w, h); return; }
    if (c.fondo === 'neon' || c.fondo === 'degradado') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      if (c.fondo === 'neon') { g.addColorStop(0, '#16002b'); g.addColorStop(.5, '#071b45'); g.addColorStop(1, '#3b003b'); }
      else { g.addColorStop(0, c.color); g.addColorStop(1, '#ffffff'); }
      ctx.fillStyle = g;
    } else ctx.fillStyle = c.color;
    ctx.fillRect(0, 0, w, h);
    if (c.fondo === 'textura') {
      ctx.save(); ctx.globalAlpha = .12; ctx.strokeStyle = '#555';
      for (let x = -h; x < w + h; x += 35) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke(); }
      ctx.restore();
    }
  }
  function dibujarImagenCubriendo(ctx, img, x, y, w, h) {
    const escala = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / escala, sh = h / escala;
    const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function crearTabla(c) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(c.ancho * PX_CM); canvas.height = Math.round(c.alto * PX_CM);
    const ctx = canvas.getContext('2d');
    pintarFondo(ctx, canvas.width, canvas.height, c);
    const cartas = mezclar(estado.cartas).slice(0, c.lado * c.lado);
    const cw = canvas.width / c.lado, ch = canvas.height / c.lado;
    cartas.forEach((img, i) => {
      const x = (i % c.lado) * cw, y = Math.floor(i / c.lado) * ch;
      dibujarImagenCubriendo(ctx, img, x, y, cw, ch);
    });
    return canvas;
  }
  function vistaPrevia() {
    const cont = $('tblVistaPrevia'); cont.innerHTML = '';
    estado.tablas.slice(0, 12).forEach((tabla, i) => {
      const caja = document.createElement('div'); caja.className = 'tabla-generada';
      const img = document.createElement('img'); img.src = tabla.toDataURL('image/png'); img.alt = `Tabla ${i + 1}`; img.style.width = '100%'; img.style.height = 'auto';
      const txt = document.createElement('small'); txt.textContent = `Tabla ${i + 1}`;
      caja.append(img, txt); cont.appendChild(caja);
    });
    if (estado.tablas.length > 12) { const p = document.createElement('p'); p.textContent = `Vista previa de 12 de ${estado.tablas.length} tablas.`; cont.appendChild(p); }
  }
  async function generar() {
    const btn = $('tblGenerar'); btn.disabled = true; $('tblMensaje').textContent = 'Cargando las 54 cartas...';
    try {
      const c = config(); validar(c);
      if (!window.jspdf?.jsPDF) throw new Error('No se pudo cargar jsPDF. Comprueba tu conexión a internet.');
      if (estado.cartas.length !== 54) await cargarCartas();
      estado.tablas = Array.from({ length: c.cantidad }, () => crearTabla(c)); estado.config = c;
      vistaPrevia(); $('tblDescargar').disabled = false;
      $('tblMensaje').textContent = `Se generaron ${estado.tablas.length} tablas con imágenes de las 54 cartas.`;
    } catch (e) { console.error(e); $('tblMensaje').textContent = e.message; alert(e.message); }
    finally { btn.disabled = false; }
  }
  function acomodo(aw, ah, tw, th, gap) {
    const cols = Math.floor((aw - 2*MARGEN_CM + gap) / (tw + gap));
    const rows = Math.floor((ah - 2*MARGEN_CM + gap) / (th + gap));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), total: Math.max(0, cols) * Math.max(0, rows) };
  }
  function descargar() {
    try {
      if (!estado.tablas.length) throw new Error('Primero genera las tablas.');
      const c = estado.config, jsPDF = window.jspdf.jsPDF;
      const v = acomodo(21.59, 27.94, c.ancho, c.alto, c.separacion);
      const h = acomodo(27.94, 21.59, c.ancho, c.alto, c.separacion);
      const orient = h.total > v.total ? 'landscape' : 'portrait', a = orient === 'landscape' ? h : v;
      const pageW = orient === 'landscape' ? 27.94 : 21.59, pageH = orient === 'landscape' ? 21.59 : 27.94;
      if (!a.total) throw new Error('Una tabla no cabe en una hoja carta. Reduce sus medidas.');
      const doc = new jsPDF({ orientation: orient, unit: 'cm', format: 'letter' });
      const pages = Math.ceil(estado.tablas.length / a.total);
      for (let p = 0; p < pages; p++) {
        if (p) doc.addPage('letter', orient);
        const start = p * a.total, count = Math.min(a.total, estado.tablas.length - start);
        const colsUsed = Math.min(a.cols, count), rowsUsed = Math.ceil(count / a.cols);
        const blockW = colsUsed*c.ancho + (colsUsed-1)*c.separacion;
        const blockH = rowsUsed*c.alto + (rowsUsed-1)*c.separacion;
        const ox = (pageW-blockW)/2, oy = (pageH-blockH)/2;
        for (let i = 0; i < count; i++) {
          const col = i % a.cols, row = Math.floor(i/a.cols);
          doc.addImage(estado.tablas[start+i].toDataURL('image/jpeg', .95), 'JPEG', ox+col*(c.ancho+c.separacion), oy+row*(c.alto+c.separacion), c.ancho, c.alto);
        }
      }
      doc.save('spryotz_tablas_loteria.pdf');
      $('tblMensaje').textContent = `PDF creado: ${pages} página(s).`;
    } catch (e) { alert(e.message); $('tblMensaje').textContent = e.message; }
  }
  $('tblFondoImagen').addEventListener('change', () => {
    const file = $('tblFondoImagen').files?.[0]; if (!file) { estado.fondoImagen = null; return; }
    if (!file.type.startsWith('image/')) { alert('Selecciona un archivo de imagen.'); return; }
    const reader = new FileReader(); reader.onload = () => cargarImagen(reader.result).then(img => { estado.fondoImagen = img; $('tblMensaje').textContent = 'Fondo cargado. Genera las tablas para aplicarlo.'; }).catch(() => alert('No se pudo leer la imagen.')); reader.readAsDataURL(file);
  });
  $('tblGenerar').addEventListener('click', generar);
  $('tblDescargar').addEventListener('click', descargar);
})();
