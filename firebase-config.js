// Firebase web config for the live presence tracker (used by presence.js and admin/).
// These values are public identifiers, not secrets — access is governed by database.rules.json.
// Fill in from: Firebase console → Project settings → Your apps → Web app → SDK setup and configuration.
// Leave as null to disable live tracking (the puzzle still works normally).
export const firebaseConfig = null;
/* Example:
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project",
  appId: "1:123:web:abc"
};
*/

export const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/13.5.1";
