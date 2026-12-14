export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ fehler?: string }>;
}) {
  const { fehler } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-4">
      <h1 className="font-technical mb-4 text-lg font-bold uppercase tracking-wide">Wardrobe</h1>
      <form method="post" action="/api/login" className="flex flex-col gap-3">
        <input
          type="password"
          name="password"
          placeholder="Passwort"
          autoComplete="current-password"
          required
          autoFocus
          className="border border-current bg-transparent p-3"
        />
        <button type="submit" className="border border-current p-3 font-bold uppercase">
          Anmelden
        </button>
        {fehler && <p className="text-sm text-red-600">Falsches Passwort.</p>}
      </form>
    </main>
  );
}
