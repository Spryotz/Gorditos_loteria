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
  // Prioridad directa para 1.jpg .. 54.jpg en /imagenes/ y en la raíz del repo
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

let imagenesCargadas = []; // [{id, nombre, img, src}]
let cartasFijas = {};      // { "fila-col": idCarta }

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

function descargarPDFTablas() {
  const jsPDFClass = obtenerJsPDF();
  if (!jsPDFClass) {
    setEstado("No se cargó la librería jsPDF. Revisa tu conexión a internet.");
    return;
  }

  const gridSize = parseInt(document.getElementById("grid")?.value || "4", 10);
  const cantidad = Math.min(100, Math.max(1, parseInt(document.getElementById("cantidad")?.value || "10", 10)));
  const anchoCm = parseFloat(document.getElementById("ancho")?.value || "6");
  const altoCm = parseFloat(document.getElementById("alto")?.value || "6");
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

  const doc = new jsPDFClass({ orientation: "portrait", unit: "mm", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  for (let t = 0; t < cantidad; t++) {
    if (t > 0) doc.addPage();
    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.rect(0, 0, pageW, pageH, "F");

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

    const totalW = Math.min(pageW - 24, gridSize * anchoCm * 10);
    const totalH = Math.min(pageH - 36, gridSize * altoCm * 10);
    const cellW = totalW / gridSize;
    const cellH = totalH / gridSize;
    const startX = (pageW - totalW) / 2;
    const startY = 20;

    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(`Tabla #${t + 1}`, startX, 14);

    celdas.forEach((carta, cIdx) => {
      const r = Math.floor(cIdx / gridSize);
      const c = cIdx % gridSize;
      const x = startX + c * cellW;
      const y = startY + r * cellH;

      if (contornos) {
        doc.setDrawColor(30, 41, 59);
        doc.rect(x, y, cellW, cellH);
      }

      const imgPDF = obtenerSrcParaPDF(carta);
      if (imgPDF) {
        try {
          doc.addImage(imgPDF.dataUrl, imgPDF.formato, x + 1, y + 1, cellW - 2, cellH - 2);
        } catch (_) {
          doc.setFontSize(8);
          doc.text(`#${carta.id} ${carta.nombre}`, x + 2, y + cellH / 2);
        }
      } else {
        doc.setFontSize(8);
        doc.text(`#${carta.id}`, x + 2, y + 6);
        doc.text(carta.nombre.slice(0, 14), x + 2, y + cellH / 2);
      }
    });
  }

  doc.save("loteria_tablas.pdf");
  setEstado(`PDF descargado con ${cantidad} tablas.`);
}

/*****************************************************
 * LÁMINAS DE BARAJA (9x6 = 54 CARTAS) – HORIZONTAL
 *****************************************************/
const PALETA_LAMINA = [
  "#16a34a", "#dc2626", "#0ea5e9", "#eab308", "#2563eb",
  "#ec4899", "#0284c7", "#ef4444", "#15803d"
];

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

function renderizarLaminaCanvas() {
  const canvas = document.getElementById("canvasLamina");
  const wrap = document.getElementById("laminaPreviewWrap");
  if (!canvas) return null;

  const { anchoCm, altoCm } = obtenerDimensionesLaminaCm();
  const estilo = document.getElementById("estiloLamina")?.value || "clasico";
  const mostrarTexto = Boolean(document.getElementById("mostrarNumerosLamina")?.checked);

  const pxPerCm = 68;
  const width = Math.round(anchoCm * pxPerCm);
  const height = Math.round(altoCm * pxPerCm);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const cols = 9;
  const rows = 6;
  const pad = Math.round(Math.min(width, height) * 0.015);
  const cellW = (width - pad * 2) / cols;
  const cellH = (height - pad * 2) / rows;
  const pool = construirPoolCartas();

  for (let i = 0; i < 54; i++) {
    const id = i + 1;
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = pad + c * cellW;
    const y = pad + r * cellH;

    const bgColor = estilo === "clasico"
      ? PALETA_LAMINA[(r * 3 + c) % PALETA_LAMINA.length]
      : "#f8fafc";

    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, cellW, cellH);

    const carta = pool.find(item => item.id === id) || {
      id,
      nombre: NOMBRES_CARTAS[i],
      img: null,
      src: null
    };

    const bannerH = mostrarTexto ? Math.max(18, cellH * 0.16) : 0;
    const imgPad = Math.max(3, Math.min(cellW, cellH) * 0.04);
    const imgX = x + imgPad;
    const imgY = y + imgPad;
    const imgW = Math.max(10, cellW - imgPad * 2);
    const imgH = Math.max(10, cellH - bannerH - imgPad * 1.6);

    if (carta.img && carta.img.complete && carta.img.naturalWidth > 0) {
      const ratio = Math.min(imgW / carta.img.naturalWidth, imgH / carta.img.naturalHeight);
      const drawW = carta.img.naturalWidth * ratio;
      const drawH = carta.img.naturalHeight * ratio;
      ctx.drawImage(carta.img, imgX + (imgW - drawW) / 2, imgY + (imgH - drawH) / 2, drawW, drawH);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(imgX, imgY, imgW, imgH);
      ctx.fillStyle = "#0f172a";
      ctx.font = `bold ${Math.max(12, Math.round(cellH * 0.14))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`#${id}`, imgX + imgW / 2, imgY + imgH / 2);
    }

    if (mostrarTexto) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.font = `bold ${Math.max(11, Math.round(cellH * 0.11))}px sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(String(id), x + 5, y + 3);

      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fillRect(x, y + cellH - bannerH, cellW, bannerH);
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.max(9, Math.round(bannerH * 0.56))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(carta.nombre.toUpperCase(), x + cellW / 2, y + cellH - bannerH / 2, cellW - 6);
    }

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(1.5, width * 0.0018);
    ctx.strokeRect(x, y, cellW, cellH);
  }

  wrap?.classList.remove("oculto");
  return canvas;
}

function descargarImagenLamina() {
  const canvas = renderizarLaminaCanvas();
  if (!canvas) return;
  const { label } = obtenerDimensionesLaminaCm();
  const link = document.createElement("a");
  link.download = `lamina_loteria_54_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  setEstado(`Lámina PNG descargada (${label}, horizontal).`);
}

function descargarPDFLamina() {
  const jsPDFClass = obtenerJsPDF();
  if (!jsPDFClass) {
    setEstado("No se cargó la librería jsPDF. Revisa tu conexión a internet.");
    return;
  }

  const { anchoCm, altoCm, label } = obtenerDimensionesLaminaCm();
  const widthMm = anchoCm * 10;
  const heightMm = altoCm * 10;

  const doc = new jsPDFClass({
    orientation: "landscape",
    unit: "mm",
    format: [widthMm, heightMm]
  });

  const canvas = renderizarLaminaCanvas();
  if (canvas) {
    doc.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, widthMm, heightMm);
  }

  doc.save(`lamina_loteria_54_${label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf`);
  setEstado(`Lámina PDF horizontal descargada (${label}).`);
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
    const total = await cargarImagenesDesdeInput(e.target.files);
    setEstado(`Imágenes cargadas: ${total}/${NOMBRES_CARTAS.length}.`);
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

  ["laminaAnchoCm", "laminaAltoCm", "estiloLamina", "mostrarNumerosLamina"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", () => {
      renderizarLaminaCanvas();
    });
  });

  document.getElementById("btnGenerarLaminaImg")?.addEventListener("click", () => {
    descargarImagenLamina();
  });

  document.getElementById("btnGenerarPlantilla")?.addEventListener("click", () => {
    descargarPDFLamina();
  });

  setEstado("Buscando imágenes (1.jpg..54.jpg)...");
  const encontradas = await cargarImagenesDesdeCarpeta();
  if (encontradas > 0) {
    setEstado(`Imágenes detectadas: ${encontradas}/${NOMBRES_CARTAS.length}.`);
  } else {
    setEstado("No se detectaron imágenes en carpeta (0/54). Revisa la ruta o súbelas manualmente.");
  }
});
