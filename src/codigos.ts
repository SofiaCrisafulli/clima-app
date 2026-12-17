// Códigos de clima WMO que usa Open-Meteo → descripción, ícono y tema de fondo.

type Tema = "despejado" | "nublado" | "lluvia" | "tormenta" | "nieve" | "niebla";

interface InfoClima {
  texto: string;
  dia: string;
  noche: string;
  tema: Tema;
}

const CODIGOS: Record<number, InfoClima> = {
  0: { texto: "Despejado", dia: "☀️", noche: "🌙", tema: "despejado" },
  1: { texto: "Mayormente despejado", dia: "🌤️", noche: "🌙", tema: "despejado" },
  2: { texto: "Parcialmente nublado", dia: "⛅", noche: "☁️", tema: "nublado" },
  3: { texto: "Nublado", dia: "☁️", noche: "☁️", tema: "nublado" },
  45: { texto: "Niebla", dia: "🌫️", noche: "🌫️", tema: "niebla" },
  48: { texto: "Niebla con escarcha", dia: "🌫️", noche: "🌫️", tema: "niebla" },
  51: { texto: "Llovizna leve", dia: "🌦️", noche: "🌧️", tema: "lluvia" },
  53: { texto: "Llovizna", dia: "🌦️", noche: "🌧️", tema: "lluvia" },
  55: { texto: "Llovizna intensa", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  56: { texto: "Llovizna helada", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  57: { texto: "Llovizna helada intensa", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  61: { texto: "Lluvia leve", dia: "🌦️", noche: "🌧️", tema: "lluvia" },
  63: { texto: "Lluvia", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  65: { texto: "Lluvia intensa", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  66: { texto: "Lluvia helada", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  67: { texto: "Lluvia helada intensa", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  71: { texto: "Nevada leve", dia: "🌨️", noche: "🌨️", tema: "nieve" },
  73: { texto: "Nevada", dia: "🌨️", noche: "🌨️", tema: "nieve" },
  75: { texto: "Nevada intensa", dia: "❄️", noche: "❄️", tema: "nieve" },
  77: { texto: "Granos de nieve", dia: "🌨️", noche: "🌨️", tema: "nieve" },
  80: { texto: "Chaparrones leves", dia: "🌦️", noche: "🌧️", tema: "lluvia" },
  81: { texto: "Chaparrones", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  82: { texto: "Chaparrones fuertes", dia: "🌧️", noche: "🌧️", tema: "lluvia" },
  85: { texto: "Chaparrones de nieve", dia: "🌨️", noche: "🌨️", tema: "nieve" },
  86: { texto: "Chaparrones de nieve fuertes", dia: "❄️", noche: "❄️", tema: "nieve" },
  95: { texto: "Tormenta", dia: "⛈️", noche: "⛈️", tema: "tormenta" },
  96: { texto: "Tormenta con granizo", dia: "⛈️", noche: "⛈️", tema: "tormenta" },
  99: { texto: "Tormenta fuerte con granizo", dia: "⛈️", noche: "⛈️", tema: "tormenta" },
};

const DESCONOCIDO: InfoClima = { texto: "Sin datos", dia: "❔", noche: "❔", tema: "nublado" };

export function infoClima(codigo: number, esDeDia = true) {
  const info = CODIGOS[codigo] ?? DESCONOCIDO;
  return { texto: info.texto, icono: esDeDia ? info.dia : info.noche, tema: info.tema };
}
