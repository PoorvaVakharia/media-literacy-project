import "./require-account.js";
import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";

const form = document.getElementById("settingsForm");
const status = document.getElementById("status");
const logout = document.getElementById("logoutBtn");
const academicLevel = form.elements.academicLevel;
const save = form.querySelector("button");

onAuthStateChanged(auth, async user => {
    if (!user?.emailVerified) return;

    logout.hidden = false;
    document.getElementById("userGreeting").textContent = user.displayName || user.email;
    status.textContent = "Loading settings…";

    try {
        const snapshot = await getDoc(doc(db, "userSettings", user.uid));
        academicLevel.value = snapshot.data()?.academicLevel ?? "";
        form.hidden = false;
        status.textContent = "";
    } catch {
        status.textContent = "Unable to load your settings. Refresh to try again.";
    }
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    const user = auth.currentUser;
    if (!user?.emailVerified || save.disabled) return;

    save.disabled = true;
    academicLevel.disabled = true;
    try {
        await setDoc(doc(db, "userSettings", user.uid), { academicLevel: academicLevel.value });
        status.textContent = "Settings saved.";
    } catch {
        status.textContent = "Unable to save your settings. Please try again.";
    } finally {
        save.disabled = false;
        academicLevel.disabled = false;
    }
});

logout.addEventListener("click", async () => {
    logout.disabled = true;
    try {
        await signOut(auth);
    } catch {
        status.textContent = "Unable to sign out. Please try again.";
        logout.disabled = false;
    }
});
