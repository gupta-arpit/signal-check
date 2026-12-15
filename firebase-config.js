// Firebase web config for the live presence tracker (used by presence.js and admin/).
// These values are public identifiers, not secrets — access is governed by database.rules.json.
// Set firebaseConfig to null to disable live tracking (the puzzle still works normally).
export const firebaseConfig = {
  apiKey: "AIzaSyADbtEMp2nLL9EvRmhs-OtsxSkrP1LtrnY",
  authDomain: "signal-check-live.firebaseapp.com",
  databaseURL: "https://signal-check-live-default-rtdb.firebaseio.com",
  projectId: "signal-check-live",
  storageBucket: "signal-check-live.firebasestorage.app",
  messagingSenderId: "843698852222",
  appId: "1:843698852222:web:c1c09137fffc5a9494a32f"
};

export const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/13.5.1";
