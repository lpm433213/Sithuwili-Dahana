const SUPABASE_URL = "https://nqhrtwvqrnptuwtxmour.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_3YAq5i52Sade9eARl4TSYw_ukK2zRZ7";

const { createClient } = supabase;

const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const authSection = document.getElementById("auth");
const authPanel = document.getElementById("auth-panel");
const authTitle = document.getElementById("auth-title");
const authDescription = document.getElementById("auth-description");
const authMessage = document.getElementById("auth-message");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const switchText = document.getElementById("switch-text");
const showRegister = document.getElementById("show-register");
const showLogin = document.getElementById("show-login");

const googleLogin = document.getElementById("google-login");
const logoutButton = document.getElementById("logout-button");

const signedInPanel = document.getElementById("signed-in-panel");
const signedInMessage = document.getElementById("signed-in-message");
const siteContent = document.getElementById("site-content");

function showMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#ff7777" : "#b9a16b";
}

function showLoginForm() {
    authTitle.textContent = "නැවත සාදරයෙන් පිළිගනිමු";
    authDescription.textContent = "ඔබගේ ගිණුමට ඇතුළු වන්න";
    loginForm.hidden = false;
    registerForm.hidden = true;
    switchText.hidden = false;
    showRegister.hidden = false;
    showLogin.hidden = true;
    showMessage("");
}

function showRegistrationForm() {
    authTitle.textContent = "නව ගිණුමක් සාදන්න";
    authDescription.textContent = "සිතුවිලි දැහැන සමඟ එක්වන්න";
    loginForm.hidden = true;
    registerForm.hidden = false;
    switchText.hidden = true;
    showRegister.hidden = true;
    showLogin.hidden = false;
    showMessage("");
}

showRegister.addEventListener("click", showRegistrationForm);
showLogin.addEventListener("click", showLoginForm);

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const submitButton = document.getElementById("login-submit");

    submitButton.disabled = true;
    submitButton.textContent = "ඇතුළු වෙමින්...";

    const { data, error } = await db.auth.signInWithPassword({
        email,
        password
    });

    submitButton.disabled = false;
    submitButton.textContent = "Login";

    if (error) {
        showMessage(error.message, true);
        return;
    }

    showMessage("සාර්ථකව ඇතුළු වුණා!");
    await updateUserInterface(data.session);
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const submitButton = document.getElementById("register-submit");

    submitButton.disabled = true;
    submitButton.textContent = "ගිණුම සාදමින්...";

    const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: window.location.origin + window.location.pathname,
            data: {
                full_name: name
            }
        }
    });

    submitButton.disabled = false;
    submitButton.textContent = "Register";

    if (error) {
        showMessage(error.message, true);
        return;
    }

    if (data.session) {
        await updateUserInterface(data.session);
    } else {
        showLoginForm();
        showMessage("ගිණුම සාර්ථකව සාදන ලදී. ඔබගේ Email එක පරීක්ෂා කර තහවුරු කරන්න.");
    }
});

googleLogin.addEventListener("click", async () => {
    showMessage("Google වෙත සම්බන්ධ වෙමින්...");

    const { error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: window.location.origin + window.location.pathname
        }
    });

    if (error) {
        showMessage(error.message, true);
    }
});

logoutButton.addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
        signedInMessage.textContent = error.message;
        return;
    }

    siteContent.hidden = true;
    signedInPanel.hidden = true;
    authPanel.hidden = false;
    showLoginForm();
});

async function updateUserInterface(session) {
    if (!session || !session.user) {
        siteContent.hidden = true;
        signedInPanel.hidden = true;
        authPanel.hidden = false;
        authSection.hidden = false;
        return;
    }

    const user = session.user;
    const displayName = user.user_metadata?.full_name || user.email;

    authPanel.hidden = true;
    signedInPanel.hidden = false;
    authSection.hidden = false;

    signedInMessage.textContent = `ආයුබෝවන් ${displayName}!`;
    siteContent.hidden = false;
}

db.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
        updateUserInterface(session);
    }

    if (event === "SIGNED_OUT") {
        updateUserInterface(null);
    }
});

async function initializeAuth() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        showMessage("ගිණුම පරීක්ෂා කිරීමේදී ගැටලුවක් ඇති වුණා.", true);
        return;
    }

    await updateUserInterface(data.session);
}

initializeAuth();

console.log("Sithuwuli Dahana - Authentication Ready!");
