export interface Lugar {
  nombre: string;
  region?: string;
  pais?: string;
  lat: number;
  lon: number;
}

export interface Pronostico {
  actual: {
    temperatura: number;
    sensacion: number;
    humedad: number;
    viento: number;
    codigo: number;
    esDeDia: boolean;
    hora: string;
  };
  horas: { hora: string; temperatura: number; codigo: number; probLluvia: number; esDeDia: boolean }[];
  dias: { fecha: string; max: number; min: number; codigo: number; probLluvia: number }[];
}

export async function buscarCiudades(texto: string, signal?: AbortSignal): Promise<Lugar[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: texto, count: "6", language: "es", format: "json" }).toString();

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("No se pudo buscar la ciudad.");
  const data = (await res.json()) as {
    results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[];
  };

  return (data.results ?? []).map((r) => ({
    nombre: r.name,
    region: r.admin1,
    pais: r.country,
    lat: r.latitude,
    lon: r.longitude,
  }));
}

export async function obtenerPronostico(lat: number, lon: number): Promise<Pronostico> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
    hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "7",
  }).toString();

  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo obtener el pronóstico.");
  const d = await res.json();

  // Las horas vienen desde la medianoche de hoy: arrancamos desde la hora actual.
  const horaActual: string = d.current.time.slice(0, 13); // "2026-12-17T15"
  let inicio = (d.hourly.time as string[]).findIndex((t) => t.startsWith(horaActual));
  if (inicio < 0) inicio = 0;

  const horas = (d.hourly.time as string[]).slice(inicio, inicio + 24).map((hora, i) => ({
    hora,
    temperatura: d.hourly.temperature_2m[inicio + i],
    codigo: d.hourly.weather_code[inicio + i],
    probLluvia: d.hourly.precipitation_probability[inicio + i] ?? 0,
    esDeDia: d.hourly.is_day[inicio + i] === 1,
  }));

  const dias = (d.daily.time as string[]).map((fecha, i) => ({
    fecha,
    max: d.daily.temperature_2m_max[i],
    min: d.daily.temperature_2m_min[i],
    codigo: d.daily.weather_code[i],
    probLluvia: d.daily.precipitation_probability_max[i] ?? 0,
  }));

  return {
    actual: {
      temperatura: d.current.temperature_2m,
      sensacion: d.current.apparent_temperature,
      humedad: d.current.relative_humidity_2m,
      viento: d.current.wind_speed_10m,
      codigo: d.current.weather_code,
      esDeDia: d.current.is_day === 1,
      hora: d.current.time,
    },
    horas,
    dias,
  };
}

// Nombre aproximado de la ciudad a partir de coordenadas (para el botón de ubicación).
export async function nombreDesdeCoordenadas(lat: number, lon: number): Promise<string> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`;
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const d = await res.json();
    return d.city || d.locality || d.principalSubdivision || "Mi ubicación";
  } catch {
    return "Mi ubicación";
  }
}
