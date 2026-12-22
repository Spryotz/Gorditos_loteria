/*****************************************************
 * Lotería PRO – Generador de Tablas + Plantillas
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

const RUTAS_IMAGENES = NOMBRES_CARTAS.map((_, i) => {
  const num = i + 1;
  const nombre = NOMBRES_CARTAS[i]
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
  return {
    id: num,
    nombre: NOMBRES_CARTAS[i],
    rutas: [
      `imagenes/${num}_${nombre}.jpg`,
      `imagenes/${num}.jpg`,
      `imagenes/${nombre}.jpg`
    ]
  };
});

let imagenesCargadas = []; // {id, nombre, img}
let cartasFijas = {};      // { "fila-col": idCarta }
let modoActual = "tablas";

/*****************************************************
 * UTILIDADES
 *****************************************************/
function mezclar(arr) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function cmAmm(cm) {
  return cm * 10;
}

function setEstado(texto) {
  const el = document.getElementById("estado");
  if (el) el.textContent = texto;
}

/*****************************************************
 * CARGA DE IMÁGENES
 *****************************************************/
async function cargarImagenesDesdeCarpeta() {
  const promesas = RUTAS_IMAGENES.map(carta => {
    return new Promise(resolve => {
      let intento = 0;
      function probar() {
        if (intento >= carta.rutas.length) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.onload = () => resolve({ id: carta.id, nombre: carta.nombre, img });
        img.onerror = () => { intento++; probar(); };
        img.src = carta.rutas[intento];
      }
      probar();
    });
  });

  const resultados = await Promise.all(promesas);
  const nuevas = resultados.filter(Boolean);

  if (nuevas.length > imagenesCargadas.length) {
    imagenesCargadas = nuevas;
  }
  return imagenesCargadas.length;
}

function cargarImagenesDesdeInput(files) {
  return new Promise(resolve => {
    const lista = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (lista.length === 0) {
      resolve(0);
      return;
    }

    lista.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    let cargadas = 0;
    const temp = [];

    lista.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = e => {
        const img = new Image();
        img.onload = () => {
          const id = idx + 1;
          temp.push({
            id,
            nombre: NOMBRES_CARTAS[idx] || `Carta ${id}`,
            img
          });
          cargadas++;
          if (cargadas === lista.length) {
            imagenesCargadas = temp.sort((a, b) => a.id - b.id);
            resolve(imagenesCargadas.length);
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  });
}

/*****************************************************
 * MODOS (Tablas / Plantilla)
 *****************************************************/
function cambiarModo(modo) {
  modoActual = modo;
  document.querySelectorAll(".modo-btn").forEach(btn => {
    btn.classList.toggle("activo", btn.data
... 
