import { Skeleton } from "@/components/ui/skeleton";
import { Header } from "@/components/header";

export default function Loading() {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="w-full">
          <Skeleton className="h-10 w-48 mb-4" />
          <div className="rounded-lg border">
            <div className="p-4">
              <Skeleton className="h-10 w-64" />
            </div>
            <div className="border-t">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border-b">
                  <Skeleton className="h-8 w-1/4" />
                  <Skeleton className="h-8 w-1/3" />
                  <Skeleton className="h-8 w-1/6" />
                  <Skeleton className="h-8 w-1/6" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
