
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  browserLocalPersistence
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC0NAGm4t_PRjj2z1vq6tQa4EaYuj5FWKI",
  authDomain: "campusguild-2027.firebaseapp.com",
  projectId: "campusguild-2027",
  storageBucket: "campusguild-2027.firebasestorage.app",
  messagingSenderId: "194963830085",
  appId: "1:194963830085:web:fa77ab43b242be322e3a2c"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: browserLocalPersistence
});

export const db = getFirestore(app);

export default app;
