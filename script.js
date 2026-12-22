/* Generador principal de tablas de lotería
   Requiere jsPDF 2.5.x cargado antes de este archivo.
   IDs del generador de tablas con prefijo tbl para evitar conflictos.
*/
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const PX_POR_CM = 100;
  const MARGEN_PDF_CM = 0.5;
  const estado = { tablas: [], imagenFondo: null, ultimaConfiguracion: null };

  const obtener = (id, defecto) => {
    const e = $(id);
    return e && e.value !== "" ? e.value : defecto;
  };
  const numero = (id, defecto) => {
    const n = Number(obtener(id, defecto));
    return Number.isFinite(n) ? n : defecto;
  };

  function leerConfiguracion() {
    return {
      cantidad: Math.floor(numero("tblCantidad", 1)),
      ancho: numero("tblAncho", 10),
      alto: numero("tblAlto", 15),
      filas: Math.floor(numero("tblFormato", 3)),
      columnas: Math.floor(numero("tblFormato", 3)),
      separacion: Math.max(0, numero("tblSeparacion", 0.5)),
      fondo: obtener("tblFondo", "color"),
      colorFondo: obtener("tblColorFondo", "#ffffff"),
      forma: obtener("tblForma", "cuadrado"),
      colorFigura: obtener("tblColorFigura", "#222222")
    };
  }

  function validar(c) {
    if (!Number.isInteger(c.cantidad) || c.cantidad < 1 || c.cantidad > 100)
      throw new Error("La cantidad de tablas debe estar entre 1 y 100.");
    if (c.ancho <= 0 || c.alto <= 0 || c.ancho > 100 || c.alto > 100)
      throw new Error("El ancho y el alto deben ser mayores que 0 y no superar 100 cm.");
    if (![3, 4, 5, 6].includes(c.filas) || ![3, 4, 5, 6].includes(c.columnas))
      throw new Error("Las filas y columnas deben ser 3, 4, 5 o 6.");
  }

  const aleatorio = (max) => Math.floor(Math.random() * max);
  function colorAleatorio() {
    const tonos = ["#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#00c7be",
      "#007aff", "#5856d6", "#af52de", "#ff2d55", "#222222"];
    return tonos[aleatorio(tonos.length)];
  }

  function crearPatron(c) {
    const total = c.filas * c.columnas;
    const celdas = Array(total).fill(null);
    const cantidadFiguras = Math.max(1, Math.ceil(total * (0.45 + Math.random() * 0.35)));
    const indices = Array.from({ length: total }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = aleatorio(i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (let i = 0; i < cantidadFiguras; i++) {
      celdas[indices[i]] = {
        forma: c.forma === "aleatoria"
          ? ["cuadrado", "circulo", "triangulo", "rectangulo"][aleatorio(4)]
          : c.forma,
        color: c.colorFigura === "aleatorio" ? colorAleatorio() : c.colorFigura
      };
    }
    return celdas;
  }

  function dibujarForma(ctx, forma, x, y, w, h, color) {
    const cx = x + w / 2, cy = y + h / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    if (forma === "circulo") {
      ctx.arc(cx, cy, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    } else if (forma === "triangulo") {
      const r = Math.min(w, h) * 0.39;
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.lineTo(cx - r, cy + r);
      ctx.closePath();
    } else if (forma === "rectangulo") {
      const rw = w * 0.30, rh = h * 0.72;
      ctx.rect(cx - rw / 2, cy - rh / 2, rw, rh);
    } else {
      const lado = Math.min(w, h) * 0.68;
      ctx.rect(cx - lado / 2, cy - lado / 2, lado, lado);
    }
    ctx.fill();
  }

  function dibujarFondo(ctx, ancho, alto, c) {
    if (c.fondo === "imagen" && estado.imagenFondo) {
      ctx.drawImage(estado.imagenFondo, 0, 0, ancho, alto);
      return;
    }
    if (c.fondo === "neon" || c.fondo === "degradado") {
      const grad = ctx.createLinearGradient(0, 0, ancho, alto);
      if (c.fondo === "neon") {
        grad.addColorStop(0, "#16002b");
        grad.addColorStop(0.5, "#071b45");
        grad.addColorStop(1, "#3b003b");
      } else {
        grad.addColorStop(0, c.colorFondo);
        grad.addColorStop(1, "#ffffff");
      }
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = c.colorFondo;
    }
    ctx.fillRect(0, 0, ancho, alto);
    if (c.fondo === "textura") {
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = "#555";
      ctx.lineWidth = 1;
      const paso = Math.max(12, Math.round(PX_POR_CM * 0.35));
      for (let x = -alto; x < ancho + alto; x += paso) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + alto, alto);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function crearCanvasTabla(c) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(c.ancho * PX_POR_CM);
    canvas.height = Math.round(c.alto * PX_POR_CM);
    const ctx = canvas.getContext("2d");
    dibujarFondo(ctx, canvas.width, canvas.height, c);
    const celdaW = canvas.width / c.columnas;
    const celdaH = canvas.height / c.filas;
    crearPatron(c).forEach((figura, i) => {
      if (!figura) return;
      dibujarForma(ctx, figura.forma,
        (i % c.columnas) * celdaW,
        Math.floor(i / c.columnas) * celdaH,
        celdaW, celdaH, figura.color);
    });
    return canvas;
  }

  function mostrarVistaPrevia() {
    const contenedor = $("tblVistaPrevia");
    if (!contenedor) return;
    contenedor.innerHTML = "";
    const fragmento = document.createDocumentFragment();
    estado.tablas.slice(0, 12).forEach((canvas, i) => {
      const envoltura = document.createElement("div");
      envoltura.className = "tabla-generada";
      const copia = document.createElement("canvas");
      copia.width = canvas.width;
      copia.height = canvas.height;
      copia.style.width = "min(100%, 220px)";
      copia.style.height = "auto";
      copia.style.display = "block";
      copia.getContext("2d").drawImage(canvas, 0, 0);
      envoltura.appendChild(copia);
      const etiqueta = document.createElement("small");
      etiqueta.textContent = `Tabla ${i + 1}`;
      envoltura.appendChild(etiqueta);
      fragmento.appendChild(envoltura);
    });
    contenedor.appendChild(fragmento);
    if (estado.tablas.length > 12) {
      const nota = document.createElement("p");
      nota.textContent = `Vista previa de 12 de ${estado.tablas.length} tablas.`;
      contenedor.appendChild(nota);
    }
  }

  function anunciar(mensaje) {
    const salida = $("tblMensaje");
    if (salida) salida.textContent = mensaje;
  }

  function generarTablas() {
    try {
      const c = leerConfiguracion();
      validar(c);
      estado.tablas = Array.from({ length: c.cantidad }, () => crearCanvasTabla(c));
      estado.ultimaConfiguracion = c;
      mostrarVistaPrevia();
      const boton = $("tblDescargar");
      if (boton) boton.disabled = false;
      anunciar(`Se generaron ${estado.tablas.length} tablas.`);
    } catch (error) {
      alert(error.message);
    }
  }

  function calcularAcomodo(anchoPagina, altoPagina, anchoTabla, altoTabla, gap) {
    const disponibleW = anchoPagina - 2 * MARGEN_PDF_CM;
    const disponibleH = altoPagina - 2 * MARGEN_PDF_CM;
    const columnas = Math.floor((disponibleW + gap) / (anchoTabla + gap));
    const filas = Math.floor((disponibleH + gap) / (altoTabla + gap));
    return { columnas: Math.max(0, columnas), filas: Math.max(0, filas),
      total: Math.max(0, columnas) * Math.max(0, filas) };
  }

  function descargarPDF() {
    if (!estado.tablas.length || !estado.ultimaConfiguracion) {
      alert("Primero genera las tablas.");
      return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("No se encontró jsPDF. Verifica que la biblioteca esté cargada en el HTML.");
      return;
    }
    const c = estado.ultimaConfiguracion;
    const doc = new window.jspdf.jsPDF({ orientation: "portrait", unit: "cm", format: "letter" });
    const paginas = { portrait: [21.59, 27.94], landscape: [27.94, 21.59] };
    const vertical = calcularAcomodo(...paginas.portrait, c.ancho, c.alto, c.separacion);
    const horizontal = calcularAcomodo(...paginas.landscape, c.ancho, c.alto, c.separacion);
    const orientacion = horizontal.total > vertical.total ? "landscape" : "portrait";
    const medidas = paginas[orientacion];
    const acomodo = orientacion === "landscape" ? horizontal : vertical;
    if (acomodo.total < 1) {
      alert("Una tabla no cabe en una hoja carta con las dimensiones y márgenes actuales. Reduce su tamaño.");
      return;
    }

    const porPagina = acomodo.total;
    const totalPaginas = Math.ceil(estado.tablas.length / porPagina);
    for (let p = 0; p < totalPaginas; p++) {
      if (p > 0) doc.addPage("letter", orientacion);
      const inicio = p * porPagina;
      const fin = Math.min(inicio + porPagina, estado.tablas.length);
      const usadas = fin - inicio;
      const columnasUsadas = Math.min(acomodo.columnas, usadas);
      const filasUsadas = Math.ceil(usadas / acomodo.columnas);
      const bloqueW = columnasUsadas * c.ancho + (columnasUsadas - 1) * c.separacion;
      const bloqueH = filasUsadas * c.alto + (filasUsadas - 1) * c.separacion;
      const offsetX = (medidas[0] - bloqueW) / 2;
      const offsetY = (medidas[1] - bloqueH) / 2;

      for (let i = inicio; i < fin; i++) {
        const local = i - inicio;
        const columna = local % acomodo.columnas;
        const fila = Math.floor(local / acomodo.columnas);
        const x = offsetX + columna * (c.ancho + c.separacion);
        const y = offsetY + fila * (c.alto + c.separacion);
        doc.addImage(estado.tablas[i].toDataURL("image/png"), "PNG", x, y, c.ancho, c.alto);
      }
    }
    doc.save("tablas_de_loteria.pdf");
    anunciar(`PDF creado: ${totalPaginas} página(s).`);
  }

  function configurarCargaDeFondo() {
    const selector = $("tblFondoImagen");
    if (!selector) return;
    selector.addEventListener("change", () => {
      const archivo = selector.files && selector.files[0];
      if (!archivo) { estado.imagenFondo = null; return; }
      if (!archivo.type.startsWith("image/")) {
        alert("Selecciona un archivo de imagen válido.");
        selector.value = "";
        return;
      }
      const lector = new FileReader();
      lector.onload = () => {
        const img = new Image();
        img.onload = () => {
          estado.imagenFondo = img;
          anunciar("Imagen de fondo cargada. Genera nuevamente las tablas para aplicarla.");
        };
        img.onerror = () => alert("No se pudo leer la imagen seleccionada.");
        img.src = lector.result;
      };
      lector.readAsDataURL(archivo);
    });
  }

  function iniciar() {
    const generar = $("tblGenerar");
    const descargar = $("tblDescargar");
    if (generar) generar.addEventListener("click", generarTablas);
    if (descargar) {
      descargar.addEventListener("click", descargarPDF);
      descargar.disabled = true;
    }
    document.querySelectorAll('[data-accion="tblGenerar"]').forEach(el =>
      el.addEventListener("click", generarTablas));
    document.querySelectorAll('[data-accion="tblDescargar"]').forEach(el =>
      el.addEventListener("click", descargarPDF));
    configurarCargaDeFondo();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
