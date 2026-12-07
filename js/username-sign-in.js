function usernameKey(username) {
    return `knovels:signIn:${username.trim().toLowerCase()}`;
}

export function accountEmailForUsername(username) {
    return localStorage.getItem(usernameKey(username));
}

export function rememberUsername(username, email) {
    const existingEmail = accountEmailForUsername(username);
    if (existingEmail && existingEmail !== email) return false;

    localStorage.setItem(usernameKey(username), email);
    return true;
}
