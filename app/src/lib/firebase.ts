import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseRuntime { app: FirebaseApp; auth: Auth; db: Firestore }
export interface FirebasePublicConfig {
  apiKey: string; authDomain: string; projectId: string; storageBucket: string;
  messagingSenderId: string; appId: string;
}

const workerUrl = ((import.meta.env.VITE_BANDIDO_WORKER_URL as string | undefined)
  || 'https://bandido-firebase-config.bandido-cfaea.workers.dev').replace(/\/$/, '');
let pending: Promise<FirebaseRuntime> | undefined;

export function getFirebaseRuntime(): Promise<FirebaseRuntime> {
  if (!workerUrl) return Promise.reject(new Error('Cloudflare Worker URL is not configured.'));
  if (!pending) pending = fetch(`${workerUrl}/firebase-config`, { cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) throw new Error(`Firebase configuration unavailable (${response.status}).`);
      return response.json() as Promise<FirebasePublicConfig>;
    })
    .then((config) => {
      const app = getApps()[0] ?? initializeApp(config);
      // الصور تُرفع وتُقرأ عبر Worker/KV؛ لا تجعل Firebase Storage الاختياري
      // شرطاً لتسجيل دخول EZRA أو قراءة Firestore.
      return { app, auth: getAuth(app), db: getFirestore(app) };
    })
    .catch((error) => { pending = undefined; throw error; });
  return pending;
}

export const getWorkerUrl = () => workerUrl;
