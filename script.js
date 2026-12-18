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
const novelGrid = document.querySelector(".novel-grid");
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

async function loadPublishedNovels() {
    novelGrid.innerHTML = `
        <div class="empty-message">
            <span>⏳</span>
            <h3>නවකතා ලබාගනිමින්...</h3>
        </div>
    `;

    const { data: novels, error } = await db
        .from("novels")
        .select("id, title, author, description, cover_url")
        .eq("status", "published")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Novel loading failed:", error);
        novelGrid.innerHTML = `
            <div class="empty-message">
                <h3>නවකතා ලබාගැනීමට නොහැකි වුණා.</h3>
            </div>
        `;
        return;
    }

    if (!novels || novels.length === 0) {
        novelGrid.innerHTML = `
            <div class="empty-message">
                <span>📖</span>
                <h3>තවමත් ප්‍රකාශිත නවකතා නැහැ.</h3>
                <p>අලුත් නවකතා ඉක්මනින්ම මෙහි පළ කෙරේ.</p>
            </div>
        `;
        return;
    }

    novelGrid.innerHTML = novels.map(novel => `
        <article class="novel-card">
            <img src="${escapeHTML(novel.cover_url || '')}" alt="${escapeHTML(novel.title)}">
            <h3>${escapeHTML(novel.title)}</h3>
            <p>කර්තෘ: ${escapeHTML(novel.author)}</p>
            <p>${escapeHTML(novel.description || '')}</p>
            <button type="button" class="read-novel-button" data-id="${escapeHTML(novel.id)}">
                කියවන්න
            </button>
        </article>
    `).join("");
}


async function loadNovelChapters(novelId) {
    const { data: chapters, error } = await db
        .from("chapters")
        .select("id, chapter_number, title")
        .eq("novel_id", novelId)
        .eq("status", "published")
        .order("chapter_number", { ascending: true });

    if (error) {
        console.error("Chapter loading failed:", error);
        novelGrid.innerHTML = '<div class="empty-message"><h3>පරිච්ඡේද ලබාගැනීමට නොහැකි වුණා.</h3></div>';
        return;
    }

    if (!chapters || chapters.length === 0) {
        novelGrid.innerHTML = `
            <div class="empty-message">
                <h3>තවමත් ප්‍රකාශිත පරිච්ඡේද නැහැ.</h3>
                <button type="button" id="back-to-novels">නවකතා වෙත ආපසු</button>
            </div>
        `;
        return;
    }

    novelGrid.innerHTML = `
        <div class="reader-chapter-list">
            <button type="button" id="back-to-novels">← නවකතා වෙත ආපසු</button>
            <h2>පරිච්ඡේද තෝරන්න</h2>
            ${chapters.map(chapter => `
                <div class="reader-chapter-item">
                    <h3>පරිච්ඡේද ${chapter.chapter_number}: ${escapeHTML(chapter.title)}</h3>
                    <button type="button" class="read-chapter-button" data-id="${escapeHTML(chapter.id)}">
                        කියවන්න
                    </button>
                </div>
            `).join("")}
        </div>
    `;
}


async function loadChapterContent(chapterId) {
    novelGrid.innerHTML = `
        <div class="empty-message">
            <h3>කතාව ලබාගනිමින්...</h3>
        </div>
    `;

    const { data: chapter, error } = await db
        .from("chapters")
        .select("id, novel_id, chapter_number, title, content")
        .eq("id", chapterId)
        .eq("status", "published")
        .single();

    if (error || !chapter) {
        novelGrid.innerHTML = `
            <div class="empty-message">
                <h3>කතාව ලබාගැනීමට නොහැකි වුණා.</h3>
            </div>
        `;
        return;
    }

    const { data: authData } = await db.auth.getUser();
    const userId = authData.user.id;

    const { data: existingBookmark } = await db
        .from("bookmarks")
        .select("id")
        .eq("user_id", userId)
        .eq("chapter_id", chapterId)
        .maybeSingle();

    const { data: existingHistory } = await db
        .from("reading_history")
        .select("id")
        .eq("user_id", userId)
        .eq("chapter_id", chapterId)
        .maybeSingle();

    if (existingHistory) {
        await db.from("reading_history")
            .update({ last_read_at: new Date().toISOString() })
            .eq("id", existingHistory.id);
    } else {
        await db.from("reading_history").insert({
            user_id: userId,
            novel_id: chapter.novel_id,
            chapter_id: chapterId,
            last_read_at: new Date().toISOString()
        });
    }

    novelGrid.innerHTML = `
        <article class="reader-content">
            <button type="button" id="back-to-chapters" data-id="${escapeHTML(chapter.novel_id)}">
                ← පරිච්ඡේද වෙත ආපසු
            </button>
            <button type="button" id="bookmark-chapter" data-id="${escapeHTML(chapterId)}">
                ${existingBookmark ? "★ Bookmark කර ඇත" : "☆ Bookmark කරන්න"}
            </button>
            <h2>පරිච්ඡේද ${chapter.chapter_number}</h2>
            <h3>${escapeHTML(chapter.title)}</h3>
            <div class="chapter-story">${escapeHTML(chapter.content).replace(/\n/g, "<br>")}</div>
        </article>
    `;
}


async function loadSavedChapters(type) {
    novelGrid.innerHTML = '<div class="empty-message"><h3>ලැයිස්තුව ලබාගනිමින්...</h3></div>';

    const { data: authData } = await db.auth.getUser();
    const userId = authData.user.id;

    let query;

    if (type === "bookmarks") {
        query = db.from("bookmarks")
            .select("id, chapter:chapters(id, chapter_number, title, novel:novels(title))")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });
    } else {
        query = db.from("reading_history")
            .select("id, last_read_at, chapter:chapters(id, chapter_number, title, novel:novels(title))")
            .eq("user_id", userId)
            .order("last_read_at", { ascending: false });
    }

    const { data, error } = await query;

    if (error) {
        novelGrid.innerHTML = '<div class="empty-message"><h3>දත්ත ලබාගැනීමට නොහැකි වුණා.</h3></div>';
        return;
    }

    const title = type === "bookmarks" ? "මගේ Bookmarks" : "Reading History";

    novelGrid.innerHTML = `
        <div class="reader-chapter-list">
            <button type="button" id="back-to-novels">← නවකතා වෙත</button>
            <h2>${title}</h2>
            ${data.length ? data.map(item => item.chapter ? `
                <div class="reader-chapter-item">
                    <h3>${escapeHTML(item.chapter.novel?.title || "නවකතාව")}</h3>
                    <p>පරිච්ඡේද ${item.chapter.chapter_number} - ${escapeHTML(item.chapter.title)}</p>
                    <button type="button" class="read-chapter-button" data-id="${escapeHTML(item.chapter.id)}">කියවන්න</button>
                </div>
            ` : "").join("") : '<p>තවම කිසිවක් නැහැ.</p>'}
        </div>
    `;
}

novelGrid.addEventListener("click", async (event) => {
    const readNovelButton = event.target.closest(".read-novel-button");
    const readChapterButton = event.target.closest(".read-chapter-button");
    const backToNovelsButton = event.target.closest("#back-to-novels");
    const backToChaptersButton = event.target.closest("#back-to-chapters");
    const bookmarkButton = event.target.closest("#bookmark-chapter");
    const showBookmarksButton = event.target.closest("#show-bookmarks");
    const showHistoryButton = event.target.closest("#show-history");

    if (showBookmarksButton) {
        await loadSavedChapters("bookmarks");
        return;
    }

    if (showHistoryButton) {
        await loadSavedChapters("history");
        return;
    }

    if (bookmarkButton) {
        const { data: userData } = await db.auth.getUser();
        const userId = userData.user.id;
        const chapterId = bookmarkButton.dataset.id;

        const { data: saved, error: findError } = await db
            .from("bookmarks")
            .select("id")
            .eq("user_id", userId)
            .eq("chapter_id", chapterId)
            .maybeSingle();

        if (findError) {
            alert("Bookmark පරීක්ෂා කිරීමට නොහැකි වුණා.");
            return;
        }

        if (saved) {
            const { error } = await db.from("bookmarks").delete().eq("id", saved.id);
            if (error) {
                alert("Bookmark ඉවත් කිරීමට නොහැකි වුණා.");
                return;
            }
            bookmarkButton.textContent = "☆ Bookmark කරන්න";
        } else {
            const { error } = await db.from("bookmarks").insert({
                user_id: userId,
                chapter_id: chapterId
            });
            if (error) {
                alert("Bookmark සුරැකීමට නොහැකි වුණා.");
                return;
            }
            bookmarkButton.textContent = "★ Bookmark කර ඇත";
        }
        return;
    }

    if (readNovelButton) {
        await loadNovelChapters(readNovelButton.dataset.id);
    } else if (readChapterButton) {
        await loadChapterContent(readChapterButton.dataset.id);
    } else if (backToNovelsButton) {
        await loadPublishedNovels();
    } else if (backToChaptersButton) {
        await loadNovelChapters(backToChaptersButton.dataset.id);
    }
});

document.getElementById("show-bookmarks").addEventListener("click", () => {
    loadSavedChapters("bookmarks");
});

document.getElementById("show-history").addEventListener("click", () => {
    loadSavedChapters("history");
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
    await loadPublishedNovels();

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
                    <button type="button" class="edit-novel-button" data-id="${escapeHTML(novel.id)}">Edit</button>
                    <button type="button" class="delete-novel-button" data-id="${escapeHTML(novel.id)}">Delete</button>
                </div>
            `).join("")}
        </div>
    `;

    adminMessage.textContent = `නවකතා ${novels.length} ක් හමු වුණා.`;
});

document.addEventListener("click", async (event) => {
    const editButton = event.target.closest(".edit-novel-button");
    const deleteButton = event.target.closest(".delete-novel-button");

    if (deleteButton) {
        const id = deleteButton.dataset.id;

        if (!confirm("මෙම නවකතාව මකා දැමීමට අවශ්‍යද?")) return;

        const { error } = await db
            .from("novels")
            .delete()
            .eq("id", id);

        if (error) {
            adminMessage.textContent = "මකා දැමීමට නොහැකි වුණා: " + error.message;
            return;
        }

        adminMessage.textContent = "නවකතාව සාර්ථකව මකා දැමුවා.";
        manageNovelsButton.click();
        return;
    }

    if (editButton) {
        const id = editButton.dataset.id;

        const { data: novel, error } = await db
            .from("novels")
            .select("*")
            .eq("id", id)
            .single();

        if (error) {
            adminMessage.textContent = "නවකතාව ලබාගැනීමට නොහැකි වුණා: " + error.message;
            return;
        }

        const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        })[c]);

        adminWorkspace.innerHTML = `
            <div class="admin-form">
                <h3>නවකතාව සංස්කරණය කරන්න</h3>
                <label>නවකතාවේ නම</label>
                <input id="edit-novel-title" value="${safe(novel.title)}">
                <label>කර්තෘ</label>
                <input id="edit-novel-author" value="${safe(novel.author)}">
                <label>විස්තරය</label>
                <textarea id="edit-novel-description">${safe(novel.description)}</textarea>
                <label>ප්‍රකාශන තත්ත්වය</label>
                <select id="edit-novel-status">
                    <option value="draft" ${novel.status === "draft" ? "selected" : ""}>Draft - තවම ප්‍රකාශයට පත් කර නැත</option>
                    <option value="published" ${novel.status === "published" ? "selected" : ""}>Published - පාඨකයන්ට පෙන්වන්න</option>
                </select>
                <label>අලුත් Cover Image එකක් තෝරන්න (අවශ්‍ය නම්)</label>
                <input type="file" id="edit-novel-cover" accept="image/*">
                <button type="button" id="update-novel-button" data-id="${safe(id)}">වෙනස්කම් සුරකින්න</button>
                <button type="button" id="cancel-edit-novel">අවලංගු කරන්න</button>
            </div>
        `;
        adminMessage.textContent = "නවකතාව සංස්කරණය කරන්න.";
    }

    if (event.target.id === "cancel-edit-novel") {
        manageNovelsButton.click();
    }
});

document.addEventListener("click", async (event) => {
    if (event.target.id !== "update-novel-button") return;

    const button = event.target;
    const id = button.dataset.id;
    const title = document.getElementById("edit-novel-title").value.trim();
    const author = document.getElementById("edit-novel-author").value.trim();
    const description = document.getElementById("edit-novel-description").value.trim();
    const file = document.getElementById("edit-novel-cover").files[0];

    if (!title || !author) {
        adminMessage.textContent = "නවකතාවේ නම සහ කර්තෘ ඇතුළත් කරන්න.";
        return;
    }

    button.disabled = true;
    const status = document.getElementById("edit-novel-status").value;
    let updateData = { title, author, description, status };

    if (file) {
        if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
            adminMessage.textContent = "5MB ට අඩු Image ගොනුවක් තෝරන්න.";
            button.disabled = false;
            return;
        }

        const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { data: uploaded, error: uploadError } = await db
            .storage.from("novel-covers")
            .upload(path, file, { contentType: file.type });

        if (uploadError) {
            adminMessage.textContent = "Image Upload Error: " + uploadError.message;
            button.disabled = false;
            return;
        }

        updateData.cover_url = db.storage.from("novel-covers").getPublicUrl(uploaded.path).data.publicUrl;
    }

    const { error } = await db
        .from("novels")
        .update(updateData)
        .eq("id", id);

    if (error) {
        adminMessage.textContent = "වෙනස්කම් සුරැකීමට නොහැකි වුණා: " + error.message;
        button.disabled = false;
        return;
    }

    adminMessage.textContent = "නවකතාව සාර්ථකව යාවත්කාලීන කළා!";
    manageNovelsButton.click();
});

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

manageChaptersButton.addEventListener("click", async () => {
    adminMessage.textContent = "නවකතා ලබාගනිමින්...";

    const { data: novels, error } = await db
        .from("novels")
        .select("id, title")
        .order("created_at", { ascending: false });

    if (error) {
        adminMessage.textContent = "නවකතා ලබාගැනීමට නොහැකි වුණා: " + error.message;
        return;
    }

    if (!novels || novels.length === 0) {
        adminMessage.textContent = "පළමුව නවකතාවක් එකතු කරන්න.";
        adminWorkspace.innerHTML = "";
        return;
    }

    adminWorkspace.innerHTML = `
        <div class="admin-form">
            <h3>පරිච්ඡේද කළමනාකරණය</h3>
            <label>නවකතාව තෝරන්න</label>
            <select id="chapter-novel-select">
                ${novels.map(novel => `
                    <option value="${escapeHTML(novel.id)}">${escapeHTML(novel.title)}</option>
                `).join("")}
            </select>
            <button type="button" id="load-chapters-button">පරිච්ඡේද බලන්න</button>
            <div id="chapter-management-list"></div>
        </div>
    `;

    adminMessage.textContent = "නවකතාවක් තෝරන්න.";
});

adminWorkspace.addEventListener("click", async event => {
    const loadButton = event.target.closest("#load-chapters-button");
    const addButton = event.target.closest("#add-chapter-button");
    const saveButton = event.target.closest("#save-chapter-button");
    const deleteChapterButton = event.target.closest(".delete-chapter-button");
    const editChapterButton = event.target.closest(".edit-chapter-button");
    const updateChapterButton = event.target.closest("#update-chapter-button");

    if (loadButton) {
        const novelId = document.getElementById("chapter-novel-select").value;
        const list = document.getElementById("chapter-management-list");

        adminMessage.textContent = "පරිච්ඡේද ලබාගනිමින්...";

        const { data: chapters, error } = await db
            .from("chapters")
            .select("id, chapter_number, title, content, status")
            .eq("novel_id", novelId)
            .order("chapter_number", { ascending: true });

        if (error) {
            adminMessage.textContent = "පරිච්ඡේද ලබාගැනීමට නොහැකි වුණා: " + error.message;
            return;
        }

        list.innerHTML = `
            <button type="button" id="add-chapter-button">+ පරිච්ඡේදයක් එකතු කරන්න</button>
            ${chapters.length ? chapters.map(chapter => `
                <div class="novel-admin-item">
                    <h4>පරිච්ඡේද ${chapter.chapter_number}: ${escapeHTML(chapter.title)}</h4>
                    <p>තත්ත්වය: ${escapeHTML(chapter.status)}</p>
                    <button type="button" class="edit-chapter-button" data-id="${escapeHTML(chapter.id)}">Edit</button>
                    <button type="button" class="delete-chapter-button" data-id="${escapeHTML(chapter.id)}">Delete</button>
                </div>
            `).join("") : "<p>තවම පරිච්ඡේද එකතු කර නැහැ.</p>"}
        `;

        adminMessage.textContent = `පරිච්ඡේද ${chapters.length} ක් හමු වුණා.`;
    }

    if (deleteChapterButton) {
        const chapterId = deleteChapterButton.dataset.id;

        if (!confirm("මෙම පරිච්ඡේදය මකා දමන්නද?")) return;

        adminMessage.textContent = "පරිච්ඡේදය මකා දමමින්...";

        const { error } = await db
            .from("chapters")
            .delete()
            .eq("id", chapterId);

        if (error) {
            adminMessage.textContent = "මකා දැමීමට නොහැකි වුණා: " + error.message;
            return;
        }

        adminMessage.textContent = "පරිච්ඡේදය සාර්ථකව මකා දැමුවා!";
        document.getElementById("load-chapters-button").click();
    }

    if (editChapterButton) {
        const chapterId = editChapterButton.dataset.id;

        adminMessage.textContent = "පරිච්ඡේදයේ තොරතුරු ලබාගනිමින්...";

        const { data: chapter, error } = await db
            .from("chapters")
            .select("id, chapter_number, title, content, status")
            .eq("id", chapterId)
            .single();

        if (error) {
            adminMessage.textContent = "තොරතුරු ලබාගැනීමට නොහැකි වුණා: " + error.message;
            return;
        }

        document.getElementById("chapter-management-list").innerHTML = `
            <div class="admin-form">
                <h3>පරිච්ඡේදය සංස්කරණය</h3>
                <label>පරිච්ඡේද අංකය</label>
                <input type="number" id="edit-chapter-number" min="1" value="${chapter.chapter_number}">
                <label>පරිච්ඡේදයේ මාතෘකාව</label>
                <input type="text" id="edit-chapter-title" value="${escapeHTML(chapter.title)}">
                <label>පරිච්ඡේදයේ අන්තර්ගතය</label>
                <textarea id="edit-chapter-content" rows="12">${escapeHTML(chapter.content)}</textarea>
                <label>ප්‍රකාශන තත්ත්වය</label>
                <select id="edit-chapter-status">
                    <option value="draft" ${chapter.status === "draft" ? "selected" : ""}>Draft - තවම ප්‍රකාශයට පත් කර නැත</option>
                    <option value="published" ${chapter.status === "published" ? "selected" : ""}>Published - පාඨකයන්ට පෙන්වන්න</option>
                </select>
                <button type="button" id="update-chapter-button" data-id="${chapter.id}">වෙනස්කම් සුරකින්න</button>
            </div>
        `;

        adminMessage.textContent = "පරිච්ඡේදය සංස්කරණය කළ හැකියි.";
    }

    if (updateChapterButton) {
        const chapterId = updateChapterButton.dataset.id;
        const number = Number(document.getElementById("edit-chapter-number").value);
        const title = document.getElementById("edit-chapter-title").value.trim();
        const content = document.getElementById("edit-chapter-content").value.trim();
        const status = document.getElementById("edit-chapter-status").value;

        if (!Number.isInteger(number) || number < 1 || !title || !content) {
            adminMessage.textContent = "සියලු තොරතුරු නිවැරදිව ඇතුළත් කරන්න.";
            return;
        }

        updateChapterButton.disabled = true;
        adminMessage.textContent = "වෙනස්කම් සුරකිමින්...";

        const { error } = await db
            .from("chapters")
            .update({
                chapter_number: number,
                title,
                content,
                status
            })
            .eq("id", chapterId);

        if (error) {
            adminMessage.textContent = "වෙනස්කම් සුරැකීමට නොහැකි වුණා: " + error.message;
            updateChapterButton.disabled = false;
            return;
        }

        adminMessage.textContent = "පරිච්ඡේදය සාර්ථකව යාවත්කාලීන කළා!";
        document.getElementById("load-chapters-button").click();
    }

    if (addButton) {
        document.getElementById("chapter-management-list").innerHTML = `
            <div class="admin-form">
                <h3>නව පරිච්ඡේදයක්</h3>
                <label>පරිච්ඡේද අංකය</label>
                <input type="number" id="chapter-number" min="1" placeholder="1">
                <label>පරිච්ඡේදයේ මාතෘකාව</label>
                <input type="text" id="chapter-title" placeholder="පරිච්ඡේදයේ නම">
                <label>පරිච්ඡේදයේ අන්තර්ගතය</label>
                <textarea id="chapter-content" rows="12" placeholder="පරිච්ඡේදයේ කතාව මෙතැන ලියන්න..."></textarea>
                <button type="button" id="save-chapter-button">පරිච්ඡේදය සුරකින්න</button>
            </div>
        `;
    }

    if (saveButton) {
        const novelId = document.getElementById("chapter-novel-select").value;
        const number = Number(document.getElementById("chapter-number").value);
        const title = document.getElementById("chapter-title").value.trim();
        const content = document.getElementById("chapter-content").value.trim();

        if (!Number.isInteger(number) || number < 1 || !title || !content) {
            adminMessage.textContent = "සියලු තොරතුරු නිවැරදිව ඇතුළත් කරන්න.";
            return;
        }

        saveButton.disabled = true;
        adminMessage.textContent = "පරිච්ඡේදය සුරකිමින්...";

        const { error } = await db.from("chapters").insert({
            novel_id: novelId,
            chapter_number: number,
            title,
            content,
            status: "draft"
        });

        if (error) {
            adminMessage.textContent = "පරිච්ඡේදය සුරැකීමට නොහැකි වුණා: " + error.message;
            saveButton.disabled = false;
            return;
        }

        adminMessage.textContent = "පරිච්ඡේදය සාර්ථකව සුරැකුණා!";
        document.getElementById("load-chapters-button").click();
    }
});

