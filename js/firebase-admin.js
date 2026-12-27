// =============================================
// Firebase Admin Panel Integration
// - Loads & manages Messages from Firestore + localStorage
// - Loads & manages Projects dynamically from Firestore + localStorage + projects.json fallback
// =============================================

const FIREBASE_ADMIN_CONFIG = {
    apiKey: "AIzaSyDnkXQ5v47iiABI8mVxyO1XRZoBHvhRITQ",
    authDomain: "portfolio-c8f33.firebaseapp.com",
    projectId: "portfolio-c8f33",
    storageBucket: "portfolio-c8f33.firebasestorage.app",
    messagingSenderId: "723187942501",
    appId: "1:723187942501:web:0b93a234ef542bd748728c",
    measurementId: "G-5RDZXNM0XH"
};

const STORAGE_KEY = 'portfolio_messages';
const PROJECTS_STORAGE_KEY = 'portfolio_projects_cache';
const PROJECTS_JSON_URL = './projects.json';

let firebaseLoaded = false;
let projectsLoaded = false;
let adminProjects = [];
let firestoreProjectsAvailable = true;

// =============================================
// Helpers
// =============================================
function escProjectHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
}

function showAdminToast(message, isError = false) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('is-error', isError);
    toast.classList.remove('hidden');
    clearTimeout(showAdminToast._timer);
    showAdminToast._timer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

function setSyncBanner(text, isWarn = false) {
    const banner = document.getElementById('projectsSyncBanner');
    const textEl = document.getElementById('projectsSyncText');
    if (textEl) textEl.textContent = text;
    if (banner) banner.classList.toggle('is-warn', isWarn);
}

function initFirebase() {
    try {
        if (typeof firebase === 'undefined') return null;
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_ADMIN_CONFIG);
        }
        return firebase.firestore();
    } catch (e) {
        console.error('[Firebase Admin] Init error:', e);
        return null;
    }
}

// =============================================
// Messages (existing Firestore sync)
// =============================================
function mergeAndRender(firestoreMsgs) {
    try {
        const localData = localStorage.getItem(STORAGE_KEY);
        const localMsgs = localData ? JSON.parse(localData) : [];

        const msgMap = new Map();
        localMsgs.forEach(m => msgMap.set(String(m.id), m));
        firestoreMsgs.forEach(m => {
            const existing = msgMap.get(String(m.id));
            msgMap.set(String(m.id), {
                ...m,
                read: existing ? (existing.read || m.read) : m.read
            });
        });

        const merged = Array.from(msgMap.values());
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

        if (typeof allMessages !== 'undefined' && Array.isArray(allMessages)) {
            allMessages.length = 0;
            merged.forEach(m => allMessages.push(m));
        }

        if (typeof renderMessages === 'function') renderMessages();
        if (typeof renderStats === 'function') renderStats();
        if (typeof updateUnreadBadge === 'function') updateUnreadBadge();
    } catch (e) {
        console.error('[Firebase Admin] Merge error:', e);
    }
}

function loadFirebaseMessages() {
    if (firebaseLoaded) return;
    firebaseLoaded = true;

    const db = initFirebase();
    if (!db) return;

    db.collection('messages')
        .orderBy('timestamp', 'desc')
        .onSnapshot((snapshot) => {
            const msgs = snapshot.docs.map(doc => doc.data());
            mergeAndRender(msgs);
        }, (error) => {
            console.error('[Firebase Admin] Firestore messages error:', error);
        });
}

function clearAllFromFirestore() {
    const db = initFirebase();
    if (!db) return;
    db.collection('messages').get().then(snap => {
        const batch = db.batch();
        snap.docs.forEach(doc => batch.delete(doc.ref));
        return batch.commit();
    }).catch(e => console.error('[Firebase Admin] Clear error:', e));
}

// =============================================
// Projects Manager (Dynamic Admin CRUD)
// =============================================
function sortProjects(list) {
    return [...list].sort((a, b) => {
        const oa = Number.isFinite(Number(a.order)) ? Number(a.order) : 999;
        const ob = Number.isFinite(Number(b.order)) ? Number(b.order) : 999;
        if (oa !== ob) return oa - ob;
        return String(a.title || '').localeCompare(String(b.title || ''));
    });
}

function saveProjectsCache(list) {
    try {
        localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify({ projects: list, updatedAt: Date.now() }));
    } catch (e) {
        console.warn('[Projects Admin] Cache save failed:', e);
    }
}

function readProjectsCache() {
    try {
        const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.projects) ? parsed.projects : null;
    } catch {
        return null;
    }
}

function updateProjectsBadge() {
    const badge = document.getElementById('projectsCountBadge');
    if (badge) badge.textContent = String(adminProjects.length);
}

function renderAdminProjects() {
    const listEl = document.getElementById('adminProjectsList');
    const emptyEl = document.getElementById('projectsEmptyState');
    if (!listEl || !emptyEl) return;

    updateProjectsBadge();

    if (adminProjects.length === 0) {
        listEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
        return;
    }

    emptyEl.classList.add('hidden');
    adminProjects = sortProjects(adminProjects);

    listEl.innerHTML = adminProjects.map((proj, idx) => {
        const orderLabel = proj.order != null ? proj.order : idx + 1;
        const statusClass = proj.status === 'published' ? 'status-pill-pub' : 'status-pill-dev';
        const statusLabel = proj.status === 'published' ? 'Published' : 'In Dev';
        const tags = (proj.tags || []).slice(0, 4).map(t => `<span>${escProjectHtml(t)}</span>`).join('');
        const thumb = proj.image
            ? `<img src="${escProjectHtml(proj.image)}" alt="${escProjectHtml(proj.title)}" class="admin-project-thumb" onerror="this.style.display='none'">`
            : `<div class="admin-project-thumb-placeholder"><i class="fas fa-gamepad"></i></div>`;

        return `
        <div class="admin-project-card" data-id="${escProjectHtml(proj.id)}">
            <div class="admin-project-top">
                ${thumb}
                <div class="admin-project-meta">
                    <h4>${escProjectHtml(proj.title)}</h4>
                    <p>${escProjectHtml(proj.type || '')} · ${escProjectHtml(proj.platform || 'Android')}</p>
                </div>
                <span class="admin-project-order">#${escProjectHtml(orderLabel)}</span>
            </div>
            <div class="admin-project-body">
                <p class="admin-project-desc">${escProjectHtml(proj.description || '')}</p>
                <div class="admin-project-tags">
                    <span class="${statusClass}">${statusLabel}</span>
                    ${tags}
                </div>
            </div>
            <div class="admin-project-actions">
                <button type="button" class="action-btn secondary btn-edit-project" data-id="${escProjectHtml(proj.id)}">
                    <i class="fas fa-pen"></i> Edit
                </button>
                <button type="button" class="action-btn danger btn-delete-project" data-id="${escProjectHtml(proj.id)}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('.btn-edit-project').forEach(btn => {
        btn.addEventListener('click', () => {
            const proj = adminProjects.find(p => String(p.id) === btn.dataset.id);
            if (proj) openProjectModal(proj);
        });
    });

    listEl.querySelectorAll('.btn-delete-project').forEach(btn => {
        btn.addEventListener('click', () => deleteProject(btn.dataset.id));
    });
}

async function fetchJsonProjects() {
    const res = await fetch(`${PROJECTS_JSON_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (data.projects || []).map((p, idx) => ({
        ...p,
        order: p.order != null ? Number(p.order) : idx + 1
    }));
}

async function loadAdminProjects() {
    if (projectsLoaded) return;
    projectsLoaded = true;

    const db = initFirebase();
    if (db) {
        try {
            const snap = await db.collection('projects').get();
            if (!snap.empty) {
                adminProjects = sortProjects(snap.docs.map(doc => ({ ...doc.data(), id: doc.id })));
                saveProjectsCache(adminProjects);
                firestoreProjectsAvailable = true;
                setSyncBanner(`Synced live with Firebase Firestore (${adminProjects.length} projects). Any edit updates the live website immediately.`);
                renderAdminProjects();
                return;
            }
        } catch (err) {
            console.warn('[Projects Admin] Firestore read error:', err);
            firestoreProjectsAvailable = false;
            setSyncBanner('Firestore "projects" collection is not yet allowed in rules. Showing projects.json / local cache — you can still Edit & click "Export JSON" to update GitHub.', true);
        }
    }

    const cached = readProjectsCache();
    if (cached && cached.length > 0) {
        adminProjects = sortProjects(cached);
        renderAdminProjects();
        if (firestoreProjectsAvailable) {
            setSyncBanner('Loaded from local cache. Click "Sync from JSON" or save a project to push to Firebase Firestore.', true);
        }
        return;
    }

    try {
        adminProjects = await fetchJsonProjects();
        saveProjectsCache(adminProjects);
        if (firestoreProjectsAvailable) {
            setSyncBanner('Loaded from projects.json. Click "Sync from JSON" to push these projects into Firebase Firestore for live editing.', true);
        }
        renderAdminProjects();
    } catch (err) {
        console.error('[Projects Admin] Failed to load projects.json:', err);
        setSyncBanner('Could not load projects.json. Add a new project manually or check file path.', true);
        renderAdminProjects();
    }
}

async function saveProjectToStore(project) {
    const idx = adminProjects.findIndex(p => String(p.id) === String(project.id));
    if (idx >= 0) {
        adminProjects[idx] = project;
    } else {
        adminProjects.push(project);
    }
    adminProjects = sortProjects(adminProjects);
    saveProjectsCache(adminProjects);
    renderAdminProjects();

    const db = initFirebase();
    if (db) {
        try {
            await db.collection('projects').doc(String(project.id)).set(project);
            firestoreProjectsAvailable = true;
            setSyncBanner(`Synced live with Firebase Firestore (${adminProjects.length} projects). Any edit updates the live website immediately.`);
            showAdminToast('✅ Project saved to Firebase Firestore!');
            return;
        } catch (err) {
            console.warn('[Projects Admin] Firestore write failed:', err);
            firestoreProjectsAvailable = false;
            setSyncBanner('Saved locally! To sync live across all devices, enable Firestore rules for the "projects" collection — or click "Export JSON".', true);
            showAdminToast('⚠️ Saved locally only (check Firestore rules or Export JSON).', true);
            return;
        }
    }

    showAdminToast('Project saved locally.');
}

async function deleteProject(projectId) {
    if (!confirm('Delete this project?')) return;

    adminProjects = adminProjects.filter(p => String(p.id) !== String(projectId));
    saveProjectsCache(adminProjects);
    renderAdminProjects();

    const db = initFirebase();
    if (db) {
        try {
            await db.collection('projects').doc(String(projectId)).delete();
            showAdminToast('🗑️ Project deleted from Firebase Firestore.');
            return;
        } catch (err) {
            console.warn('[Projects Admin] Firestore delete failed:', err);
            showAdminToast('Deleted locally (check Firestore rules / Export JSON).', true);
            return;
        }
    }
    showAdminToast('Project deleted locally.');
}

async function syncFromJsonToFirestore() {
    if (!confirm('Import all projects from projects.json and save them to Firebase Firestore?')) return;
    try {
        const list = await fetchJsonProjects();
        adminProjects = sortProjects(list);
        saveProjectsCache(adminProjects);
        renderAdminProjects();

        const db = initFirebase();
        if (db) {
            try {
                const batch = db.batch();
                adminProjects.forEach(p => {
                    const ref = db.collection('projects').doc(String(p.id));
                    batch.set(ref, p);
                });
                await batch.commit();
                firestoreProjectsAvailable = true;
                setSyncBanner(`Synced live with Firebase Firestore (${adminProjects.length} projects). Any edit updates the live website immediately.`);
                showAdminToast(`✅ Synced ${adminProjects.length} projects to Firebase Firestore!`);
                return;
            } catch (err) {
                console.warn('[Projects Admin] Firestore batch write failed:', err);
                firestoreProjectsAvailable = false;
                setSyncBanner('Imported from projects.json locally. Enable Firestore rules for "projects" to sync live.', true);
                showAdminToast('⚠️ Imported locally (Firestore write denied by rules).', true);
                return;
            }
        }
        showAdminToast(`Imported ${adminProjects.length} projects locally.`);
    } catch (err) {
        showAdminToast('Failed to read projects.json', true);
    }
}

function exportProjectsJson() {
    const clean = { projects: sortProjects(adminProjects) };
    const blob = new Blob([JSON.stringify(clean, null, 4)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showAdminToast('📥 Downloaded projects.json!');
}

function openProjectModal(project = null) {
    const modal = document.getElementById('projectModal');
    const titleEl = document.getElementById('projectModalTitle');
    if (!modal || !titleEl) return;

    titleEl.textContent = project ? 'Edit Project' : 'Add New Project';
    document.getElementById('projId').value = project ? project.id : `project-${Date.now()}`;
    document.getElementById('projTitle').value = project ? (project.title || '') : '';
    document.getElementById('projType').value = project ? (project.type || '') : '';
    document.getElementById('projPlatform').value = project ? (project.platform || 'Android') : 'Android';
    document.getElementById('projEngine').value = project ? (project.engine || 'Unity') : 'Unity';
    document.getElementById('projStatus').value = project ? (project.status || 'published') : 'published';
    document.getElementById('projDescription').value = project ? (project.description || '') : '';
    document.getElementById('projTags').value = project ? (project.tags || []).join(', ') : 'Unity, C#';
    document.getElementById('projOrder').value = project && project.order != null ? project.order : (adminProjects.length + 1);
    document.getElementById('projImage').value = project ? (project.image || '') : '';
    document.getElementById('projVideo').value = project ? (project.video || '') : '';
    document.getElementById('projPlayStore').value = project ? (project.playStoreUrl || '') : '';
    document.getElementById('projAppStore').value = project ? (project.appStoreUrl || '') : '';

    const cats = new Set(project ? (project.categories || []) : []);
    document.querySelectorAll('input[name="projCategories"]').forEach(cb => {
        cb.checked = cats.has(cb.value);
    });

    modal.classList.remove('hidden');
}

function closeProjectModal() {
    const modal = document.getElementById('projectModal');
    if (modal) modal.classList.add('hidden');
}

function bindProjectsUI() {
    const addBtn = document.getElementById('addProjectBtn');
    const importBtn = document.getElementById('importProjectsBtn');
    const exportBtn = document.getElementById('exportProjectsBtn');
    const closeBtn = document.getElementById('closeProjectModal');
    const cancelBtn = document.getElementById('cancelProjectBtn');
    const modal = document.getElementById('projectModal');
    const form = document.getElementById('projectForm');

    if (addBtn) addBtn.addEventListener('click', () => openProjectModal(null));
    if (importBtn) importBtn.addEventListener('click', syncFromJsonToFirestore);
    if (exportBtn) exportBtn.addEventListener('click', exportProjectsJson);
    if (closeBtn) closeBtn.addEventListener('click', closeProjectModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeProjectModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeProjectModal();
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const categories = Array.from(document.querySelectorAll('input[name="projCategories"]:checked'))
                .map(cb => cb.value);
            const tags = document.getElementById('projTags').value
                .split(',')
                .map(t => t.trim())
                .filter(Boolean);

            const project = {
                id: document.getElementById('projId').value.trim(),
                title: document.getElementById('projTitle').value.trim(),
                type: document.getElementById('projType').value.trim(),
                platform: document.getElementById('projPlatform').value.trim() || 'Android',
                engine: document.getElementById('projEngine').value.trim() || 'Unity',
                status: document.getElementById('projStatus').value,
                categories,
                description: document.getElementById('projDescription').value.trim(),
                image: document.getElementById('projImage').value.trim(),
                video: document.getElementById('projVideo').value.trim(),
                tags,
                order: Math.max(1, parseInt(document.getElementById('projOrder').value, 10) || 1),
                playStoreUrl: document.getElementById('projPlayStore').value.trim(),
                appStoreUrl: document.getElementById('projAppStore').value.trim()
            };

            closeProjectModal();
            await saveProjectToStore(project);
        });
    }

    // Update header action buttons & page title when switching sidebar tabs
    document.querySelectorAll('.nav-item[data-tab]').forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.dataset.tab;
            const msgActions = document.getElementById('messagesHeaderActions');
            const projActions = document.getElementById('projectsHeaderActions');
            const pageTitle = document.getElementById('pageTitle');

            if (msgActions) msgActions.classList.toggle('hidden', tab !== 'messages');
            if (projActions) projActions.classList.toggle('hidden', tab !== 'projects');

            if (pageTitle) {
                if (tab === 'projects') pageTitle.textContent = '🎮 Projects Manager';
                else if (tab === 'stats') pageTitle.textContent = '📊 Statistics';
                else pageTitle.textContent = '📬 Messages';
            }

            if (tab === 'projects') {
                loadAdminProjects();
            }
        });
    });
}

// =============================================
// Watch dashboard visibility
// =============================================
function onDashboardOpened() {
    if (!firebaseLoaded) setTimeout(loadFirebaseMessages, 300);
    if (!projectsLoaded) setTimeout(loadAdminProjects, 400);
}

function watchDashboard() {
    const dashboard = document.getElementById('dashboard');
    if (!dashboard) return;

    const observer = new MutationObserver(() => {
        if (!dashboard.classList.contains('hidden')) onDashboardOpened();
    });
    observer.observe(dashboard, { attributes: true, attributeFilter: ['class'] });

    const pollInterval = setInterval(() => {
        if (!dashboard.classList.contains('hidden')) {
            clearInterval(pollInterval);
            onDashboardOpened();
        }
    }, 500);
    setTimeout(() => clearInterval(pollInterval), 300000);

    if (!dashboard.classList.contains('hidden')) onDashboardOpened();
}

document.addEventListener('DOMContentLoaded', function () {
    bindProjectsUI();
    watchDashboard();

    const clearAllBtn = document.getElementById('clearAllBtn');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', function () {
            setTimeout(clearAllFromFirestore, 500);
        }, true);
    }
});
