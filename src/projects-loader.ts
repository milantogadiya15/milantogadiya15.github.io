import type { LoadProjectsOptions, Project, ProjectsData } from './types.js';

const PROJECTS_JSON_URL = './projects.json';

function escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function renderProjectCard(project: Project, isProjectsPage: boolean, index: number): string {
    const cardClass = isProjectsPage ? 'pg-card' : 'project-card';
    const mediaClass = isProjectsPage ? 'pg-media' : 'project-media';
    const badgeClass = isProjectsPage ? 'pg-badge' : 'media-badge';
    const infoClass = isProjectsPage ? 'pg-info' : 'project-info';
    const infoTopClass = isProjectsPage ? 'pg-info-top' : 'project-info-top';
    const typeClass = isProjectsPage ? 'pg-type' : 'project-type';
    const platformClass = isProjectsPage ? 'pg-platform' : 'project-platform';
    const storeClass = isProjectsPage ? 'pg-store-btns' : 'project-store-btns';
    const storeBtnBase = isProjectsPage ? 'pg-store-btn' : 'store-btn';
    const tagsClass = isProjectsPage ? 'pg-tags' : 'project-tags';
    const footerClass = isProjectsPage ? 'pg-info-footer' : 'project-info-footer';
    const numLabel = String(index + 1).padStart(2, '0');

    const playAvailable = Boolean(project.playStoreUrl);
    const appAvailable = Boolean(project.appStoreUrl);

    const playClass = playAvailable ? `${storeBtnBase} active` : `${storeBtnBase} disabled`;
    const appClass = appAvailable ? `${storeBtnBase} active` : `${storeBtnBase} disabled`;
    const playHref = playAvailable ? escapeHtml(project.playStoreUrl ?? '#') : '#';
    const appHref = appAvailable ? escapeHtml(project.appStoreUrl ?? '#') : '#';
    const playAttrs = playAvailable ? 'target="_blank" rel="noopener noreferrer"' : 'aria-disabled="true" tabindex="-1"';
    const appAttrs = appAvailable ? 'target="_blank" rel="noopener noreferrer"' : 'aria-disabled="true" tabindex="-1"';

    const statusClass = project.status === 'published' ? 'status-published' : 'status-development';
    const statusLabel = project.status === 'published' ? 'Published' : 'In Development';

    const safeTitle = escapeHtml(project.title);
    const safeType = escapeHtml(project.type);
    const safePlatform = escapeHtml(project.platform || 'Android');
    const safeEngine = escapeHtml(project.engine || 'Unity');
    const safeDescription = escapeHtml(project.description);

    const tagsHTML = (project.tags ?? [])
        .map((tag) => `<span>${escapeHtml(tag)}</span>`)
        .join('');

    const categoriesAttr = isProjectsPage
        ? `data-categories="${escapeHtml((project.categories ?? []).join(' '))}"`
        : '';

    const imgSrc = project.image ? escapeHtml(project.image) : '';
    const vidSrc = project.video ? escapeHtml(project.video) : '';

    return `
    <article class="${cardClass}" ${categoriesAttr}>
        <div class="${mediaClass}">
            ${imgSrc ? `<img src="${imgSrc}" alt="${safeTitle}" loading="lazy">` : ''}
            ${
                vidSrc
                    ? `<video autoplay muted loop playsinline onerror="this.style.display='none'">
                <source src="${vidSrc}" type="video/mp4">
            </video>`
                    : ''
            }
            <div class="${badgeClass}"><i class="fas fa-mobile-alt"></i> Mobile</div>
        </div>
        <div class="${infoClass}">
            <div class="${infoTopClass}">
                <div class="project-meta-row">
                    <span class="project-num">#${numLabel}</span>
                    <span class="${typeClass}">${safeType}</span>
                </div>
                <h3>${safeTitle}</h3>
                <div class="${platformClass}">
                    <span><i class="fas fa-mobile-alt"></i> ${safePlatform}</span>
                    <span><i class="fab fa-unity"></i> ${safeEngine}</span>
                    <span class="${statusClass}"><i class="fas fa-circle status-dot"></i> ${statusLabel}</span>
                </div>
            </div>
            <p>${safeDescription}</p>
            <div class="${footerClass}">
                <div class="${tagsClass}">${tagsHTML}</div>
                <div class="${storeClass}">
                    <a href="${playHref}" class="${playClass}" ${playAttrs}><i class="fab fa-google-play"></i> Play Store</a>
                    <a href="${appHref}" class="${appClass}" ${appAttrs}><i class="fab fa-apple"></i> App Store</a>
                </div>
            </div>
        </div>
    </article>`;
}

function updateProjectCount(countId: string | undefined, visible: number, total: number): void {
    if (!countId) return;
    const countEl = document.getElementById(countId);
    if (!countEl) return;
    countEl.textContent =
        visible === total
            ? `Showing ${total} ${total === 1 ? 'project' : 'projects'}`
            : `Showing ${visible} of ${total} projects`;
}

function setupFilters(
    container: HTMLElement,
    filterBtnsSelector: string,
    noResultsId: string,
    countId: string | undefined,
    totalCount: number
): void {
    const btns = document.querySelectorAll<HTMLButtonElement>(filterBtnsSelector);
    const noResults = document.getElementById(noResultsId);

    btns.forEach((btn) => {
        btn.addEventListener('click', () => {
            btns.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter ?? 'all';
            const cards = container.querySelectorAll<HTMLElement>('[data-categories]');
            let visible = 0;

            cards.forEach((card) => {
                const cats = (card.dataset.categories ?? '').split(/\s+/).filter(Boolean);
                const show = filter === 'all' || cats.includes(filter);
                card.classList.toggle('hidden', !show);
                if (show) visible += 1;
            });

            if (noResults) {
                noResults.style.display = visible === 0 ? 'flex' : 'none';
            }
            updateProjectCount(countId, visible, totalCount);
        });
    });

    const resetBtn = document.getElementById('resetFiltersBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            const allBtn = Array.from(btns).find((b) => (b.dataset.filter ?? '') === 'all');
            if (allBtn) {
                allBtn.click();
            }
        });
    }
}

export async function loadProjects(opts: LoadProjectsOptions = {}): Promise<void> {
    const {
        containerId = 'projectsContainer',
        limit = 0,
        isProjectsPage = false,
        filterBtns = '.filter-btn',
        noResultsId = 'noResults',
        countId = 'projectsCount'
    } = opts;

    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
        <div class="projects-state">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading projects…</p>
        </div>`;

    let data: ProjectsData;
    try {
        const res = await fetch(`${PROJECTS_JSON_URL}?t=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = (await res.json()) as ProjectsData;
    } catch (err) {
        container.innerHTML = `
            <div class="projects-state is-error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Could not load projects right now. Please try again later.</p>
            </div>`;
        console.error('[projects-loader]', err);
        return;
    }

    const allProjects = data.projects ?? [];
    const displayed = limit > 0 ? allProjects.slice(0, limit) : allProjects;

    container.innerHTML = displayed
        .map((project, index) => renderProjectCard(project, isProjectsPage, index))
        .join('');

    if (isProjectsPage) {
        updateProjectCount(countId, displayed.length, allProjects.length);
        setupFilters(container, filterBtns, noResultsId, countId, allProjects.length);
    }
}

// Expose on window so existing inline calls work seamlessly
window.loadProjects = loadProjects;
