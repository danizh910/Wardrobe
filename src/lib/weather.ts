export interface WeatherInfo {
  temperatur: number;
  gefuehlteTemperatur: number;
  regenwahrscheinlichkeit: number;
}

function nearestIndex(times: string[], targetIso: string): number {
  const targetMs = new Date(targetIso).getTime();
  let bestIdx = 0;
  let bestDiff = Infinity;
  times.forEach((t, i) => {
    const diff = Math.abs(new Date(t).getTime() - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  });
  return bestIdx;
}

export async function getCurrentWeather(): Promise<WeatherInfo> {
  const lat = process.env.NEXT_PUBLIC_DEFAULT_LAT;
  const lon = process.env.NEXT_PUBLIC_DEFAULT_LON;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature&hourly=precipitation_probability&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Wetterdaten konnten nicht geladen werden");
  const data = await res.json();

  const idx = nearestIndex(data.hourly.time, data.current.time);

  return {
    temperatur: data.current.temperature_2m,
    gefuehlteTemperatur: data.current.apparent_temperature,
    regenwahrscheinlichkeit: data.hourly.precipitation_probability[idx] ?? 0,
  };
}
