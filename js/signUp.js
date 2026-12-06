import { auth } from "./firebase-config.js";
import { saveAcademicLevel } from "./user-settings.js";
import {
    createUserWithEmailAndPassword,
    sendEmailVerification,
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
    let accountCreated = false;

    try {
        const { user } = await createUserWithEmailAndPassword(auth, fields.get("email").trim(), password);
        accountCreated = true;
        let confirmationSent = false;
        try {
            await updateProfile(user, { displayName: username });
            saveAcademicLevel(user.uid, fields.get("academicLevel"));
            try {
                await sendEmailVerification(user);
                confirmationSent = true;
            } catch {
                // Confirmation can be requested again in Account settings.
            }
        } finally {
            await signOut(auth);
        }
        location.replace(confirmationSent ? "../index.html?signup=email-sent" : "../index.html?signup=complete");
    } catch (error) {
        if (accountCreated || error.code === "auth/email-already-in-use") {
            status.textContent = "Sign in with this email to continue. You can request a confirmation email in Account settings.";
        } else if (error.code === "auth/weak-password") {
            status.textContent = "Choose a stronger password and try again.";
        } else {
            status.textContent = "Unable to create your account. Please try again.";
        }
        submit.disabled = false;
    }
});
