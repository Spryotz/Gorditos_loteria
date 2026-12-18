/*****************************************************
 * CONFIGURACIÓN DE IMÁGENES
 *****************************************************/

const imagenesLoteria = [
  "imagenes/1_el_gallo.jpg",
  "imagenes/2_el_diablo.jpg",
  "imagenes/3_la_dama.jpg",
  "imagenes/4_el_catrin.jpg",
  "imagenes/5_el_paraguas.jpg",
  "imagenes/6_la_sirena.jpg",
  "imagenes/7_la_escalera.jpg",
  "imagenes/8_la_botella.jpg",
  "imagenes/9_el_barril.jpg",
  "imagenes/10_el_arbol.jpg",
  "imagenes/11_el_melon.jpg",
  "imagenes/12_el_valiente.jpg",
  "imagenes/13_el_gorrito.jpg",
  "imagenes/14_la_muerte.jpg",
  "imagenes/15_la_pera.jpg",
  "imagenes/16_la_bandera.jpg",
  "imagenes/17_el_bandolon.jpg",
  "imagenes/18_el_violoncello.jpg",
  "imagenes/19_la_garza.jpg",
  "imagenes/20_el_pajaro.jpg",
  "imagenes/21_la_mano.jpg",
  "imagenes/22_la_bota.jpg",
  "imagenes/23_la_luna.jpg",
  "imagenes/24_el_cotorro.jpg",
  "imagenes/25_el_borracho.jpg",
  "imagenes/26_el_negrito.jpg",
  "imagenes/27_el_corazon.jpg",
  "imagenes/28_la_sandia.jpg",
  "imagenes/29_el_tambor.jpg",
  "imagenes/30_el_camaron.jpg",
  "imagenes/31_las_jaras.jpg",
  "imagenes/32_el_musico.jpg",
  "imagenes/33_la_arana.jpg",
  "imagenes/34_el_soldado.jpg",
  "imagenes/35_la_estrella.jpg",
  "imagenes/36_el_cazo.jpg",
  "imagenes/37_el_mundo.jpg",
  "imagenes/38_el_apache.jpg",
  "imagenes/39_el_nopal.jpg",
  "imagenes/40_el_alacran.jpg",
  "imagenes/41_la_rosa.jpg",
  "imagenes/42_la_calavera.jpg",
  "imagenes/43_la_campana.jpg",
  "imagenes/44_el_cantarito.jpg",
  "imagenes/45_el_venado.jpg",
  "imagenes/46_el_sol.jpg",
  "imagenes/47_la_corona.jpg",
  "imagenes/48_la_chalupa.jpg",
  "imagenes/49_el_pino.jpg",
  "imagenes/50_el_pescado.jpg",
  "imagenes/51_la_palma.jpg",
  "imagenes/52_la_maceta.jpg",
  "imagenes/53_el_arpa.jpg",
  "imagenes/54_la_rana.jpg"
];

/*****************************************************
 * UTILIDADES
 *****************************************************/

function mezclar(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

/*****************************************************
 * GENERADOR DE TABLAS
 *****************************************************/

function generarTablas() {
  const contenedor = document.getElementById("contenedor-tablas");
  contenedor.innerHTML = "";

  const cantidad = Number(document.getElementById("cantidad").value);
  const anchoTabla = Number(document.getElementById("anchoTabla").value);
  const altoTabla = Number(document.getElementById("altoTabla").value);

  const anchoCelda = anchoTabla / 5;
  const altoCelda = altoTabla / 5;

  for (let i = 0; i < cantidad; i++) {
    const tabla = document.createElement("div");
    tabla.className = "tabla";
    tabla.style.width = `${anchoTabla}mm`;
    tabla.style.height = `${altoTabla}mm`;

    const cartas = mezclar(imagenesLoteria).slice(0, 25);

    cartas.forEach(src => {
      const celda = document.createElement("div");
      celda.className = "celda";
      celda.style.width = `${anchoCelda}mm`;
      celda.style.height = `${altoCelda}mm`;

      const img = document.createElement("img");
      img.src = src;
      img.alt = "Carta de Lotería";

      celda.appendChild(img);
      tabla.appendChild(celda);
    });

    contenedor.appendChild(tabla);
  }
}

/*****************************************************
 * EXPORTAR PDF
 *****************************************************/

async function descargarPDF() {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF("p", "mm", "letter");

  const tablas = document.querySelectorAll(".tabla");
  let y = 10;

  for (let i = 0; i < tablas.length; i++) {
    if (y + 80 > 270) {
      pdf.addPage();
      y = 10;
    }

    await pdf.html(tablas[i], {
      x: 10,
      y: y,
      html2canvas: { scale: 0.7 }
    });

    y += 90;
  }

  pdf.save("loteria_mexicana.pdf");
}

/*****************************************************
 * INICIO
 *****************************************************/

window.onload = generarTablas;
