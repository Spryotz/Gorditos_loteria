/* SPRYOTZ - Generador de láminas. Utiliza exclusivamente plantilla.jpg. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MARGEN_MM = 3;
  const SEPARACION_MM = 3;

  function cargarPlantilla() {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo cargar plantilla.jpg. Sube ese archivo a la raíz del repositorio, junto a index.html.'));
      img.src = new URL('./plantilla.jpg', document.baseURI).href;
    });
  }
  function calcular(hojaW, hojaH, lamW, lamH) {
    const cols = Math.floor((hojaW - 2*MARGEN_MM + SEPARACION_MM) / (lamW + SEPARACION_MM));
    const rows = Math.floor((hojaH - 2*MARGEN_MM + SEPARACION_MM) / (lamH + SEPARACION_MM));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), total: Math.max(0, cols)*Math.max(0, rows) };
  }
  function elegirOrientacion(w, h, preferida) {
    const vertical = calcular(215.9, 279.4, w, h), horizontal = calcular(279.4, 215.9, w, h);
    if (preferida === 'portrait' || (preferida === 'auto' && vertical.total >= horizontal.total)) return { orient: 'portrait', pageW: 215.9, pageH: 279.4, ...vertical };
    return { orient: 'landscape', pageW: 279.4, pageH: 215.9, ...horizontal };
  }
  async function generar() {
    const btn = $('lamPDF'), status = $('lamEstado'); btn.disabled = true;
    try {
      const cantidad = Number.parseInt($('lamCantidad').value, 10);
      const ancho = Number.parseFloat($('lamAncho').value) * 10;
      const alto = Number.parseFloat($('lamAlto').value) * 10;
      const orientacion = $('lamOrientacion').value;
      if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('Indica una cantidad de láminas igual o mayor que 1.');
      if (!(ancho > 0 && alto > 0 && Number.isFinite(ancho) && Number.isFinite(alto))) throw new Error('Indica medidas válidas mayores que cero.');
      if (!window.jspdf?.jsPDF) throw new Error('No se pudo cargar jsPDF. Comprueba tu conexión a internet.');
      status.textContent = 'Cargando plantilla.jpg...';
      const plantilla = await cargarPlantilla();
      const a = elegirOrientacion(ancho, alto, orientacion);
      if (!a.total) throw new Error('La lámina no cabe en una hoja tamaño carta con los márgenes de 3 mm. Reduce sus medidas o cambia la orientación.');
      const jsPDF = window.jspdf.jsPDF;
      const doc = new jsPDF({ orientation: a.orient, unit: 'mm', format: 'letter' });
      let hechas = 0;
      while (hechas < cantidad) {
        const usadas = Math.min(a.total, cantidad - hechas);
        const colsUsadas = Math.min(a.cols, usadas), rowsUsadas = Math.ceil(usadas / a.cols);
        const bloqueW = colsUsadas*ancho + (colsUsadas-1)*SEPARACION_MM;
        const bloqueH = rowsUsadas*alto + (rowsUsadas-1)*SEPARACION_MM;
        const ox = (a.pageW-bloqueW)/2, oy = (a.pageH-bloqueH)/2;
        for (let i = 0; i < usadas; i++) {
          const col = i % a.cols, row = Math.floor(i/a.cols);
          const x = ox + col*(ancho+SEPARACION_MM), y = oy + row*(alto+SEPARACION_MM);
          doc.addImage(plantilla, 'JPEG', x, y, ancho, alto);
        }
        hechas += usadas;
        if (hechas < cantidad) doc.addPage('letter', a.orient);
      }
      doc.save('spryotz_laminas.pdf');
      status.textContent = `PDF generado: ${cantidad} lámina(s), ${a.total} por hoja, orientación ${a.orient === 'portrait' ? 'vertical' : 'horizontal'}.`;
    } catch (e) { console.error(e); status.textContent = e.message; alert(e.message); }
    finally { btn.disabled = false; }
  }
  document.addEventListener('DOMContentLoaded', () => $('lamPDF')?.addEventListener('click', generar));
})();
