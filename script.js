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
const adminDashboard = document.getElementById("admin-dashboard");
const adminMessage = document.getElementById("admin-message");
const adminWorkspace = document.getElementById("admin-workspace");
const addNovelButton = document.getElementById("add-novel-button");
const manageNovelsButton = document.getElementById("manage-novels-button");
const manageChaptersButton = document.getElementById("manage-chapters-button");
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
        adminDashboard.hidden = true;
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

    adminDashboard.hidden = true;
    adminMessage.textContent = "";

    const { data: profile, error } = await db
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (error) {
        console.error("Profile role lookup failed:", error);
        adminMessage.textContent = "පරිශීලක අවසර පරීක්ෂා කිරීමේදී ගැටලුවක් ඇති වුණා.";
        return;
    }

    if (profile.role === "admin") {
        adminDashboard.hidden = false;
        adminMessage.textContent = "පරිපාලක ප්‍රවේශය සාර්ථකයි.";
    }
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

addNovelButton.addEventListener("click", () => {
    adminWorkspace.innerHTML = `
        <div class="admin-form">
            <h3>නවකතාවක් එකතු කරන්න</h3>

            <label>නවකතාවේ නම</label>
            <input type="text" id="novel-title" placeholder="නවකතාවේ නම">

            <label>කර්තෘ</label>
            <input type="text" id="novel-author" placeholder="කර්තෘගේ නම">

            <label>විස්තරය</label>
            <textarea id="novel-description" placeholder="නවකතාව පිළිබඳ විස්තරය"></textarea>

            <label>නවකතාවේ Cover Image එක</label>
            <input type="file" id="novel-cover-file" accept="image/*">

            <button type="button" id="save-novel-button">නවකතාව සුරකින්න</button>
        </div>
    `;
});

document.addEventListener("click", async (event) => {
    if (event.target.id !== "save-novel-button") return;

    const title = document.getElementById("novel-title").value.trim();
    const author = document.getElementById("novel-author").value.trim();
    const description = document.getElementById("novel-description").value.trim();
    const coverFile = document.getElementById("novel-cover-file").files[0];

    if (!title || !author || !coverFile) {
        adminMessage.textContent = "නවකතාවේ නම, කර්තෘ සහ Cover Image එක ඇතුළත් කරන්න.";
        return;
    }

    if (!coverFile.type.startsWith("image/")) {
        adminMessage.textContent = "කරුණාකර Image ගොනුවක් තෝරන්න.";
        return;
    }

    if (coverFile.size > 5 * 1024 * 1024) {
        adminMessage.textContent = "Image එකේ ප්‍රමාණය 5MB ට වඩා අඩු විය යුතුයි.";
        return;
    }

    const saveButton = event.target;
    saveButton.disabled = true;
    saveButton.textContent = "Image Upload කරමින්...";

    const safeName = coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${crypto.randomUUID()}-${safeName}`;

    const { data: uploadedFile, error: uploadError } = await db
        .storage
        .from("novel-covers")
        .upload(filePath, coverFile, {
            contentType: coverFile.type,
            upsert: false
        });

    if (uploadError) {
        console.error("Cover upload error:", uploadError);
        adminMessage.textContent = "Image Upload කිරීමට නොහැකි වුණා: " + uploadError.message;
        saveButton.disabled = false;
        saveButton.textContent = "නවකතාව සුරකින්න";
        return;
    }

    const { data: publicUrlData } = db
        .storage
        .from("novel-covers")
        .getPublicUrl(uploadedFile.path);

    saveButton.textContent = "නවකතාව සුරකිමින්...";

    const { error } = await db
        .from("novels")
        .insert({
            title: title,
            author: author,
            description: description,
            cover_url: publicUrlData.publicUrl,
            status: "draft"
        });

    if (error) {
        console.error("Novel save error:", error);
        adminMessage.textContent = "නවකතාව සුරැකීමට නොහැකි වුණා: " + error.message;
        saveButton.disabled = false;
        saveButton.textContent = "නවකතාව සුරකින්න";
        return;
    }

    adminMessage.textContent = "නවකතාව සහ Cover Image එක සාර්ථකව සුරැකුණා!";
    adminWorkspace.innerHTML = "";
});

manageNovelsButton.addEventListener("click", async () => {
    adminMessage.textContent = "නවකතා ලබාගනිමින්...";

    const { data: novels, error } = await db
        .from("novels")
        .select("id, title, author, description, cover_url, status, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        adminMessage.textContent = "නවකතා ලබාගැනීමට නොහැකි වුණා: " + error.message;
        return;
    }

    if (!novels || novels.length === 0) {
        adminMessage.textContent = "තවම නවකතා එකතු කර නැහැ.";
        adminWorkspace.innerHTML = "";
        return;
    }

    const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

    adminWorkspace.innerHTML = `
        <div class="admin-form">
            <h3>නවකතා කළමනාකරණය</h3>
            ${novels.map(novel => `
                <div class="novel-admin-item">
                    <img src="${escapeHTML(novel.cover_url)}" alt="Cover">
                    <h4>${escapeHTML(novel.title)}</h4>
                    <p>කර්තෘ: ${escapeHTML(novel.author)}</p>
                    <p>තත්ත්වය: ${escapeHTML(novel.status)}</p>
                </div>
            `).join("")}
        </div>
    `;

    adminMessage.textContent = `නවකතා ${novels.length} ක් හමු වුණා.`;
});
