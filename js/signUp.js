import { auth } from "./firebase-config.js";
import { rememberUsername } from "./username-sign-in.js";
import { saveAcademicLevel } from "./user-settings.js";
import {
    createUserWithEmailAndPassword,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

const form = document.getElementById("signUpForm");
const status = document.getElementById("status");
const submit = form.querySelector("button");
submit.disabled = false;

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;

    const fields = new FormData(form);
    const username = fields.get("username").trim();
    const password = fields.get("password");

    if (!username) {
        status.textContent = "Enter a username.";
        return;
    }
    if (password !== fields.get("confirmPassword")) {
        status.textContent = "The passwords must match.";
        return;
    }

    submit.disabled = true;
    status.textContent = "Creating your account…";
    let user;
    try {
        ({ user } = await createUserWithEmailAndPassword(auth, fields.get("email").trim(), password));
    } catch (error) {
        const messages = {
            "auth/email-already-in-use": "An account already exists with this email. Use the Sign in link below.",
            "auth/weak-password": "Choose a stronger password and try again.",
            "auth/network-request-failed": "Unable to reach the sign-up service. Check your connection and try again.",
            "auth/operation-not-allowed": "Email and password sign-up is unavailable.",
            "auth/too-many-requests": "There have been too many sign-up attempts. Please try again later."
        };
        status.textContent = messages[error.code] ?? "Unable to create your account. Please try again.";
        submit.disabled = false;
        return;
    }

    let settingsSaved = true;
    try {
        saveAcademicLevel(user.uid, fields.get("academicLevel"));
    } catch {
        settingsSaved = false;
    }
    try {
        await updateProfile(user, { displayName: username });
        if (!rememberUsername(username, user.email)) settingsSaved = false;
    } catch {
        settingsSaved = false;
    }

    await finishSignUp(settingsSaved);
});

async function finishSignUp(settingsSaved) {
    try {
        await signOut(auth);
    } catch {
        status.textContent = "Your account was created, but we couldn't end the setup session. Try continuing to sign in again.";
        const continueButton = document.getElementById("continueToSignIn");
        continueButton.hidden = false;
        continueButton.onclick = async () => {
            continueButton.disabled = true;
            await finishSignUp(settingsSaved);
            continueButton.disabled = false;
        };
        return;
    }

    const result = settingsSaved ? "complete" : "incomplete-profile";
    location.replace("../index.html?signup=" + result);
}
