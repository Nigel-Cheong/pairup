'use client';

import { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import { Header } from "@/components/header";
import { Dashboard } from "@/app/dashboard";
import { getTrainees, getPairs } from "@/lib/actions";
import { onAuthStateChanged, getAuth } from 'firebase/auth';
import { app } from '@/lib/firebase';

// Since we are using client-side data fetching for auth state,
// we'll also manage the trainees and pairs state on the client.
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [trainees, setTrainees] = useState<Awaited<ReturnType<typeof getTrainees>>['trainees']>([]);
  const [pairs, setPairs] = useState<Awaited<ReturnType<typeof getPairs>>['pairs']>([]);
  const [loading, setLoading] = useState(true);
  const auth = getAuth(app);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      fetchData();
    });

    const fetchData = async () => {
      setLoading(true);
      const [traineesResult, pairsResult] = await Promise.all([getTrainees(), getPairs()]);
      setTrainees(traineesResult.trainees || []);
      setPairs(pairsResult.pairs || []);
      setLoading(false);
    }
    
    fetchData();

    return () => unsubscribe();
  }, [auth]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header onUserChanged={setUser} />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Dashboard 
          initialTrainees={trainees || []} 
          initialPairs={pairs || []}
          user={user}
        />
      </main>
    </div>
  );
}
