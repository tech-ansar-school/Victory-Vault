import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";

// We are using a minimal config based on your bucket and project ID.
// Note: If you ever enable Firebase Auth or strict Storage Rules, 
// you will need the full config including 'apiKey'.
const firebaseConfig = {
  projectId: "cda-scholarship",
  storageBucket: "cda-scholarship.firebasestorage.app",
};

export const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);
