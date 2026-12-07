import { initializeApp } from "firebase/app";
import { getStorage, type FirebaseStorage } from "firebase/storage";

// Firebase is used only for image storage. Set these in .env.local
// (see .env.example). When they are missing, image uploads fall back to
// saving an optimized copy of the image directly in the database.
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;

export const storage: FirebaseStorage | null =
  projectId && storageBucket
    ? getStorage(initializeApp({ projectId, storageBucket, ...(apiKey ? { apiKey } : {}) }))
    : null;
