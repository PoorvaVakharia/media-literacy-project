import { auth } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

onAuthStateChanged(auth, user => {
    if (!user?.emailVerified) location.replace("../index.html");
});
