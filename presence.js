// Live presence: reports this visitor's puzzle step to Firebase Realtime Database
// so /admin can watch everyone in real time. Removed automatically on disconnect.
import { firebaseConfig, FIREBASE_SDK } from "./firebase-config.js";

const TOTAL = 9;

// Buffer steps that happen before Firebase finishes loading
const local = {
  step: 0,
  total: TOTAL,
  complete: false,
  finale: false,
  lastInput: "none",
  device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop",
  browser: detectBrowser()
};
let pushUpdate = null;
let pushThumb = null;
let thumbTimer = null;

// Small JPEG snapshot of the puzzle canvas so /admin can see exactly what this visitor sees
function captureThumb() {
  const src = document.getElementById("puzzle-canvas");
  if (!src || !src.width) return null;
  const w = 240;
  const h = Math.round((src.height / src.width) * w);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const cx = c.getContext("2d");
  cx.fillStyle = "#05070c";
  cx.fillRect(0, 0, w, h);
  cx.drawImage(src, 0, 0, w, h);
  // Include the final baby clip if it's showing
  const fv = document.getElementById("final-video");
  if (fv && fv.readyState >= 2 && !fv.classList.contains("opacity-0")) {
    const cr = src.getBoundingClientRect(), vr = fv.getBoundingClientRect();
    const k = w / cr.width;
    try { cx.drawImage(fv, (vr.left - cr.left) * k, (vr.top - cr.top) * k, vr.width * k, vr.height * k); } catch (e) {}
  }
  return c.toDataURL("image/jpeg", 0.6);
}

function scheduleThumb(delayMs) {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => { if (pushThumb) pushThumb(); }, delayMs);
}

window.addEventListener("signal:step", (e) => {
  const { step, source } = e.detail;
  local.step = step;
  local.complete = step >= TOTAL;
  local.lastInput = String(source || "unknown").slice(0, 16);
  if (pushUpdate) pushUpdate();
  // Wait for the flying pieces to land (and, on the last step, for the baby clip to fade in)
  scheduleThumb(local.complete ? 3800 : 1000);
});

window.addEventListener("signal:finale", (e) => {
  local.finale = true;
  local.lastInput = String(e.detail?.source || "unknown").slice(0, 16);
  if (pushUpdate) pushUpdate();
  scheduleThumb(2500); // after the clip has faded in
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
  const { getDatabase, ref, set, onValue, onDisconnect, serverTimestamp } = db;

  const app = initializeApp(firebaseConfig);
  const database = getDatabase(app);
  const sid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "").slice(0, 20);
  const myRef = ref(database, `sessions/${sid}`);
  const thumbRef = ref(database, `thumbs/${sid}`);
  const startedAt = Date.now();

  const fullState = () => ({ ...local, startedAt, updatedAt: serverTimestamp() });

  pushThumb = () => {
    const data = captureThumb();
    if (data) set(thumbRef, data).catch(() => {});
  };

  // Write the full record each step so a visitor reappears even if the admin cleared the database
  pushUpdate = () => {
    set(myRef, fullState()).catch(() => {});
  };

  // (Re)register on every (re)connect so the admin view stays accurate
  onValue(ref(database, ".info/connected"), (snap) => {
    if (snap.val() !== true) return;
    onDisconnect(myRef).remove()
      .then(() => onDisconnect(thumbRef).remove())
      .then(() => set(myRef, fullState()))
      .then(() => scheduleThumb(300))
      .catch(() => {});
  });
}

init().catch((err) => console.warn("[presence] disabled:", err));
