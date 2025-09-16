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
  addDoc,
} from 'firebase/firestore';
import { getOAuth2Client } from './google';
import { google } from 'googleapis';

const TRAINEES_COLLECTION = 'users';
const PAIRS_COLLECTION = 'pairs';

// --- Authentication ---

export async function getGoogleAuthUrlAction(): Promise<{ url?: string; error?: string; }> {
  try {
    const oAuth2Client = getOAuth2Client();
    const authUrl = oAuth2Client.generateAuthUrl({
      access_type: 'offline', // 'offline' gets you a refresh token
      prompt: 'consent', // Force consent screen to get refresh token every time.
      scope: [
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ],
    });
    return { url: authUrl };
  } catch (error) {
    console.error('Error generating Google Auth URL:', error);
    return { error: 'Failed to generate authentication URL.' };
  }
}

// --- Data Seeding ---

export async function seedDatabase(): Promise<{ success: boolean; message: string }> {
  try {
    const traineesRef = collection(db, TRAINEES_COLLECTION);
    const q = query(traineesRef, limit(1));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return { success: false, message: 'Database already contains data. Seeding aborted.' };
    }

    const traineesToCreate: TraineeData[] = [
      { name: 'Nigel', email: 'nigelcheong@google.com', group: 'PCA', isPaired: false },
      { name: 'Jaz', email: 'jzlyn@google.com', group: 'DM', isPaired: false },
    ];

    for (const trainee of traineesToCreate) {
      await addDoc(collection(db, TRAINEES_COLLECTION), trainee);
    }

    return { success: true, message: 'Database seeded with 2 specific trainees.' };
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
    
    // To match Nigel (PCA) and Jaz (DM)
    const groupAQuery = query(traineesRef, where('group', '==', 'PCA'), where('isPaired', '==', false));
    const groupBQuery = query(traineesRef, where('group', '==', 'DM'), where('isPaired', '==', false));

    const [groupASnapshot, groupBSnapshot] = await Promise.all([
      getDocs(groupAQuery),
      getDocs(groupBQuery),
    ]);
    
    let groupA = groupASnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trainee));
    let groupB = groupBSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trainee));

    if (groupA.length === 0 || groupB.length === 0) {
      return { success: false, message: 'Not enough unpaired trainees from PCA and DM to form new pairs.' };
    }

    // Shuffle arrays to ensure random pairing if there were more people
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

export async function generateInviteAction(pair: Pair, refreshToken: string): Promise<{ emailContent: string | null; error: string | null; calendarEventUrl?: string; }> {
  try {
    // 1. Get OAuth2 Client and set credentials from refresh token
    const oAuth2Client = getOAuth2Client();
    oAuth2Client.setCredentials({ refresh_token: refreshToken });
    
    // The access token will be automatically refreshed if it's expired.
    
    // 2. Create Calendar API client
    const calendar = google.calendar({ version: 'v3', auth: oAuth2Client });

    // 3. Calculate event time (next Wednesday 2pm)
    const now = new Date();
    const dayOfWeek = now.getDay(); // Sunday - 0, Wednesday - 3
    const daysUntilWednesday = (3 - dayOfWeek + 7) % 7;
    const nextWednesday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilWednesday);
    nextWednesday.setHours(14, 0, 0, 0); // 2:00 PM
    
    // If it's already past 2pm on Wednesday, schedule for next week's Wednesday
    if (daysUntilWednesday === 0 && now.getHours() >= 14) {
      nextWednesday.setDate(nextWednesday.getDate() + 7);
    }

    const eventStartTime = nextWednesday.toISOString();
    const eventEndTime = new Date(nextWednesday.getTime() + 60 * 60 * 1000).toISOString(); // 1 hour later

    // 4. Create the calendar event
    const event = {
      summary: 'Coffee Chat',
      description: `A friendly meet-up between ${pair.traineeA.name} and ${pair.traineeB.name}.`,
      start: {
        dateTime: eventStartTime,
        timeZone: 'America/Los_Angeles', // You might want to make this dynamic
      },
      end: {
        dateTime: eventEndTime,
        timeZone: 'America/Los_Angeles',
      },
      attendees: [
        { email: pair.traineeA.email },
        { email: pair.traineeB.email },
      ],
      reminders: {
        useDefault: true,
      },
    };

    const createdEvent = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    // 5. Generate email invite using Genkit
    const emailResult = await generateCustomizedEmailInvitations({
      traineeAName: pair.traineeA.name,
      traineeAEmail: pair.traineeA.email,
      traineeBName: pair.traineeB.name,
      traineeBEmail: pair.traineeB.email,
    });

    return {
      emailContent: emailResult.emailContent,
      error: null,
      calendarEventUrl: createdEvent.data.htmlLink || undefined,
    };
  } catch (error) {
    console.error('Error in generateInviteAction:', error);
    return { emailContent: null, error: `Failed to generate invite or create event: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}
