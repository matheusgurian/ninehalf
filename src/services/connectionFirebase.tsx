// services/connectionFirebase.tsx
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Configuração do Firebase para o projeto Nine Half
const firebaseConfig = {
  apiKey: "AIzaSyBq4irKttBfZTh0QL6FkHAyT1wVBohKTMc",
  authDomain: "ninehalf-febea.firebaseapp.com",
  databaseURL: "https://ninehalf-febea-default-rtdb.firebaseio.com",
  projectId: "ninehalf-febea",
  storageBucket: "ninehalf-febea.firebasestorage.app",
  messagingSenderId: "209021234569",
  appId: "1:209021234569:web:33f69ae2441bb9ea82c558"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Exporta os serviços de Autenticação e Banco de Dados para uso no app
export const auth = getAuth(app);
export const database = getDatabase(app);

export default app;