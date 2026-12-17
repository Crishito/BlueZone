// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import { getFirestore } from "firebase/firestore";
import { getAuth, initializeAuth, getReactNativePersistence } from "firebase/auth";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD1BP5ZwnVlPka1npIaDk9frumUoUc3nt8",
  authDomain: "bluezone-d291e.firebaseapp.com",
  projectId: "bluezone-d291e",
  storageBucket: "bluezone-d291e.firebasestorage.app",
  messagingSenderId: "650571575758",
  appId: "1:650571575758:web:8f8bd20c49082fb446bb9f"
};

// Evitar inicializar Firebase más de una vez
const app = getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApp();

// Inicializar la base de datos
const db = getFirestore(app);

let auth;

// Configurar la autenticación según la plataforma
if (Platform.OS === "web") {

    auth = getAuth(app);

} else {

    try {

        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(AsyncStorage)
        });

    } catch (error) {

        if (error.code === "auth/already-initialized") {

            auth = getAuth(app);

        } else {

            throw error;
        }
    }
}

console.log("Firebase inicializado:", app.options.projectId);
console.log("Plataforma:", Platform.OS);
// Exportar los servicios de Firebase
export { db, auth };

export default app;