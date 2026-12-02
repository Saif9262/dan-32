import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCTIWWHROmxKq-GCsUO0kouZNvbg3yJ7EE",
  authDomain: "dan32-94a14.firebaseapp.com",
  projectId: "dan32-94a14",
  storageBucket: "dan32-94a14.firebasestorage.app",
  messagingSenderId: "251334616496",
  appId: "1:251334616496:web:79d89d1ea2e5751d686275",
  measurementId: "G-519Q2Z0E5P"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;

export { app, analytics };