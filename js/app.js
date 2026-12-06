import { auth } from "./firebase-config.js";
import {
    browserLocalPersistence,
    setPersistence,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

const form = document.getElementById("loginForm");
const status = document.getElementById("status");
const buttons = form.querySelectorAll("button");
const destination = "pages/chooseText.html";
let busy = false;

const signup = new URLSearchParams(location.search).get("signup");
if (signup === "incomplete-profile") {
    status.textContent = "Account created. You can sign in now. Some profile details could not be saved.";
} else if (signup === "complete") {
    status.textContent = "Account created. You can sign in now.";
}

await auth.authStateReady();
if (auth.currentUser) {
    location.replace(destination);
} else {
    buttons.forEach(button => button.disabled = false);
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;

    busy = true;
    const fields = new FormData(form);
    buttons.forEach(button => button.disabled = true);
    status.textContent = "Signing in…";

    try {
        await setPersistence(auth, browserLocalPersistence);
        await signInWithEmailAndPassword(
            auth, fields.get("email").trim(), fields.get("password")
        );
        location.replace(destination);
    } catch (error) {
        status.textContent = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"].includes(error.code)
            ? "Invalid email or password."
            : "Unable to sign in. Please try again.";
    } finally {
        busy = false;
        buttons.forEach(button => button.disabled = false);
    }
});
