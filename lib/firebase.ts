import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type QueryConstraint,
  type UpdateData,
  type SetOptions,
  type WithFieldValue,
} from "firebase/firestore";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
}

const app = getFirebaseApp();

export const db: Firestore = getFirestore(app);

export const auth: Auth = getAuth(app);

export const storage: FirebaseStorage = getStorage(app);

export type DocumentWithId<T extends DocumentData> = T & { id: string };

/** Create a document with an auto-generated ID. Returns the new document ID. */
export async function createDocument<T extends DocumentData>(
  collectionPath: string,
  data: WithFieldValue<T>
): Promise<string> {
  const colRef = collection(db, collectionPath);
  const ref = await addDoc(colRef, data);
  return ref.id;
}

/** Create or overwrite a document with a specific ID. */
export async function setDocument<T extends DocumentData>(
  collectionPath: string,
  documentId: string,
  data: WithFieldValue<T>,
  options?: SetOptions
): Promise<void> {
  const ref = doc(db, collectionPath, documentId) as DocumentReference<T>;
  if (options !== undefined) {
    await setDoc(ref, data, options);
  } else {
    await setDoc(ref, data);
  }
}

/** Read a single document by ID. */
export async function getDocument<T extends DocumentData>(
  collectionPath: string,
  documentId: string
): Promise<DocumentWithId<T> | null> {
  const ref = doc(db, collectionPath, documentId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as T) };
}

/** Read all documents in a collection, optionally filtered/sorted with query constraints. */
export async function getDocuments<T extends DocumentData>(
  collectionPath: string,
  ...constraints: QueryConstraint[]
): Promise<DocumentWithId<T>[]> {
  const colRef = collection(db, collectionPath);
  const q =
    constraints.length > 0 ? query(colRef, ...constraints) : colRef;
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as T),
  }));
}

/** Update fields on an existing document. */
export async function updateDocument(
  collectionPath: string,
  documentId: string,
  data: UpdateData<DocumentData>
): Promise<void> {
  const ref = doc(db, collectionPath, documentId);
  await updateDoc(ref, data);
}

/** Delete a document by ID. */
export async function deleteDocument(
  collectionPath: string,
  documentId: string
): Promise<void> {
  const ref = doc(db, collectionPath, documentId);
  await deleteDoc(ref);
}
