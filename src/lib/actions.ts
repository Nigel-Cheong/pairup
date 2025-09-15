'use server';

import { db } from '@/lib/firebase';
import { generateCustomizedEmailInvitations } from '@/ai/flows/generate-customized-email-invitations';
import type { Trainee, TraineeData, Pair, PairData } from '@/types';
import {
  collection,
  getDocs,
  query,
  where,
  writeBatch,
  doc,
  limit,
} from 'firebase/firestore';

const TRAINEES_COLLECTION = 'trainees';
const PAIRS_COLLECTION = 'pairs';

// --- Data Seeding ---

// Simple list of names for seeding purposes to avoid extra dependencies.
const firstNames = ['Amelia', 'Benjamin', 'Chloe', 'Daniel', 'Emily', 'Finn', 'Grace', 'Henry', 'Isabella', 'Jack', 'Katherine', 'Liam', 'Mia', 'Noah', 'Olivia', 'Penelope', 'Quinn', 'Riley', 'Sophia', 'Thomas', 'Uma', 'Violet', 'William', 'Xavier', 'Yara', 'Zoe'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez'];

function getRandomName() {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${firstName} ${lastName}`;
}

export async function seedDatabase(): Promise<{ success: boolean; message: string }> {
  try {
    const traineesRef = collection(db, TRAINEES_COLLECTION);
    const q = query(traineesRef, limit(1));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return { success: false, message: 'Database already contains data. Seeding aborted.' };
    }

    const batch = writeBatch(db);
    const traineesToCreate: TraineeData[] = [];
    const usedNames = new Set<string>();

    while(traineesToCreate.length < 50) {
      const name = getRandomName();
      if (!usedNames.has(name)) {
        usedNames.add(name);
        const group = traineesToCreate.length < 25 ? 'Group A' : 'Group B';
        const email = `${name.toLowerCase().replace(' ', '.')}@example.com`;
        traineesToCreate.push({ name, email, group, isPaired: false });
      }
    }

    traineesToCreate.forEach((trainee) => {
      const newDocRef = doc(traineesRef);
      batch.set(newDocRef, trainee);
    });

    await batch.commit();
    return { success: true, message: 'Database seeded with 50 trainees.' };
  } catch (error) {
    console.error('Error seeding database:', error);
    return { success: false, message: `Failed to seed database: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

// --- Data Clearing ---
export async function clearData(): Promise<{ success: boolean; message: string }> {
  try {
    const batch = writeBatch(db);
    const traineesRef = collection(db, TRAINEES_COLLECTION);
    const traineesSnapshot = await getDocs(traineesRef);
    traineesSnapshot.docs.forEach((doc) => batch.delete(doc.ref));

    const pairsRef = collection(db, PAIRS_COLLECTION);
    const pairsSnapshot = await getDocs(pairsRef);
    pairsSnapshot.docs.forEach((doc) => batch.delete(doc.ref));

    await batch.commit();
    return { success: true, message: 'All trainees and pairs have been cleared.' };
  } catch (error) {
    console.error('Error clearing data:', error);
    return { success: false, message: `Failed to clear data: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}


// --- Data Fetching ---

export async function getTrainees(): Promise<{ trainees: Trainee[] | null; error: string | null; }> {
  try {
    const traineesCollection = collection(db, TRAINEES_COLLECTION);
    const traineeSnapshot = await getDocs(traineesCollection);
    const trainees = traineeSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Trainee));
    return { trainees, error: null };
  } catch (error) {
    console.error('Error fetching trainees:', error);
    return { trainees: null, error: 'Failed to fetch trainees.' };
  }
}

export async function getPairs(): Promise<{ pairs: Pair[] | null; error: string | null; }> {
  try {
    const pairsCollection = collection(db, PAIRS_COLLECTION);
    const pairSnapshot = await getDocs(pairsCollection);
    const pairs = pairSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Pair));
    return { pairs, error: null };
  } catch (error) {
    console.error('Error fetching pairs:', error);
    return { pairs: null, error: 'Failed to fetch pairs.' };
  }
}

// --- Core Logic ---

export async function matchTraineesAction(): Promise<{ success: boolean; message: string; }> {
  try {
    const traineesRef = collection(db, TRAINEES_COLLECTION);
    
    const groupAQuery = query(traineesRef, where('group', '==', 'Group A'), where('isPaired', '==', false));
    const groupBQuery = query(traineesRef, where('group', '==', 'Group B'), where('isPaired', '==', false));

    const [groupASnapshot, groupBSnapshot] = await Promise.all([
      getDocs(groupAQuery),
      getDocs(groupBQuery),
    ]);
    
    let groupA = groupASnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trainee));
    let groupB = groupBSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trainee));

    if (groupA.length === 0 || groupB.length === 0) {
      return { success: false, message: 'Not enough unpaired trainees to form new pairs.' };
    }

    // Shuffle arrays to ensure random pairing
    groupA.sort(() => 0.5 - Math.random());
    groupB.sort(() => 0.5 - Math.random());

    const batch = writeBatch(db);
    const pairsRef = collection(db, PAIRS_COLLECTION);
    const pairingCount = Math.min(groupA.length, groupB.length);

    for (let i = 0; i < pairingCount; i++) {
      const traineeA = groupA[i];
      const traineeB = groupB[i];

      const newPair: PairData = {
        traineeA: { id: traineeA.id, name: traineeA.name, email: traineeA.email },
        traineeB: { id: traineeB.id, name: traineeB.name, email: traineeB.email },
      };
      
      const newPairRef = doc(pairsRef);
      batch.set(newPairRef, newPair);

      const traineeADocRef = doc(db, TRAINEES_COLLECTION, traineeA.id);
      batch.update(traineeADocRef, { isPaired: true });
      
      const traineeBDocRef = doc(db, TRAINEES_COLLECTION, traineeB.id);
      batch.update(traineeBDocRef, { isPaired: true });
    }

    await batch.commit();

    return { success: true, message: `Successfully created ${pairingCount} new pairs.` };
  } catch (error) {
    console.error('Error matching trainees:', error);
    return { success: false, message: `Failed to match trainees: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

export async function generateInviteAction(pair: Pair): Promise<{ emailContent: string | null; error: string | null; }> {
  try {
    const result = await generateCustomizedEmailInvitations({
      traineeAName: pair.traineeA.name,
      traineeAEmail: pair.traineeA.email,
      traineeBName: pair.traineeB.name,
      traineeBEmail: pair.traineeB.email,
    });
    return { emailContent: result.emailContent, error: null };
  } catch (error) {
    console.error('Error generating invite:', error);
    return { emailContent: null, error: `Failed to generate invite: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}
