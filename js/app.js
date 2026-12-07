import { auth } from "./firebase-config.js";
import { accountEmailForUsername, rememberUsername } from "./username-sign-in.js";
import {
    browserLocalPersistence,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

const form = document.getElementById("loginForm");
const status = document.getElementById("status");
const submit = form.querySelector("button");
const identifier = form.elements.identifier;
const identifierLabel = document.getElementById("signInIdentifierLabel");
const switchSignIn = document.getElementById("switchSignIn");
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
    submit.disabled = false;
    switchSignIn.hidden = false;
}

switchSignIn.addEventListener("click", () => {
    const useEmail = identifier.type !== "email";
    identifier.type = useEmail ? "email" : "text";
    identifier.value = "";
    if (useEmail) identifier.removeAttribute("maxlength");
    else identifier.maxLength = 80;
    identifierLabel.textContent = useEmail ? "Account email" : "Username";
    switchSignIn.textContent = useEmail ? "Use username instead" : "Use account email instead";
    status.textContent = "";
    identifier.focus();
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;

    busy = true;
    const fields = new FormData(form);
    const useEmail = identifier.type === "email";
    submit.disabled = true;
    switchSignIn.disabled = true;
    status.textContent = "Signing in…";

    try {
        const value = fields.get("identifier").trim();
        const email = useEmail ? value : accountEmailForUsername(value);
        if (!email) {
            status.textContent = "That username isn't available in this browser. Use your account email to sign in.";
            return;
        }

        await setPersistence(auth, browserLocalPersistence);
        const { user } = await signInWithEmailAndPassword(auth, email, fields.get("password"));
        if (useEmail && user.displayName) {
            try {
                rememberUsername(user.displayName, user.email);
            } catch {
                // Email sign-in still works when browser storage is unavailable.
            }
        }
        location.replace(destination);
    } catch (error) {
        status.textContent = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"].includes(error.code)
            ? "Those sign-in details didn’t match. Check them and try again."
            : "Unable to sign in. Please try again.";
    } finally {
        busy = false;
        submit.disabled = false;
        switchSignIn.disabled = false;
    }
});

const resetForm = document.getElementById("resetForm");
const resetEmail = resetForm.elements.email;
const resetButton = resetForm.querySelector("button");
const resetStatus = document.getElementById("resetStatus");
const resetSuccess = "If an account exists for that email, you'll receive a link to reset your password.";
resetButton.disabled = false;

resetForm.parentElement.addEventListener("toggle", () => {
    if (!resetEmail.value && identifier.type === "email") {
        resetEmail.value = identifier.value;
    }
});

resetForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (resetButton.disabled) return;

    resetButton.disabled = true;
    resetStatus.textContent = "Sending reset email…";
    try {
        await sendPasswordResetEmail(auth, resetEmail.value.trim());
        resetStatus.textContent = resetSuccess;
    } catch (error) {
        resetStatus.textContent = error.code === "auth/user-not-found"
            ? resetSuccess
            : "Unable to send a reset email right now. Please try again.";
    } finally {
        resetButton.disabled = false;
    }
});
