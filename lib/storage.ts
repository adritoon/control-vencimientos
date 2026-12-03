import fs from 'fs';
import path from 'path';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { StoreData } from './types';
import { INITIAL_SEED_DATA } from './seedData';

const COLLECTION_NAME = 'cv_store_state';
const DOC_ID = 'main';
const LOCAL_FILE = path.join(process.cwd(), 'data', 'store-data.json');

function getFirestoreDb(): FirebaseFirestore.Firestore | null {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  try {
    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, '\n'),
        }),
      });
    }
    return getFirestore();
  } catch (err) {
    console.error('Firebase init error:', err);
    return null;
  }
}

export async function readStoreData(): Promise<StoreData> {
  const db = getFirestoreDb();
  if (db) {
    const snap = await db.collection(COLLECTION_NAME).doc(DOC_ID).get();
    if (snap.exists) {
      return { ...(snap.data() as StoreData), storageMode: 'firebase' };
    }
    const seeded = structuredClone(INITIAL_SEED_DATA);
    await db.collection(COLLECTION_NAME).doc(DOC_ID).set(seeded);
    return { ...seeded, storageMode: 'firebase' };
  }

  // Fallback local JSON (para uso local inmediato sin configurar Firebase)
  try {
    const dir = path.dirname(LOCAL_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(LOCAL_FILE)) {
      const raw = fs.readFileSync(LOCAL_FILE, 'utf8');
      return { ...(JSON.parse(raw) as StoreData), storageMode: 'local' };
    }
    const seeded = structuredClone(INITIAL_SEED_DATA);
    fs.writeFileSync(LOCAL_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return { ...seeded, storageMode: 'local' };
  } catch (err) {
    console.error('Local storage read error:', err);
    return { ...structuredClone(INITIAL_SEED_DATA), storageMode: 'local' };
  }
}

export async function writeStoreData(data: StoreData): Promise<void> {
  const cleanData: StoreData = {
    zones: data.zones || [],
    levels: data.levels || [],
    items: data.items || [],
    batches: data.batches || [],
    logs: (data.logs || []).slice(0, 150),
    settings: data.settings,
  };

  const db = getFirestoreDb();
  if (db) {
    await db.collection(COLLECTION_NAME).doc(DOC_ID).set(cleanData);
    return;
  }

  const dir = path.dirname(LOCAL_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(LOCAL_FILE, JSON.stringify(cleanData, null, 2), 'utf8');
}
