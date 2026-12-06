import { auth, db } from "./firebase-config.js";
import {
    createUserWithEmailAndPassword,
    sendEmailVerification,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js";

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
        try {
            await updateProfile(user, { displayName: username });
            await setDoc(doc(db, "userSettings", user.uid), {
                academicLevel: fields.get("academicLevel")
            });
            await sendEmailVerification(user);
        } finally {
            await signOut(auth);
        }
        location.replace("../index.html?check-email");
    } catch (error) {
        if (accountCreated || error.code === "auth/email-already-in-use") {
            status.textContent = "Sign in with this email to continue. If needed, you can resend your confirmation email from the sign-in page.";
        } else if (error.code === "auth/weak-password") {
            status.textContent = "Choose a stronger password and try again.";
        } else {
            status.textContent = "Unable to create your account. Please try again.";
        }
        submit.disabled = false;
    }
});
