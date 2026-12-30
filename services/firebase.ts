
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  UserCredential 
} from "firebase/auth";

// Leading1 Firebase Configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

const app = isFirebaseConfigured
  ? (!getApps().length ? initializeApp(firebaseConfig) : getApp())
  : null;
const auth = app ? getAuth(app) : null;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function requireAuth() {
  if (!auth) {
    throw new Error('Firebase is not configured. Set VITE_FIREBASE_* environment variables.');
  }
  return auth;
}

/**
 * Initiates Google OAuth Popup via Firebase Authentication
 */
export async function signInWithGoogle(): Promise<UserCredential> {
  return await signInWithPopup(requireAuth(), googleProvider);
}

/**
 * Fallback: Initiates Google OAuth Redirect via Firebase Authentication
 */
export async function signInWithGoogleRedirect(): Promise<void> {
  return await signInWithRedirect(requireAuth(), googleProvider);
}

/**
 * Checks and retrieves Google OAuth Redirect result if user was redirected
 */
export async function getGoogleRedirectResult(): Promise<UserCredential | null> {
  return await getRedirectResult(requireAuth());
}

/**
 * Creates user with Email & Password via Firebase Authentication
 */
export async function signUpWithEmail(email: string, password: string, displayName?: string): Promise<UserCredential> {
  const userCredential = await createUserWithEmailAndPassword(requireAuth(), email, password);
  if (displayName && userCredential.user) {
    try {
      await updateProfile(userCredential.user, { displayName });
    } catch (e) {
      console.warn('[Firebase] Failed to update displayName:', e);
    }
  }
  return userCredential;
}

/**
 * Signs in user with Email & Password via Firebase Authentication
 */
export async function signInWithEmail(email: string, password: string): Promise<UserCredential> {
  return await signInWithEmailAndPassword(requireAuth(), email, password);
}

/**
 * Sends a password reset email via Firebase
 */
export async function resetPassword(email: string): Promise<void> {
  return await sendPasswordResetEmail(requireAuth(), email);
}

/**
 * Signs out from Firebase
 */
export async function signOutUser(): Promise<void> {
  return await signOut(requireAuth());
}

export { auth, googleProvider };
