/*****************************************************
 * Lotería PRO – Generador Comercial (Sin Pocitos)
 *****************************************************/

const NOMBRES_CARTAS = [
  "El Gallo", "El Diablo", "La Dama", "El Catrín", "El Paraguas",
  "La Sirena", "La Escalera", "La Botella", "El Barril", "El Árbol",
  "El Melón", "El Valiente", "El Gorrito", "La Muerte", "La Pera",
  "La Bandera", "El Bandolón", "El Violoncello", "La Garza", "El Pájaro",
  "La Mano", "La Bota", "La Luna", "El Cotorro", "El Borracho",
  "El Negrito", "El Corazón", "La Sandía", "El Tambor", "El Camarón",
  "Las Jaras", "El Músico", "La Araña", "El Soldado", "La Estrella",
  "El Cazo", "El Mundo", "El Apache", "El Nopal", "El Alacrán",
  "La Rosa", "La Calavera", "La Campana", "El Cantarito", "El Venado",
  "El Sol", "La Corona", "La Chalupa", "El Pino", "El Pescado",
  "La Palma", "La Maceta", "El Arpa", "La Rana"
];

const CARPETAS_POSIBLES = ["imagenes", "Imagenes", "img", "cartas"];
const EXTENSIONES_POSIBLES = ["jpg", "jpeg", "png", "webp"];

function normalizarNombre(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function construirRutasCarta(id, nombre) {
  const slug = normalizarNombre(nombre);
  const rutas = [];
  for (const carpeta of CARPETAS_POSIBLES) {
    rutas.push(`${carpeta}/${id}.jpg`);
  }
  rutas.push(`${id}.jpg`);

  for (const carpeta of CARPETAS_POSIBLES) {
    for (const ext of EXTENSIONES_POSIBLES) {
      rutas.push(`${carpeta}/${id}.${ext}`);
      rutas.push(`${carpeta}/${id}_${slug}.${ext}`);
      rutas.push(`${carpeta}/${slug}.${ext}`);
    }
  }
  return rutas;
}

const RUTAS_IMAGENES = NOMBRES_CARTAS.map((nombre, i) => ({
  id: i + 1,
  nombre,
  rutas: construirRutasCarta(i + 1, nombre)
}));

let imagenesCargadas = [];
let cartasFijas = {};

function setEstado(texto) {
  const el = document.getElementById("estado");
  if (el) el.textContent = texto;
}

function mezclar(arr) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

async function probarImagen(src) {
  try {
    const resp = await fetch(src, { cache: "default" });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    if (!blob.type.startsWith("image/") && blob.size === 0) return null;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const img = await new Promise(resolve => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = dataUrl;
    });
    if (!img || !img.naturalWidth) return null;
    return { img, src: dataUrl };
  } catch (_) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve({ img, src });
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
}

async function cargarImagenesDesdeCarpeta() {
  const resultados = [];
  for (const carta of RUTAS_IMAGENES) {
    let encontrada = null;
    for (const ruta of carta.rutas) {
      const res = await probarImagen(ruta);
      if (res) {
        encontrada = { id: carta.id, nombre: carta.nombre, img: res.img, src: res.src };
        break;
      }
    }
    resultados.push(encontrada);
  }

  const encontradas = resultados.filter(Boolean);
  if (encontradas.length > 0) {
    imagenesCargadas = encontradas.sort((a, b) => a.id - b.id);
  }
  return imagenesCargadas.length;
}

function detectarIdDesdeArchivo(nombreArchivo, indiceFallback) {
  const match = nombreArchivo.match(/^(\d{1,2})(?:[_\s.-]|$)/);
  if (match) {
    const num = parseInt(match[1], 10);
    if (num >= 1 && num <= NOMBRES_CARTAS.length) return num;
  }
  return indiceFallback + 1;
}

function cargarImagenesDesdeInput(files) {
  return new Promise(resolve => {
    const lista = Array.from(files || []).filter(f => f.type.startsWith("image/"));
    if (lista.length === 0) {
      resolve(0);
      return;
    }

    const porId = new Map();
    imagenesCargadas.forEach(item => porId.set(item.id, item));

    let procesadas = 0;
    lista.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = e => {
        const img = new Image();
        img.onload = () => {
          const id = detectarIdDesdeArchivo(file.name, idx);
          porId.set(id, {
            id,
            nombre: NOMBRES_CARTAS[id - 1] || `Carta ${id}`,
            img,
            src: e.target.result
          });
          procesadas++;
          if (procesadas === lista.length) {
            imagenesCargadas = Array.from(porId.values()).sort((a, b) => a.id - b.id);
            resolve(imagenesCargadas.length);
          }
        };
        img.onerror = () => {
          procesadas++;
          if (procesadas === lista.length) {
            imagenesCargadas = Array.from(porId.values()).sort((a, b) => a.id - b.id);
            resolve(imagenesCargadas.length);
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  });
}

function cambiarTipoLoteria(tipo) {
  const esLamina = tipo === "lamina";
  document.getElementById("formTablas")?.classList.toggle("oculto", esLamina);
  document.getElementById("formLamina")?.classList.toggle("oculto", !esLamina);
  if (esLamina) renderizarLaminaCanvas();
}

function renderGrillaFijas() {
  const cont = document.getElementById("grillaFijas");
  const gridSize = parseInt(document.getElementById("grid")?.value || "4", 10);
  if (!cont) return;

  cont.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  cont.innerHTML = "";

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const key = `${r}-${c}`;
      const idFijo = cartasFijas[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "celda-fija" + (idFijo ? " fijada" : "");
      btn.innerHTML = idFijo ? `#${idFijo}` : `Fila ${r + 1}<br>Col ${c + 1}`;
      btn.title = idFijo ? `Carta #${idFijo} fijada (clic para quitar)` : "Clic para fijar carta";

      btn.addEventListener("click", () => {
        if (cartasFijas[key]) {
          delete cartasFijas[key];
          renderGrillaFijas();
          return;
        }
        if (Object.keys(cartasFijas).length >= 10) {
          setEstado("Máximo 10 cartas fijas permitidas.");
          return;
        }
        const entrada = prompt(`Número de carta a fijar (1 a ${NOMBRES_CARTAS.length}):`, "1");
        if (!entrada) return;
        const num = parseInt(entrada, 10);
        if (Number.isNaN(num) || num < 1 || num > NOMBRES_CARTAS.length) {
          setEstado("Número de carta inválido.");
          return;
        }
        cartasFijas[key] = num;
        renderGrillaFijas();
      });

      cont.appendChild(btn);
    }
  }
}

function construirPoolCartas() {
  return imagenesCargadas.length > 0
    ? imagenesCargadas
    : NOMBRES_CARTAS.map((nombre, i) => ({ id: i + 1, nombre, img: null, src: null }));
}

function obtenerJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
  if (window.jsPDF) return window.jsPDF;
  return null;
}

function obtenerSrcParaPDF(carta) {
  if (carta.src && carta.src.startsWith("data:image/")) {
    return {
      dataUrl: carta.src,
      formato: carta.src.includes("png") ? "PNG" : "JPEG"
    };
  }
  if (carta.img && carta.img.complete && carta.img.naturalWidth > 0) {
    try {
      const c = document.createElement("canvas");
      c.width = carta.img.naturalWidth;
      c.height = carta.img.naturalHeight;
      const ctx = c.getContext("2d");
      ctx.drawImage(carta.img, 0, 0);
      return {
        dataUrl: c.toDataURL("image/jpeg", 0.9),
        formato: "JPEG"
      };
    } catch (_) {
      return null;
    }
  }
  return null;
}

function calcularCapacidadOrientacion(pageW, pageH, margenX, margenTop, margenBottom, tablaW, slotH, gapMm) {
  const usableW = Math.max(10, pageW - margenX * 2);
  const usableH = Math.max(10, pageH - margenTop - margenBottom);
  const cols = Math.max(1, Math.floor((usableW + gapMm) / (tablaW + gapMm)));
  const rows = Math.max(1, Math.floor((usableH + gapMm) / (slotH + gapMm)));
  const usadosW = cols * tablaW + Math.max(0, cols - 1) * gapMm;
  const usadosH = rows * slotH + Math.max(0, rows - 1) * gapMm;
  return {
    usableW,
    usableH,
    cols,
    rows,
    total: cols * rows,
    desperdicio: Math.max(0, usableW - usadosW) + Math.max(0, usableH - usadosH)
  };
}

function descargarPDFTablas() {
  const jsPDFClass = obtenerJsPDF();
  if (!jsPDFClass) {
    setEstado("No se cargó la librería jsPDF. Revisa tu conexión a internet.");
    return;
  }

  const gridSize = parseInt(document.getElementById("grid")?.value || "4", 10);
  const cantidad = Math.min(100, Math.max(1, parseInt(document.getElementById("cantidad")?.value || "10", 10)));
  const anchoCm = Math.max(1, parseFloat(document.getElementById("ancho")?.value || "6"));
  const altoCm = Math.max(1, parseFloat(document.getElementById("alto")?.value || "6"));
  const separacionCm = Math.max(0, parseFloat(document.getElementById("separacion")?.value || "0.5"));
  const contornos = Boolean(document.getElementById("contornos")?.checked);
  const estiloFondo = document.getElementById("fondo")?.value || "blanco";
  const totalCeldas = gridSize * gridSize;

  const pool = construirPoolCartas();
  if (pool.length < totalCeldas) {
    setEstado(`Necesitas al menos ${totalCeldas} cartas para un grid ${gridSize}×${gridSize}.`);
    return;
  }

  const fijasEntries = Object.entries(cartasFijas).filter(([key]) => {
    const [r, c] = key.split("-").map(Number);
    return r < gridSize && c < gridSize;
  });

  const idsFijos = new Set(fijasEntries.map(([, id]) => id));
  const disponibles = pool.filter(c => !idsFijos.has(c.id));

  const coloresFondo = {
    blanco: [255, 255, 255],
    crema: [255, 250, 235],
    verde: [236, 253, 245],
    papel: [245, 238, 220]
  };
  const rgb = coloresFondo[estiloFondo] || [255, 255, 255];

  const tablaW = anchoCm * 10;
  const tablaH = altoCm * 10;
  const cellW = tablaW / gridSize;
  const cellH = tablaH / gridSize;
  const gapMm = separacionCm * 10;
  const labelOffsetMm = 5;
  const slotH = tablaH + labelOffsetMm;

  const margenX = 8;
  const margenTop = 8;
  const margenBottom = 8;

  const letterW = 215.9;
  const letterH = 279.4;

  const capPortrait = calcularCapacidadOrientacion(letterW, letterH, margenX, margenTop, margenBottom, tablaW, slotH, gapMm);
  const capLandscape = calcularCapacidadOrientacion(letterH, letterW, margenX, margenTop, margenBottom, tablaW, slotH, gapMm);

  const cabePortrait = tablaW <= capPortrait.usableW && slotH <= capPortrait.usableH;
  const cabeLandscape = tablaW <= capLandscape.usableW && slotH <= capLandscape.usableH;

  let orientacionDoc = "portrait";
  let formatoDoc = "letter";
  let pageW = letterW;
  let pageH = letterH;

  if (cabePortrait || cabeLandscape) {
    const elegirLandscape =
      cabeLandscape &&
      (!cabePortrait ||
        capLandscape.total > capPortrait.total ||
        (capLandscape.total === capPortrait.total && capLandscape.desperdicio < capPortrait.desperdicio));

    if (elegirLandscape) {
      orientacionDoc = "landscape";
      pageW = letterH;
      pageH = letterW;
    } else {
      orientacionDoc = "portrait";
      pageW = letterW;
      pageH = letterH;
    }
  } else {
    pageW = Math.max(letterW, tablaW + margenX * 2);
    pageH = Math.max(letterH, slotH + margenTop + margenBottom);
    orientacionDoc = pageW >= pageH ? "landscape" : "portrait";
    formatoDoc = orientacionDoc === "landscape" ? [pageH, pageW] : [pageW, pageH];
  }

  const doc = new jsPDFClass({ orientation: orientacionDoc, unit: "mm", format: formatoDoc });
  pageW = doc.internal.pageSize.getWidth();
  pageH = doc.internal.pageSize.getHeight();

  const capFinal = calcularCapacidadOrientacion(pageW, pageH, margenX, margenTop, margenBottom, tablaW, slotH, gapMm);
  const colsPorPagina = capFinal.cols;
  const tablasPorPagina = capFinal.total;

  const pintarFondoPagina = () => {
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.rect(0, 0, pageW, pageH, "F");
  };

  pintarFondoPagina();
  let paginasUsadas = 1;

  for (let t = 0; t < cantidad; t++) {
    const slotEnPagina = t % tablasPorPagina;
    if (t > 0 && slotEnPagina === 0) {
      doc.addPage();
      pintarFondoPagina();
      paginasUsadas++;
    }

    const colSlot = slotEnPagina % colsPorPagina;
    const filaSlot = Math.floor(slotEnPagina / colsPorPagina);

    const startX = margenX + colSlot * (tablaW + gapMm);
    const startY = margenTop + filaSlot * (slotH + gapMm) + labelOffsetMm;

    const mezcladas = mezclar(disponibles);
    const celdas = new Array(totalCeldas).fill(null);

    for (const [key, idFijo] of fijasEntries) {
      const [r, c] = key.split("-").map(Number);
      celdas[r * gridSize + c] = pool.find(item => item.id === idFijo) || {
        id: idFijo,
        nombre: NOMBRES_CARTAS[idFijo - 1] || `Carta ${idFijo}`,
        img: null,
        src: null
      };
    }

    let cursor = 0;
    for (let i = 0; i < totalCeldas; i++) {
      if (!celdas[i]) {
        celdas[i] = mezcladas[cursor % mezcladas.length];
        cursor++;
      }
    }

    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`Tabla #${t + 1}`, startX, startY - 1.5);

    celdas.forEach((carta, cIdx) => {
      const r = Math.floor(cIdx / gridSize);
      const c = cIdx % gridSize;
      const x = startX + c * cellW;
      const y = startY + r * cellH;

      const imgPDF = obtenerSrcParaPDF(carta);
      if (imgPDF) {
        try {
          doc.addImage(imgPDF.dataUrl, imgPDF.formato, x, y, cellW, cellH);
        } catch (_) {
          doc.setFontSize(7);
          doc.text(`#${carta.id} ${carta.nombre}`, x + 1.5, y + cellH / 2);
        }
      } else {
        doc.setFontSize(7);
        doc.text(`#${carta.id}`, x + 1.5, y + 4);
        doc.text(carta.nombre.slice(0, 14), x + 1.5, y + cellH / 2);
      }

      if (contornos) {
        doc.setDrawColor(30, 41, 59);
        doc.rect(x, y, cellW, cellH);
      }
    });
  }

  const etiquetaOrientacion = orientacionDoc === "landscape" ? "horizontal" : "vertical";
  doc.save("loteria_tablas.pdf");
  setEstado(
    `PDF descargado: ${cantidad} tablas de ${anchoCm}×${altoCm} cm en ${paginasUsadas} página(s) (${etiquetaOrientacion}, máx. ${tablasPorPagina}/hoja).`
  );
}

/*****************************************************
 * PLANTILLA / LÁMINA (plantilla.jpg) – TAMAÑO EXACTO
 *****************************************************/
let plantillaCargada = null;
const RUTAS_PLANTILLA = [
  "plantilla.jpg",
  "plantilla.jpeg",
  "plantilla.png",
  "imagenes/plantilla.jpg",
  "Imagenes/plantilla.jpg",
  "img/plantilla.jpg"
];

async function cargarPlantilla() {
  if (plantillaCargada) return plantillaCargada;
  for (const ruta of RUTAS_PLANTILLA) {
    const res = await probarImagen(ruta);
    if (res) {
      plantillaCargada = { img: res.img, src: res.src };
      return plantillaCargada;
    }
  }
  return null;
}

function obtenerDimensionesLaminaCm() {
  const tam = document.getElementById("tamanoLamina")?.value || "carta";
  if (tam === "oficio") return { anchoCm: 35.56, altoCm: 21.59, label: "Oficio" };
  if (tam === "tabloide") return { anchoCm: 43.18, altoCm: 27.94, label: "Tabloide" };
  if (tam === "personalizado") {
    const w = Math.max(15, Math.min(120, parseFloat(document.getElementById("laminaAnchoCm")?.value || "35")));
    const h = Math.max(10, Math.min(90, parseFloat(document.getElementById("laminaAltoCm")?.value || "22")));
    return { anchoCm: w, altoCm: h, label: `${w}x${h}cm` };
  }
  return { anchoCm: 27.94, altoCm: 21.59, label: "Carta" };
}

function obtenerDimensionesTablaLaminaCm(hojaAnchoCm, hojaAltoCm) {
  const rawW = parseFloat(document.getElementById("laminaTablaAnchoCm")?.value || "");
  const rawH = parseFloat(document.getElementById("laminaTablaAltoCm")?.value || "");
  const maxW = Math.max(5, hojaAnchoCm - 2);
  const maxH = Math.max(5, hojaAltoCm - 2);

  const tablaAnchoCm = Number.isFinite(rawW) && rawW > 0
    ? Math.min(rawW, maxW)
    : Math.min(22, maxW);
  const tablaAltoCm = Number.isFinite(rawH) && rawH > 0
    ? Math.min(rawH, maxH)
    : Math.min(16, maxH);

  return { tablaAnchoCm, tablaAltoCm };
}

function renderizarLaminaCanvas() {
  const canvas = document.getElementById("canvasLamina");
  const wrap = document.getElementById("laminaPreviewWrap");
  if (!canvas) return null;

  const { anchoCm, altoCm } = obtenerDimensionesLaminaCm();
  const { tablaAnchoCm, tablaAltoCm } = obtenerDimensionesTablaLaminaCm(anchoCm, altoCm);
  const estilo = document.getElementById("estiloLamina")?.value || "clasico";

  const pxPerCm = 68;
  const width = Math.round(anchoCm * pxPerCm);
  const height = Math.round(altoCm * pxPerCm);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const tablaW = Math.round(tablaAnchoCm * pxPerCm);
  const tablaH = Math.round(tablaAltoCm * pxPerCm);
  const tablaX = Math.round((width - tablaW) / 2);
  const tablaY = Math.round((height - tablaH) / 2);

  if (plantillaCargada && plantillaCargada.img && plantillaCargada.img.naturalWidth > 0) {
    ctx.drawImage(plantillaCargada.img, tablaX, tablaY, tablaW, tablaH);
  } else {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(tablaX, tablaY, tablaW, tablaH);
    ctx.fillStyle = "#334155";
    ctx.font = `bold ${Math.max(14, Math.round(tablaH * 0.06))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`Tabla ${tablaAnchoCm} × ${tablaAltoCm} cm`, tablaX + tablaW / 2, tablaY + tablaH / 2 - 14);
    ctx.font = `${Math.max(11, Math.round(tablaH * 0.04))}px sans-serif`;
    ctx.fillText("Sube plantilla.jpg para mostrar el diseño", tablaX + tablaW / 2, tablaY + tablaH / 2 + 14);
  }

  if (estilo === "limpio") {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(2, width * 0.0025);
    ctx.strokeRect(tablaX, tablaY, tablaW, tablaH);
  } else {
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = Math.max(1.5, width * 0.0015);
    ctx.strokeRect(tablaX, tablaY, tablaW, tablaH);
  }

  wrap?.classList.remove("oculto");
  return canvas;
}

function descargarImagenLamina() {
  const canvas = renderizarLaminaCanvas();
  if (!canvas) return;
  const { anchoCm, altoCm, label } = obtenerDimensionesLaminaCm();
  const { tablaAnchoCm, tablaAltoCm } = obtenerDimensionesTablaLaminaCm(anchoCm, altoCm);
  const link = document.createElement("a");
  link.download = `lamina_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${tablaAnchoCm}x${tablaAltoCm}cm.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  setEstado(`Lámina PNG descargada: hoja ${label}, tabla de ${tablaAnchoCm}×${tablaAltoCm} cm.`);
}

async function descargarPDFLamina() {
  const jsPDFClass = obtenerJsPDF();
  if (!jsPDFClass) {
    setEstado("No se cargó la librería jsPDF. Revisa tu conexión a internet.");
    return;
  }

  if (!plantillaCargada) {
    await cargarPlantilla();
  }

  const { anchoCm, altoCm, label } = obtenerDimensionesLaminaCm();
  const widthMm = anchoCm * 10;
  const heightMm = altoCm * 10;

  const orientacionLamina = widthMm >= heightMm ? "landscape" : "portrait";
  const formatoLamina = orientacionLamina === "landscape" ? [heightMm, widthMm] : [widthMm, heightMm];
  const doc = new jsPDFClass({
    orientation: orientacionLamina,
    unit: "mm",
    format: formatoLamina
  });

  const finalW = doc.internal.pageSize.getWidth();
  const finalH = doc.internal.pageSize.getHeight();

  const { tablaAnchoCm, tablaAltoCm } = obtenerDimensionesTablaLaminaCm(anchoCm, altoCm);
  const tablaWMm = Math.min(finalW - 10, tablaAnchoCm * 10);
  const tablaHMm = Math.min(finalH - 10, tablaAltoCm * 10);
  const tablaXMm = (finalW - tablaWMm) / 2;
  const tablaYMm = (finalH - tablaHMm) / 2;

  if (plantillaCargada && plantillaCargada.src && plantillaCargada.src.startsWith("data:image/")) {
    const formato = plantillaCargada.src.includes("png") ? "PNG" : "JPEG";
    doc.addImage(plantillaCargada.src, formato, tablaXMm, tablaYMm, tablaWMm, tablaHMm);
  } else {
    const canvas = renderizarLaminaCanvas();
    if (canvas) {
      doc.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", tablaXMm, tablaYMm, tablaWMm, tablaHMm);
    }
  }

  const estilo = document.getElementById("estiloLamina")?.value || "clasico";
  doc.setDrawColor(estilo === "limpio" ? 15 : 100, estilo === "limpio" ? 23 : 116, estilo === "limpio" ? 42 : 139);
  doc.rect(tablaXMm, tablaYMm, tablaWMm, tablaHMm);

  doc.save(`lamina_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${tablaAnchoCm}x${tablaAltoCm}cm.pdf`);
  setEstado(`Lámina PDF descargada: hoja ${label}, tabla de ${tablaAnchoCm}×${tablaAltoCm} cm.`);
}

document.addEventListener("DOMContentLoaded", async () => {
  renderGrillaFijas();

  document.getElementById("tipoLoteria")?.addEventListener("change", e => {
    cambiarTipoLoteria(e.target.value);
  });

  document.getElementById("grid")?.addEventListener("change", () => {
    cartasFijas = {};
    renderGrillaFijas();
  });

  document.getElementById("btnLimpiarFijas")?.addEventListener("click", () => {
    cartasFijas = {};
    renderGrillaFijas();
  });

  document.getElementById("inputImagenesLamina")?.addEventListener("change", async e => {
    const files = Array.from(e.target.files || []);
    const plantillaFile = files.find(f => /^plantilla\./i.test(f.name));
    if (plantillaFile) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(plantillaFile);
      });
      const img = await new Promise(resolve => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = dataUrl;
      });
      if (img) {
        plantillaCargada = { img, src: dataUrl };
      }
    }
    const cartaFiles = files.filter(f => !/^plantilla\./i.test(f.name));
    if (cartaFiles.length > 0) {
      const total = await cargarImagenesDesdeInput(cartaFiles);
      setEstado(`Imágenes cargadas: ${total}/${NOMBRES_CARTAS.length}${plantillaCargada ? " + plantilla.jpg" : ""}.`);
    } else if (plantillaCargada) {
      setEstado("plantilla.jpg cargada para el modo Lámina.");
    }
    renderizarLaminaCanvas();
  });

  document.getElementById("btnGenerarTablas")?.addEventListener("click", async () => {
    if (imagenesCargadas.length === 0) {
      setEstado("Intentando cargar imágenes antes de generar el PDF...");
      await cargarImagenesDesdeCarpeta();
    }
    descargarPDFTablas();
  });

  document.getElementById("tamanoLamina")?.addEventListener("change", e => {
    const esCustom = e.target.value === "personalizado";
    document.getElementById("camposLaminaPersonalizada")?.classList.toggle("oculto", !esCustom);
    renderizarLaminaCanvas();
  });

  ["laminaTablaAnchoCm", "laminaTablaAltoCm", "laminaAnchoCm", "laminaAltoCm", "estiloLamina", "mostrarNumerosLamina"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", () => {
      renderizarLaminaCanvas();
    });
  });

  document.getElementById("btnGenerarLaminaImg")?.addEventListener("click", () => {
    descargarImagenLamina();
  });

  document.getElementById("btnGenerarPlantilla")?.addEventListener("click", async () => {
    await descargarPDFLamina();
  });

  setEstado("Buscando plantilla.jpg e imágenes (1.jpg..54.jpg)...");
  await cargarPlantilla();
  const encontradas = await cargarImagenesDesdeCarpeta();
  if (encontradas > 0) {
    setEstado(`Imágenes detectadas: ${encontradas}/${NOMBRES_CARTAS.length}.`);
  } else {
    setEstado("No se detectaron imágenes en carpeta (0/54). Revisa la ruta o súbelas manualmente.");
  }
});
