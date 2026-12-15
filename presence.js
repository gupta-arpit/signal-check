// Live presence: reports this visitor's puzzle step to Firebase Realtime Database
// so /admin can watch everyone in real time. Removed automatically on disconnect.
import { firebaseConfig, FIREBASE_SDK } from "./firebase-config.js";

const TOTAL = 9;

// Buffer steps that happen before Firebase finishes loading
const local = {
  step: 0,
  total: TOTAL,
  complete: false,
  lastInput: "none",
  device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop",
  browser: detectBrowser()
};
let pushUpdate = null;

window.addEventListener("signal:step", (e) => {
  const { step, source } = e.detail;
  local.step = step;
  local.complete = step >= TOTAL;
  local.lastInput = String(source || "unknown").slice(0, 16);
  if (pushUpdate) pushUpdate();
});

function detectBrowser() {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/CriOS|Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Other";
}

async function init() {
  if (!firebaseConfig || !firebaseConfig.databaseURL) return; // tracking disabled
  const [{ initializeApp }, db] = await Promise.all([
    import(`${FIREBASE_SDK}/firebase-app.js`),
    import(`${FIREBASE_SDK}/firebase-database.js`)
  ]);
  const { getDatabase, ref, set, update, onValue, onDisconnect, serverTimestamp } = db;

  const app = initializeApp(firebaseConfig);
  const database = getDatabase(app);
  const sid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "").slice(0, 20);
  const myRef = ref(database, `sessions/${sid}`);
  const startedAt = Date.now();

  const fullState = () => ({ ...local, startedAt, updatedAt: serverTimestamp() });

  pushUpdate = () => {
    update(myRef, {
      step: local.step,
      complete: local.complete,
      lastInput: local.lastInput,
      updatedAt: serverTimestamp()
    }).catch(() => {});
  };

  // (Re)register on every (re)connect so the admin view stays accurate
  onValue(ref(database, ".info/connected"), (snap) => {
    if (snap.val() !== true) return;
    onDisconnect(myRef).remove()
      .then(() => set(myRef, fullState()))
      .catch(() => {});
  });
}

init().catch((err) => console.warn("[presence] disabled:", err));
