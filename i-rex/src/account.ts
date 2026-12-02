import { isIrexAdmin } from './roles';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { initializeApp } from 'firebase/app';
import {
  getAuth, getIdTokenResult, GoogleAuthProvider, onIdTokenChanged, signInWithCredential,
  signInWithPopup, signOut as signOutFirebase,
} from 'firebase/auth';
import { addDoc, collection, getFirestore, onSnapshot, serverTimestamp } from 'firebase/firestore';

export interface Infrastructure {
  id: string;
  name: string;
  category: string;
  location: string;
  summary: string;
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const googleConfigured = Object.values(config).every(value => typeof value === 'string' && value.length);
const app = googleConfigured ? initializeApp(config) : undefined;
export { app as firebaseApp };
const auth = app ? getAuth(app) : undefined;
const assets = app ? collection(getFirestore(app), 'irexInfrastructure') : undefined;

export interface Account {
  uid: string;
  name: string;
  email: string;
  admin: boolean;
}

export function watchAccount(update: (account: Account | null) => void) {
  if (!auth) return () => {};
  let revision = 0;
  return onIdTokenChanged(auth, async user => {
    const current = ++revision;
    if (!user) { update(null); return; }
    try {
      const result = await getIdTokenResult(user);
      if (current !== revision) return;
      update({
        uid: user.uid, name: user.displayName ?? 'Google account',
        email: user.email ?? '',
        admin: isIrexAdmin(result.signInProvider, result.claims.email_verified, result.claims.email),
      });
    } catch {
      if (current === revision) update(null);
    }
  });
}

export function watchInfrastructure(update: (items: Infrastructure[]) => void, failed: () => void) {
  if (!assets) return () => {};
  return onSnapshot(assets, snapshot => {
    const items = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Infrastructure));
    update(items.sort((a, b) => a.name.localeCompare(b.name)));
  }, failed);
}

export async function signIn() {
  if (!auth) throw new Error('Google sign-in is awaiting configuration.');
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
    const idToken = result.credential?.idToken;
    if (!idToken) throw new Error('Google did not return a sign-in credential.');
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    return;
  }
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOut() {
  if (Capacitor.isNativePlatform()) await FirebaseAuthentication.signOut();
  if (auth) await signOutFirebase(auth);
}

export async function addInfrastructure(input: Omit<Infrastructure, 'id'>) {
  const actor = auth?.currentUser;
  if (!assets || !actor) throw new Error('An authorised admin account is required.');
  const token = await getIdTokenResult(actor);
  if (!isIrexAdmin(token.signInProvider, token.claims.email_verified, token.claims.email)) {
    throw new Error('An authorised admin account is required.');
  }
  const record = {
    name: input.name.trim(), category: input.category.trim(),
    location: input.location.trim(), summary: input.summary.trim(),
  };
  if ([record.name, record.category, record.location, record.summary].some(value => !value)) {
    throw new Error('Complete every infrastructure field.');
  }
  await addDoc(assets, { ...record, createdAt: serverTimestamp(), createdBy: actor.uid });
}
