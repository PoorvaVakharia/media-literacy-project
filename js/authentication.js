import "./require-account.js";
import { auth } from "./firebase-config.js";
import { loadAcademicLevel, saveAcademicLevel } from "./user-settings.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

const form = document.getElementById("settingsForm");
const status = document.getElementById("status");
const logout = document.getElementById("logoutBtn");
const academicLevel = form.elements.academicLevel;

onAuthStateChanged(auth, user => {
    if (!user?.emailVerified) return;

    logout.hidden = false;
    document.getElementById("userGreeting").textContent = user.displayName || user.email;

    try {
        academicLevel.value = loadAcademicLevel(user.uid);
        form.hidden = false;
        status.textContent = "";
    } catch {
        status.textContent = "Unable to load your settings. Refresh to try again.";
    }
});

form.addEventListener("submit", event => {
    event.preventDefault();
    const user = auth.currentUser;
    if (!user?.emailVerified) return;
    try {
        saveAcademicLevel(user.uid, academicLevel.value);
        status.textContent = "Settings saved.";
    } catch {
        status.textContent = "Unable to save your settings. Please try again.";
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
