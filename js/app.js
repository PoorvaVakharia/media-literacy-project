import { auth } from "./firebase-config.js";
import {
    browserLocalPersistence,
    sendEmailVerification,
    setPersistence,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

const form = document.getElementById("loginForm");
const resend = document.getElementById("resend");
const status = document.getElementById("status");
const buttons = form.querySelectorAll("button");
const destination = "pages/chooseText.html";
let busy = false;

if (new URLSearchParams(location.search).has("check-email")) {
    status.textContent = "Check your email to confirm your account, then sign in.";
}

await auth.authStateReady();
if (auth.currentUser?.emailVerified) {
    location.replace(destination);
} else {
    buttons.forEach(button => button.disabled = false);
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;

    busy = true;
    const sendConfirmation = event.submitter === resend;
    const fields = new FormData(form);
    buttons.forEach(button => button.disabled = true);
    status.textContent = sendConfirmation ? "Sending confirmation email…" : "Signing in…";

    try {
        await setPersistence(auth, browserLocalPersistence);
        const { user } = await signInWithEmailAndPassword(
            auth, fields.get("email").trim(), fields.get("password")
        );
        if (user.emailVerified) {
            location.replace(destination);
            return;
        }
        resend.hidden = false;
        try {
            if (sendConfirmation) await sendEmailVerification(user);
            status.textContent = sendConfirmation
                ? "Confirmation email sent. Open the link, then sign in."
                : "Confirm your email before signing in. You can resend the confirmation email below.";
        } catch {
            status.textContent = "The confirmation email could not be sent. Please try again later.";
        } finally {
            await signOut(auth);
        }
    } catch (error) {
        status.textContent = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"].includes(error.code)
            ? "Invalid email or password."
            : "Unable to sign in. Please try again.";
    } finally {
        busy = false;
        buttons.forEach(button => button.disabled = false);
    }
});
