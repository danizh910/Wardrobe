import { getSql, DEFAULT_USER_ID } from "@/lib/db";
import type { Item } from "@/lib/types";
import { KleiderschrankGrid } from "@/components/KleiderschrankGrid";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sql = getSql();
  const items = (await sql`
    select * from items
    where user_id = ${DEFAULT_USER_ID}
    order by created_at desc
  `) as Item[];

  return (
    <main className="mx-auto w-full max-w-md flex-1 p-4">
      <h1 className="font-technical mb-4 text-lg font-bold uppercase tracking-wide">
        Archive Collection
      </h1>
      <KleiderschrankGrid initialItems={items} />
    </main>
  );
}
