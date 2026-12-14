import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getCurrentWeather } from "@/lib/weather";

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;
  try {
    const weather = await getCurrentWeather();
    return NextResponse.json(weather);
  } catch {
    return NextResponse.json(
      { error: "Wetterdaten aktuell nicht verfuegbar." },
      { status: 502 }
    );
  }
}
