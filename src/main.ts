import "./style.css"
import { buscarCiudades, obtenerPronostico, nombreDesdeCoordenadas, type Lugar, type Pronostico } from "./api";
import { infoClima } from "./codigos";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const form = $<HTMLFormElement>("buscador");
const input = $<HTMLInputElement>("busqueda");
const listaSugerencias = $<HTMLUListElement>("sugerencias");
const botonUbicacion = $<HTMLButtonElement>("ubicacion");
const estado = $<HTMLParagraphElement>("estado");
const contenido = $<HTMLElement>("contenido");

const CLAVE_GUARDADO = "clima:ultimo-lugar";
const LUGAR_POR_DEFECTO: Lugar = { nombre: "Buenos Aires", pais: "Argentina", lat: -34.6037, lon: -58.3816 };

// ---------- Utilidades ----------

const grados = (n: number) => `${Math.round(n)}°`;

function formatearDia(fecha: string, indice: number) {
  if (indice === 0) return "Hoy";
  if (indice === 1) return "Mañana";
  const d = new Date(fecha + "T12:00:00");
  const texto = d.toLocaleDateString("es-AR", { weekday: "long" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function mostrarEstado(mensaje: string, esError = false) {
  estado.textContent = mensaje;
  estado.classList.toggle("error", esError);
  estado.hidden = false;
}

function guardarLugar(lugar: Lugar) {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(lugar));
  } catch {}
}

function leerLugarGuardado(): Lugar | null {
  try {
    const crudo = localStorage.getItem(CLAVE_GUARDADO);
    return crudo ? (JSON.parse(crudo) as Lugar) : null;
  } catch {
    return null;
  }
}

// ---------- Render ----------

function render(lugar: Lugar, p: Pronostico) {
  const actual = infoClima(p.actual.codigo, p.actual.esDeDia);
  document.body.dataset.tema = p.actual.esDeDia ? actual.tema : "noche";

  $("ciudad").textContent = lugar.nombre;
  $("fecha").textContent = [lugar.region, lugar.pais].filter(Boolean).join(", ");
  $("icono-actual").textContent = actual.icono;
  $("temp-actual").textContent = grados(p.actual.temperatura);
  $("descripcion").textContent = actual.texto;
  $("sensacion").textContent = grados(p.actual.sensacion);
  $("humedad").textContent = `${p.actual.humedad}%`;
  $("viento").textContent = `${Math.round(p.actual.viento)} km/h`;
  $("lluvia").textContent = `${p.dias[0]?.probLluvia ?? 0}%`;

  $("horas").innerHTML = p.horas
    .map((h, i) => {
      const info = infoClima(h.codigo, h.esDeDia);
      const etiqueta = i === 0 ? "Ahora" : `${h.hora.slice(11, 13)} h`;
      return `
        <div class="hora">
          <span class="tenue">${etiqueta}</span>
          <span class="icono" title="${info.texto}">${info.icono}</span>
          <strong>${grados(h.temperatura)}</strong>
          <span class="prob">${h.probLluvia >= 20 ? `💧${h.probLluvia}%` : "&nbsp;"}</span>
        </div>`;
    })
    .join("");

  const minSemana = Math.min(...p.dias.map((d) => d.min));
  const maxSemana = Math.max(...p.dias.map((d) => d.max));
  const rango = maxSemana - minSemana || 1;

  $("dias").innerHTML = p.dias
    .map((d, i) => {
      const info = infoClima(d.codigo);
      const desde = ((d.min - minSemana) / rango) * 100;
      const ancho = ((d.max - d.min) / rango) * 100;
      return `
        <li class="dia">
          <span class="dia-nombre">${formatearDia(d.fecha, i)}</span>
          <span class="icono" title="${info.texto}">${info.icono}</span>
          <span class="prob">${d.probLluvia >= 20 ? `💧${d.probLluvia}%` : ""}</span>
          <span class="tenue">${grados(d.min)}</span>
          <span class="barra-temp"><span style="left:${desde}%;width:${Math.max(ancho, 4)}%"></span></span>
          <strong>${grados(d.max)}</strong>
        </li>`;
    })
    .join("");

  estado.hidden = true;
  contenido.hidden = false;
}

async function cargarLugar(lugar: Lugar) {
  mostrarEstado(`Cargando el clima de ${lugar.nombre}...`);
  try {
    const pronostico = await obtenerPronostico(lugar.lat, lugar.lon);
    render(lugar, pronostico);
    guardarLugar(lugar);
  } catch (e) {
    contenido.hidden = true;
    mostrarEstado(e instanceof Error ? e.message : "Ocurrió un error.", true);
  }
}

// ---------- Buscador con sugerencias ----------

let temporizador: number | undefined;
let pedidoEnCurso: AbortController | undefined;
let sugerenciasActuales: Lugar[] = [];

function ocultarSugerencias() {
  listaSugerencias.hidden = true;
  listaSugerencias.innerHTML = "";
}

function mostrarSugerencias(lugares: Lugar[]) {
  sugerenciasActuales = lugares;
  if (!lugares.length) {
    listaSugerencias.innerHTML = `<li class="vacio">No se encontraron ciudades</li>`;
  } else {
    listaSugerencias.innerHTML = lugares
      .map(
        (l, i) =>
          `<li data-i="${i}"><strong>${l.nombre}</strong> <span class="tenue">${[l.region, l.pais].filter(Boolean).join(", ")}</span></li>`
      )
      .join("");
  }
  listaSugerencias.hidden = false;
}

input.addEventListener("input", () => {
  clearTimeout(temporizador);
  const texto = input.value.trim();
  if (texto.length < 2) return ocultarSugerencias();

  // Espera 300 ms sin escribir antes de buscar (debounce).
  temporizador = window.setTimeout(async () => {
    pedidoEnCurso?.abort();
    pedidoEnCurso = new AbortController();
    try {
      mostrarSugerencias(await buscarCiudades(texto, pedidoEnCurso.signal));
    } catch (e) {
      if ((e as Error).name !== "AbortError") ocultarSugerencias();
    }
  }, 300);
});

listaSugerencias.addEventListener("click", (e) => {
  const item = (e.target as HTMLElement).closest("li[data-i]") as HTMLElement | null;
  if (!item) return;
  const lugar = sugerenciasActuales[Number(item.dataset.i)];
  input.value = "";
  ocultarSugerencias();
  cargarLugar(lugar);
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const texto = input.value.trim();
  if (!texto) return;
  const resultados = sugerenciasActuales.length ? sugerenciasActuales : await buscarCiudades(texto).catch(() => []);
  if (resultados[0]) {
    input.value = "";
    ocultarSugerencias();
    cargarLugar(resultados[0]);
  }
});

document.addEventListener("click", (e) => {
  if (!form.contains(e.target as Node)) ocultarSugerencias();
});

// ---------- Mi ubicación ----------

botonUbicacion.addEventListener("click", () => {
  if (!navigator.geolocation) return mostrarEstado("Tu navegador no permite obtener la ubicación.", true);
  mostrarEstado("Obteniendo tu ubicación...");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      const nombre = await nombreDesdeCoordenadas(coords.latitude, coords.longitude);
      cargarLugar({ nombre, lat: coords.latitude, lon: coords.longitude });
    },
    () => mostrarEstado("No se pudo obtener tu ubicación. Revisá los permisos del navegador.", true),
    { timeout: 10_000 }
  );
});

// ---------- Inicio ----------

cargarLugar(leerLugarGuardado() ?? LUGAR_POR_DEFECTO);
