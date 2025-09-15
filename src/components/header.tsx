'use client';

import { PairUpIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { getGoogleAuthUrlAction } from "@/lib/actions";

export function Header() {

  const handleSignIn = async () => {
    const result = await getGoogleAuthUrlAction();
    if (result.url) {
      window.location.href = result.url;
    } else {
      console.error("Could not get Google Auth URL:", result.error);
      // Optionally show a toast to the user
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6 sm:pt-4">
      <div className="flex items-center gap-2">
        <PairUpIcon className="h-8 w-8 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          PairUp
        </h1>
      </div>
      <div className="ml-auto">
        <Button variant="outline" onClick={handleSignIn}>Sign in with Google</Button>
      </div>
    </header>
  );
}
