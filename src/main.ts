import type { ContactMessage, ToastType } from './types.js';

const STORAGE_KEY = 'portfolio_messages';

/**
 * EmailJS credentials (optional).
 * Leave as placeholders if you haven't set up EmailJS yet —
 * messages are still saved to localStorage and Firebase Firestore.
 */
const EMAILJS_SERVICE_ID = 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';
const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY';

function isValidEmail(email: string): boolean {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(email.trim().toLowerCase());
}

function saveMessageLocally(msgData: ContactMessage): void {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const existing: ContactMessage[] = raw ? (JSON.parse(raw) as ContactMessage[]) : [];
        existing.push(msgData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    } catch (error) {
        console.warn('[Portfolio] Could not save message to localStorage:', error);
    }
}

function showFormToast(form: HTMLFormElement, message: string, type: ToastType): void {
    let toast = document.getElementById('form-status-alert');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'form-status-alert';
        toast.className = 'form-status-toast';
        const submitBtn = form.querySelector<HTMLButtonElement>('.submit-btn');
        form.insertBefore(toast, submitBtn);
    }

    toast.textContent = message;
    toast.classList.remove('is-success', 'is-error', 'is-visible');
    toast.classList.add(type === 'success' ? 'is-success' : 'is-error', 'is-visible');

    window.setTimeout(() => {
        toast?.classList.remove('is-visible');
    }, 5000);
}

/* ==========================================================================
   INTERACTIVE 3D WIRING CONSTELLATION CANVAS (LIGHT THEME, 60FPS)
   ========================================================================== */
interface WireNode {
    label: string;
    sub: string;
    color: string;
    bg: string;
    border: string;
    angle: number;
    radiusX: number;
    radiusY: number;
    zOffset: number;
    phase: number;
}

function initWireCanvas(): void {
    const canvas = document.getElementById('wireCanvas') as HTMLCanvasElement | null;
    const stage = document.getElementById('wireStage');
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = (): void => {
        const rect = stage.getBoundingClientRect();
        width = Math.max(rect.width, 280);
        height = Math.max(rect.height, 280);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const nodes: WireNode[] = [
        { label: 'GAMES', sub: 'Unity 2D/3D', color: '#2563eb', bg: '#eff6ff', border: '#93c5fd', angle: -Math.PI * 0.78, radiusX: 0.35, radiusY: 0.32, zOffset: 0.45, phase: 0.0 },
        { label: 'APPS', sub: 'Android · iOS', color: '#059669', bg: '#ecfdf5', border: '#6ee7b7', angle: -Math.PI * 0.22, radiusX: 0.35, radiusY: 0.31, zOffset: -0.35, phase: 0.2 },
        { label: 'WEB', sub: 'React · Node', color: '#0f172a', bg: '#f1f5f9', border: '#cbd5e1', angle: Math.PI * 0.14, radiusX: 0.37, radiusY: 0.33, zOffset: 0.55, phase: 0.42 },
        { label: 'AUTO', sub: 'Pipelines', color: '#d97706', bg: '#fffbeb', border: '#fcd34d', angle: Math.PI * 0.58, radiusX: 0.33, radiusY: 0.34, zOffset: -0.45, phase: 0.65 },
        { label: 'AI', sub: 'Agents · LLM', color: '#4f46e5', bg: '#eef2ff', border: '#a5b4fc', angle: Math.PI * 0.92, radiusX: 0.36, radiusY: 0.28, zOffset: 0.25, phase: 0.82 }
    ];

    const satAngles = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.7];

    let targetTiltX = 0;
    let targetTiltY = 0;
    let tiltX = 0;
    let tiltY = 0;

    stage.addEventListener('pointermove', (e) => {
        const rect = stage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetTiltX = nx * 24;
        targetTiltY = ny * 20;
    });

    stage.addEventListener('pointerleave', () => {
        targetTiltX = 0;
        targetTiltY = 0;
    });

    let t = 0;
    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number): void => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    };

    const cubicPoint = (p0: number, p1: number, p2: number, p3: number, u: number): number => {
        const inv = 1 - u;
        return inv * inv * inv * p0 + 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u * p3;
    };

    const render = (): void => {
        t += 0.008;
        tiltX += (targetTiltX - tiltX) * 0.08;
        tiltY += (targetTiltY - tiltY) * 0.08;

        ctx.clearRect(0, 0, width, height);

        const cx = width * 0.5 + tiltX * 0.2;
        const cy = height * 0.5 + tiltY * 0.2;

        // Subtle 3D orbital rings
        [0.24, 0.36, 0.46].forEach((factor, idx) => {
            ctx.save();
            ctx.translate(cx + tiltX * (0.1 + idx * 0.08), cy + tiltY * (0.1 + idx * 0.08));
            ctx.rotate(idx === 1 ? -0.18 : 0.14);
            ctx.scale(1, 0.78);
            ctx.beginPath();
            ctx.arc(0, 0, Math.min(width, height) * factor, 0, Math.PI * 2);
            ctx.strokeStyle = idx === 1 ? 'rgba(37, 99, 235, 0.12)' : 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = idx === 1 ? 1.2 : 1;
            ctx.setLineDash(idx === 0 ? [3, 6] : [5, 7]);
            ctx.stroke();
            ctx.restore();
        });

        // Compute 3D projected positions for the 5 domain nodes
        const projected = nodes.map((n) => {
            const floatA = n.angle + Math.sin(t * 0.8 + n.phase * Math.PI * 2) * 0.08;
            const depth = Math.sin(t * 0.65 + n.phase * 6) * 0.2 + n.zOffset;
            const persp = 1 + depth * 0.14;
            const x = cx + Math.cos(floatA) * width * n.radiusX * persp + tiltX * (0.9 + depth);
            const y = cy + Math.sin(floatA) * height * n.radiusY * persp + tiltY * (0.9 + depth);
            return { node: n, x, y, depth, persp };
        });

        // Ambient micro-nodes (satellites) wired softly to outer ring
        satAngles.forEach((baseA, idx) => {
            const a = baseA + t * (idx % 2 === 0 ? 0.16 : -0.13);
            const sx = cx + Math.cos(a) * width * 0.44 + tiltX * 0.45;
            const sy = cy + Math.sin(a) * height * 0.42 + tiltY * 0.45;
            const target = projected[idx % projected.length];

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(target.x, target.y);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = idx % 2 === 0 ? 'rgba(37, 99, 235, 0.35)' : 'rgba(5, 150, 105, 0.35)';
            ctx.fill();
        });

        // Inter-node mesh wires
        for (let i = 0; i < projected.length; i += 1) {
            const a = projected[i];
            const b = projected[(i + 1) % projected.length];
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Curved primary wires from central Hub to each domain node + traveling pulse
        projected.forEach(({ node, x, y }) => {
            const mx = (cx + x) * 0.5;
            const my = (cy + y) * 0.5;
            const bend = node.zOffset >= 0 ? -34 : 34;
            const c1x = mx + bend * 0.6;
            const c1y = my - bend * 0.4;
            const c2x = mx - bend * 0.2;
            const c2y = my + bend * 0.5;

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x, y);
            ctx.strokeStyle = 'rgba(37, 99, 235, 0.24)';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Traveling signal pulse (clean, non-neon dot)
            const u = (t * 0.35 + node.phase) % 1;
            const px = cubicPoint(cx, c1x, c2x, x, u);
            const py = cubicPoint(cy, c1y, c2y, y, u);

            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fillStyle = `${node.color}22`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fillStyle = node.color;
            ctx.fill();
        });

        // Draw crisp 3D domain node pills
        projected.sort((a, b) => a.depth - b.depth);
        projected.forEach(({ node, x, y, persp }) => {
            const pillW = Math.round(96 * Math.min(Math.max(persp, 0.9), 1.1));
            const pillH = Math.round(40 * Math.min(Math.max(persp, 0.9), 1.1));
            const rx = x - pillW / 2;
            const ry = y - pillH / 2;

            ctx.save();
            ctx.shadowColor = 'rgba(15, 23, 42, 0.09)';
            ctx.shadowBlur = 14;
            ctx.shadowOffsetY = 6;
            drawRoundedRect(rx, ry, pillW, pillH, 12);
            ctx.fillStyle = node.bg;
            ctx.fill();
            ctx.restore();

            drawRoundedRect(rx, ry, pillW, pillH, 12);
            ctx.strokeStyle = node.border;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Dot indicator
            ctx.beginPath();
            ctx.arc(rx + 12, ry + pillH / 2 - 5, 3, 0, Math.PI * 2);
            ctx.fillStyle = node.color;
            ctx.fill();

            // Label
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillStyle = node.color;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(node.label, rx + 20, ry + pillH / 2 - 5);

            // Subtext
            ctx.font = '500 9.5px "Inter", sans-serif';
            ctx.fillStyle = '#475569';
            ctx.fillText(node.sub, rx + 11, ry + pillH / 2 + 8);
        });

        window.requestAnimationFrame(render);
    };

    window.requestAnimationFrame(render);
}

/* ==========================================================================
   SUBTLE 3D TILT PHYSICS ON CARDS (DESKTOP POINTERS ONLY)
   ========================================================================== */
function initTiltCards(): void {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;

    const cards = document.querySelectorAll<HTMLElement>('.tilt-card');
    cards.forEach((card) => {
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            const rotateY = (px - 0.5) * 6;
            const rotateX = (0.5 - py) * 5;
            card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
        });

        card.addEventListener('pointerleave', () => {
            card.style.transform = '';
        });
    });
}

/* ==========================================================================
   SMART CONTACT DOMAIN CHIPS
   ========================================================================== */
function initInquiryChips(): void {
    const container = document.getElementById('inquiryChips');
    const subjectInput = document.getElementById('subject') as HTMLInputElement | null;
    if (!container || !subjectInput) return;

    const selected = new Set<string>();
    const chips = container.querySelectorAll<HTMLButtonElement>('.inquiry-chip');

    chips.forEach((chip) => {
        chip.addEventListener('click', () => {
            const val = chip.dataset.value ?? '';
            if (!val) return;
            if (selected.has(val)) {
                selected.delete(val);
                chip.classList.remove('is-selected');
            } else {
                selected.add(val);
                chip.classList.add('is-selected');
            }
            subjectInput.value = Array.from(selected).join(' + ');
        });
    });
}

function initNavbar(): void {
    const navbar = document.querySelector<HTMLElement>('.navbar');
    const burger = document.querySelector<HTMLElement>('.burger');
    const navLinks = document.querySelector<HTMLElement>('.nav-links');
    const navItems = document.querySelectorAll<HTMLLIElement>('.nav-links li');
    const navAnchors = document.querySelectorAll<HTMLAnchorElement>('.nav-links a[href^="#"]');

    if (navbar) {
        const handleScroll = (): void => {
            navbar.classList.toggle('is-scrolled', window.scrollY > 36);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
    }

    if (burger && navLinks) {
        const closeMenu = (): void => {
            navLinks.classList.remove('nav-active');
            burger.classList.remove('toggle');
            burger.setAttribute('aria-expanded', 'false');
            navItems.forEach((item) => {
                item.style.animation = '';
            });
        };

        burger.setAttribute('aria-expanded', 'false');
        burger.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('nav-active');
            burger.classList.toggle('toggle', isOpen);
            burger.setAttribute('aria-expanded', String(isOpen));

            navItems.forEach((item, index) => {
                item.style.animation = isOpen
                    ? `navLinkFade 0.35s ease forwards ${index / 12 + 0.06}s`
                    : '';
            });
        });

        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                if (navLinks.classList.contains('nav-active')) {
                    closeMenu();
                }
            });
        });
    }

    if (navAnchors.length > 0) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = entry.target.getAttribute('id');
                    if (!id) return;
                    navAnchors.forEach((anchor) => {
                        anchor.classList.toggle('active', anchor.getAttribute('href') === `#${id}`);
                    });
                });
            },
            { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
        );

        navAnchors.forEach((anchor) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') return;
            const section = document.querySelector<HTMLElement>(targetId);
            if (section) sectionObserver.observe(section);
        });
    }
}

function initSmoothScroll(): void {
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (event) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector<HTMLElement>(href);
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function initScrollReveals(): void {
    const targets = document.querySelectorAll<HTMLElement>(
        '.eco-card, .pipeline-step, .service-card, .contact-card, .section-header, .metrics-inner'
    );

    if (targets.length === 0) return;

    if (!('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('fade-in'));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach((el) => {
        el.classList.add('reveal-on-scroll');
        observer.observe(el);
    });
}

function initBackToTop(): void {
    const btn = document.getElementById('backToTop');
    if (!btn) return;

    const toggleVisibility = (): void => {
        btn.classList.toggle('is-visible', window.scrollY > 320);
    };

    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

function initContactForm(): void {
    const form = document.querySelector<HTMLFormElement>('.contact-form');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nameInput = document.getElementById('name') as HTMLInputElement | null;
        const emailInput = document.getElementById('email') as HTMLInputElement | null;
        const subjectInput = document.getElementById('subject') as HTMLInputElement | null;
        const messageInput = document.getElementById('message') as HTMLTextAreaElement | null;

        const name = nameInput?.value.trim() ?? '';
        const email = emailInput?.value.trim() ?? '';
        const subject = subjectInput?.value.trim() ?? '';
        const message = messageInput?.value.trim() ?? '';

        if (!name || !email || !message) {
            showFormToast(form, 'Please fill in your name, email, and message.', 'error');
            return;
        }

        if (!isValidEmail(email)) {
            showFormToast(form, 'Please enter a valid email address.', 'error');
            return;
        }

        const submitBtn = form.querySelector<HTMLButtonElement>('.submit-btn');
        const originalBtnHTML = submitBtn?.innerHTML ?? '';
        if (submitBtn) {
            submitBtn.innerHTML = 'Sending... <i class="fas fa-spinner fa-spin"></i>';
            submitBtn.disabled = true;
        }

        const msgData: ContactMessage = {
            id: Date.now().toString(),
            name,
            email,
            subject: subject || 'Not specified',
            message,
            timestamp: Date.now(),
            read: false
        };

        try {
            const isEmailJSConfigured =
                typeof window.emailjs !== 'undefined' &&
                EMAILJS_SERVICE_ID !== 'YOUR_SERVICE_ID' &&
                EMAILJS_TEMPLATE_ID !== 'YOUR_TEMPLATE_ID';

            if (isEmailJSConfigured && window.emailjs) {
                await window.emailjs.send(
                    EMAILJS_SERVICE_ID,
                    EMAILJS_TEMPLATE_ID,
                    {
                        from_name: name,
                        from_email: email,
                        project_type: msgData.subject,
                        message,
                        to_name: 'Milan Togadiya'
                    },
                    EMAILJS_PUBLIC_KEY
                );
            }

            saveMessageLocally(msgData);
            form.reset();
            document.querySelectorAll('.inquiry-chip.is-selected').forEach((chip) => {
                chip.classList.remove('is-selected');
            });
            showFormToast(form, "Thanks for reaching out! I'll reply soon.", 'success');
        } catch (error) {
            console.error('[Portfolio] Form submission error:', error);
            saveMessageLocally(msgData);
            showFormToast(form, 'Message saved! I will get back to you shortly.', 'success');
        } finally {
            if (submitBtn) {
                submitBtn.innerHTML = originalBtnHTML;
                submitBtn.disabled = false;
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('currentYear');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    initNavbar();
    initSmoothScroll();
    initScrollReveals();
    initBackToTop();
    initContactForm();
    initInquiryChips();
    initWireCanvas();
    initTiltCards();
});
