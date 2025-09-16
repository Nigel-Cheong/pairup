'use client';

import { useState, useMemo, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  seedDatabase,
  matchTraineesAction,
  generateInviteAction,
  clearData,
  getTrainees
} from '@/lib/actions';
import type { Trainee, Pair } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowUpDown,
  Users,
  GitCommitHorizontal,
  Mail,
  Search,
  Loader2,
  Send,
  PlusCircle,
  Wand2,
  Trash2,
  CalendarPlus,
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DashboardProps {
  initialTrainees: Trainee[];
  initialPairs: Pair[];
}

export function Dashboard({ initialTrainees, initialPairs }: DashboardProps) {
  const [trainees, setTrainees] = useState<Trainee[]>(initialTrainees);
  const [pairs, setPairs] = useState<Pair[]>(initialPairs);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Trainee;
    direction: 'ascending' | 'descending';
  } | null>(null);
  const [isSeeding, startSeedingTransition] = useTransition();
  const [isMatching, startMatchingTransition] = useTransition();
  const [isGenerating, startGeneratingTransition] = useTransition();
  const [isClearing, startClearingTransition] = useTransition();
  const [selectedPair, setSelectedPair] = useState<Pair | null>(null);
  const [generatedEmail, setGeneratedEmail] = useState<string>('');
  const [authCode, setAuthCode] = useState<string | null>(null);

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isInitialMount = useRef(true);

  useEffect(() => {
    setTrainees(initialTrainees);
    setPairs(initialPairs);
  }, [initialTrainees, initialPairs]);

  useEffect(() => {
    // Only run this on initial mount or when searchParams change.
    // This prevents the authCode from being cleared on router.refresh()
    const code = searchParams.get('code');
    if (code) {
      setAuthCode(code);
    } else if (isInitialMount.current) {
        // If there's no code in the URL on the first load, ensure authCode is null.
        setAuthCode(null);
    }
    isInitialMount.current = false;
  }, [searchParams]);

  const handleRefresh = () => {
    router.refresh();
  };

  const handleSeed = () => {
    startSeedingTransition(async () => {
      const result = await seedDatabase();
      toast({
        title: result.success ? 'Success' : 'Error',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
      });
      if (result.success) {
        handleRefresh();
      }
    });
  };
  
  const handleClear = () => {
    startClearingTransition(async () => {
      const result = await clearData();
      toast({
        title: result.success ? 'Success' : 'Error',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
      });
      if (result.success) {
        handleRefresh();
      }
    });
  };

  const handleMatch = () => {
    startMatchingTransition(async () => {
      const result = await matchTraineesAction();
      toast({
        title: result.success ? 'Success' : 'Error',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
      });
      if (result.success) {
        handleRefresh();
      }
    });
  };

  const handleGenerateInvite = (pair: Pair) => {
    if (!authCode) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in with Google to generate invites and create calendar events.',
        variant: 'destructive',
      });
      return;
    }
    setSelectedPair(pair);
    startGeneratingTransition(async () => {
      const result = await generateInviteAction(pair, authCode);
      if (result.emailContent) {
        setGeneratedEmail(result.emailContent);
        toast({
          title: 'Calendar Event Created!',
          description: 'A "Coffee Chat" event has been added to your Google Calendar.',
          action: (
             <a href={result.calendarEventUrl} target="_blank" rel="noopener noreferrer">
               <Button variant="outline">View Event</Button>
            </a>
          ),
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to generate email or create calendar event.',
          variant: 'destructive',
        });
      }
      // Re-enable button by clearing selected pair
      setSelectedPair(null);
    });
  };

  const handleSendEmail = () => {
    // This is a simulation of sending an email.
    toast({
      title: 'Email Sent!',
      description: `Invitation sent to ${selectedPair?.traineeA.name} and ${selectedPair?.traineeB.name}.`,
    });
    setGeneratedEmail('');
    setSelectedPair(null);
  };

  const filteredTrainees = useMemo(() => {
    let searchableTrainees = [...trainees];
    if (searchTerm) {
      searchableTrainees = searchableTrainees.filter(
        (trainee) =>
          trainee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          trainee.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return searchableTrainees;
  }, [trainees, searchTerm]);

  const sortedTrainees = useMemo(() => {
    let sortableTrainees = [...filteredTrainees];
    if (sortConfig !== null) {
      sortableTrainees.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableTrainees;
  }, [filteredTrainees, sortConfig]);

  const requestSort = (key: keyof Trainee) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === 'ascending'
    ) {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };
  
  const unpairedTraineesCount = trainees.filter(t => !t.isPaired).length;
  const hasData = trainees.length > 0 || pairs.length > 0;

  return (
    <>
      <div className="flex items-center gap-4">
        {initialTrainees.length === 0 && (
            <Button onClick={handleSeed} disabled={isSeeding}>
              {isSeeding ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle />
              )}
              Seed Database
            </Button>
        )}
        <Button onClick={handleMatch} disabled={isMatching || unpairedTraineesCount < 2}>
          {isMatching ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Wand2 />
          )}
          Match Trainees
        </Button>
         {hasData && (
          <Button onClick={handleClear} disabled={isClearing} variant="destructive">
            {isClearing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 />
            )}
            Clear Data
          </Button>
        )}
      </div>
      <Tabs defaultValue="trainees" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
          <TabsTrigger value="trainees">
            <Users className="mr-2" /> Trainees ({trainees.length})
          </TabsTrigger>
          <TabsTrigger value="pairs">
            <GitCommitHorizontal className="mr-2" /> Pairs ({pairs.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="trainees">
          <Card>
            <CardHeader>
              <CardTitle>Trainee Roster</CardTitle>
               <div className="relative ml-auto flex-1 md:grow-0">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by name or email..."
                    className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <Button
                          variant="ghost"
                          onClick={() => requestSort('name')}
                        >
                          Name
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button
                          variant="ghost"
                          onClick={() => requestSort('email')}
                        >
                          Email
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button
                          variant="ghost"
                          onClick={() => requestSort('group')}
                        >
                          Group
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                      </TableHead>
                      <TableHead>
                        <Button
                          variant="ghost"
                          onClick={() => requestSort('isPaired')}
                        >
                          Status
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        </Button>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedTrainees.length > 0 ? (
                      sortedTrainees.map((trainee) => (
                        <TableRow key={trainee.id}>
                          <TableCell className="font-medium">
                            {trainee.name}
                          </TableCell>
                          <TableCell>{trainee.email}</TableCell>
                          <TableCell>{trainee.group}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                trainee.isPaired ? 'secondary' : 'outline'
                              }
                              className={trainee.isPaired ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'border-amber-500/50 text-amber-600 dark:text-amber-400'}
                            >
                              {trainee.isPaired ? 'Paired' : 'Available'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-24 text-center"
                        >
                          No trainees found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="pairs">
            {pairs.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {pairs.map((pair) => (
                    <Card key={pair.id} className="flex flex-col">
                        <CardHeader className="items-center pb-2">
                        <div className="flex items-center justify-center gap-4">
                            <div className="flex flex-col items-center gap-1 text-center">
                            <Avatar className="h-16 w-16">
                                <AvatarImage src={`https://i.pravatar.cc/150?u=${pair.traineeA.email}`} />
                                <AvatarFallback>{pair.traineeA.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <p className="font-semibold">{pair.traineeA.name}</p>
                            </div>
                            <GitCommitHorizontal className="text-muted-foreground" />
                            <div className="flex flex-col items-center gap-1 text-center">
                            <Avatar className="h-16 w-16">
                                <AvatarImage src={`https://i.pravatar.cc/150?u=${pair.traineeB.email}`} />
                                <AvatarFallback>{pair.traineeB.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <p className="font-semibold">{pair.traineeB.name}</p>
                            </div>
                        </div>
                        </CardHeader>
                        <CardContent className="flex-grow"></CardContent>
                        <CardFooter>
                        <Button
                            className="w-full"
                            onClick={() => handleGenerateInvite(pair)}
                            disabled={(isGenerating && selectedPair?.id === pair.id) || !authCode}
                        >
                            {isGenerating && selectedPair?.id === pair.id ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                            <CalendarPlus />
                            )}
                            Generate Invite & Event
                        </Button>
                        </CardFooter>
                    </Card>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/20 p-12 text-center">
                    <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-semibold text-foreground">No Pairs Yet</h3>
                    <p className="mb-4 mt-2 text-sm text-muted-foreground">
                        Click "Match Trainees" to create new pairs.
                    </p>
                </div>
            )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={!!selectedPair && !!generatedEmail}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setGeneratedEmail('');
            setSelectedPair(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[625px]">
          <DialogHeader>
            <DialogTitle>Generated Email Invitation</DialogTitle>
            <DialogDescription>
              Review the generated email below. An event has been added to your calendar.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[50vh] rounded-md border p-4">
             <pre className="whitespace-pre-wrap text-sm font-sans">{generatedEmail}</pre>
          </ScrollArea>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setGeneratedEmail('');
                setSelectedPair(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSendEmail}>
              <Send className="mr-2 h-4 w-4" /> Send Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
