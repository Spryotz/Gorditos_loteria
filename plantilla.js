(() => {
  "use strict";
const { jsPDF } = window.jspdf;

const TOTAL_IMAGENES = 54;
const MARGEN_MM = 3;
const SEPARACION_MM = 3;

let imagenes = [];

// Carga las 54 cartas desde la carpeta "imagenes".
// Estructura esperada:
// Plantillas/
//   index.html
//   style.css
//   plantilla.js
//   imagenes/
//     1.jpg ... 54.jpg
async function cargarImagenes() {
  const promesas = [];

  for (let numero = 1; numero <= TOTAL_IMAGENES; numero++) {
    promesas.push(new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        console.error("No se pudo cargar la imagen:", img.src);
        resolve(null);
      };
      img.src = `imagenes/${numero}.jpg`;
    }));
  }

  const resultados = await Promise.all(promesas);
  imagenes = resultados.filter(Boolean);
  return imagenes.length;
}

// Calcula cuántas láminas completas caben en una hoja.
// Se contempla la separación entre láminas, pero no después de la última.
function calcularAcomodo(anchoHoja, altoHoja, anchoLam, altoLam) {
  const espacioW = anchoHoja - MARGEN_MM * 2;
  const espacioH = altoHoja - MARGEN_MM * 2;

  const columnas = Math.floor(
    (espacioW + SEPARACION_MM) / (anchoLam + SEPARACION_MM)
  );
  const filas = Math.floor(
    (espacioH + SEPARACION_MM) / (altoLam + SEPARACION_MM)
  );

  return {
    columnas,
    filas,
    total: Math.max(0, columnas) * Math.max(0, filas)
  };
}

function obtenerOrientacion(anchoLam, altoLam, preferencia) {
  // Carta estadounidense: 215.9 × 279.4 mm.
  const carta = { ancho: 215.9, alto: 279.4 };

  const vertical = calcularAcomodo(
    carta.ancho, carta.alto, anchoLam, altoLam
  );
  const horizontal = calcularAcomodo(
    carta.alto, carta.ancho, anchoLam, altoLam
  );

  if (preferencia === "portrait") {
    return {
      orientacion: "portrait",
      anchoHoja: carta.ancho,
      altoHoja: carta.alto,
      ...vertical
    };
  }

  if (preferencia === "landscape") {
    return {
      orientacion: "landscape",
      anchoHoja: carta.alto,
      altoHoja: carta.ancho,
      ...horizontal
    };
  }

  // En modo automático se elige la orientación que permita colocar más.
  // En empate se conserva vertical.
  if (horizontal.total > vertical.total) {
    return {
      orientacion: "landscape",
      anchoHoja: carta.alto,
      altoHoja: carta.ancho,
      ...horizontal
    };
  }

  return {
    orientacion: "portrait",
    anchoHoja: carta.ancho,
    altoHoja: carta.alto,
    ...vertical
  };
}

function dibujarLamina(doc, baseX, baseY, anchoLam, altoLam, columnas, filas) {
  const cartaW = anchoLam / columnas;
  const cartaH = altoLam / filas;

  let indice = 0;

  for (let fila = 0; fila < filas; fila++) {
    for (let columna = 0; columna < columnas; columna++) {
      const x = baseX + columna * cartaW;
      const y = baseY + fila * cartaH;

      doc.addImage(imagenes[indice], "JPEG", x, y, cartaW, cartaH);

      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.2);
      doc.rect(x, y, cartaW, cartaH);

      indice++;
    }
  }
}

async function generarPlantilla() {
  const boton = document.getElementById("lamPDF");
  const estado = document.getElementById("lamEstado");

  try {
    const cantidad = Number.parseInt(
      document.getElementById("lamCantidad").value, 10
    );
    const anchoCm = Number.parseFloat(
      document.getElementById("lamAncho").value
    );
    const altoCm = Number.parseFloat(
      document.getElementById("lamAlto").value
    );
    const orientacionElegida = document.getElementById("lamOrientacion").value;
    const grid = document.getElementById("lamGrid").value;

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      alert("Indica una cantidad de láminas igual o mayor que 1.");
      return;
    }

    if (!Number.isFinite(anchoCm) || !Number.isFinite(altoCm) ||
        anchoCm <= 0 || altoCm <= 0) {
      alert("Indica medidas válidas mayores que cero.");
      return;
    }

    if (!window.jspdf || !jsPDF) {
      alert("No se pudo cargar jsPDF. Revisa tu conexión a internet.");
      return;
    }

    boton.disabled = true;
    estado.textContent = "Cargando las 54 imágenes...";

    const cargadas = await cargarImagenes();

    if (cargadas !== TOTAL_IMAGENES) {
      alert(
        `Solo se pudieron cargar ${cargadas} de las 54 imágenes. ` +
        "Revisa que estén en la carpeta imagenes y se llamen 1.jpg a 54.jpg."
      );
      estado.textContent = "No se pudieron cargar todas las imágenes.";
      return;
    }

    const anchoLam = anchoCm * 10;
    const altoLam = altoCm * 10;

    const columnasCartas = grid === "9x6" ? 9 : 6;
    const filasCartas = grid === "9x6" ? 6 : 9;

    const acomodo = obtenerOrientacion(
      anchoLam, altoLam, orientacionElegida
    );

    if (acomodo.total < 1) {
      alert(
        "La lámina no cabe en una hoja tamaño carta con los márgenes de 3 mm. " +
        "Reduce sus medidas o cambia la orientación."
      );
      estado.textContent = "Las medidas no caben en la hoja.";
      return;
    }

    const doc = new jsPDF({
      orientation: acomodo.orientacion,
      unit: "mm",
      format: "letter"
    });

    const laminasPorHoja = acomodo.total;
    let laminaActual = 0;

    estado.textContent =
      `Generando PDF: ${acomodo.orientacion === "portrait" ? "vertical" : "horizontal"}, ` +
      `${laminasPorHoja} lámina(s) por hoja...`;

    while (laminaActual < cantidad) {
      const usadas = Math.min(laminasPorHoja, cantidad - laminaActual);

      // Centra el bloque de láminas realmente utilizadas en esta página.
      // Así, la última hoja no deja huecos innecesarios en un extremo.
      const columnasUsadas = Math.min(acomodo.columnas, usadas);
      const filasUsadas = Math.ceil(usadas / acomodo.columnas);

      const anchoBloque =
        columnasUsadas * anchoLam +
        (columnasUsadas - 1) * SEPARACION_MM;

      const altoBloque =
        filasUsadas * altoLam +
        (filasUsadas - 1) * SEPARACION_MM;

      const offsetX = (acomodo.anchoHoja - anchoBloque) / 2;
      const offsetY = (acomodo.altoHoja - altoBloque) / 2;

      for (let i = 0; i < usadas; i++) {
        const columna = i % acomodo.columnas;
        const fila = Math.floor(i / acomodo.columnas);

        const baseX = offsetX + columna * (anchoLam + SEPARACION_MM);
        const baseY = offsetY + fila * (altoLam + SEPARACION_MM);

        dibujarLamina(
          doc,
          baseX,
          baseY,
          anchoLam,
          altoLam,
          columnasCartas,
          filasCartas
        );
      }

      laminaActual += usadas;

      if (laminaActual < cantidad) {
        doc.addPage("letter", acomodo.orientacion);
      }
    }

    doc.save("laminas_loteria.pdf");

    estado.textContent =
      `PDF generado. ${cantidad} lámina(s), ${laminasPorHoja} por hoja, ` +
      `orientación ${acomodo.orientacion === "portrait" ? "vertical" : "horizontal"}.`;
  } catch (error) {
    console.error("Error al generar el PDF:", error);
    alert("Ocurrió un error al generar el PDF. Revisa la consola del navegador.");
    estado.textContent = "Ocurrió un error al generar el PDF.";
  } finally {
    boton.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const boton = document.getElementById("lamPDF");

  if (boton) {
    boton.addEventListener("click", generarPlantilla);
  }
});

})();
