import { Header } from "@/components/header";
import { Dashboard } from "@/app/dashboard";
import { getTrainees, getPairs } from "@/lib/actions";

export const revalidate = 0;

export default async function Home() {
  const traineesResult = await getTrainees();
  const pairsResult = await getPairs();

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Dashboard 
          initialTrainees={traineesResult.trainees || []} 
          initialPairs={pairsResult.pairs || []} 
        />
      </main>
    </div>
  );
}
