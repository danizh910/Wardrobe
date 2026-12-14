import { COOKIE, MAX_AGE, safeEqual, token } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const pw = String(form.get("password") ?? "");
  const expected = process.env.WARDROBE_PASSWORD;
  const session = token();
  if (!expected || !session || !safeEqual(pw, expected)) {
    // Feste Verzögerung bremst Durchprobieren; reicht bei einem langen Zufallspasswort.
    await new Promise((r) => setTimeout(r, 1000));
    return new Response(null, { status: 303, headers: { Location: "/login?fehler=1" } });
  }
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/",
      "Set-Cookie": `${COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`,
    },
  });
}
