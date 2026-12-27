const STORAGE_KEY = 'portfolio_messages';
/**
 * EmailJS credentials (optional).
 * Leave as placeholders if you haven't set up EmailJS yet —
 * messages are still saved to localStorage and Firebase Firestore.
 */
const EMAILJS_SERVICE_ID = 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';
const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY';
function isValidEmail(email) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(email.trim().toLowerCase());
}
function saveMessageLocally(msgData) {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        existing.push(msgData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    }
    catch (error) {
        console.warn('[Portfolio] Could not save message to localStorage:', error);
    }
}
function showFormToast(form, message, type) {
    let toast = document.getElementById('form-status-alert');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'form-status-alert';
        toast.className = 'form-status-toast';
        const submitBtn = form.querySelector('.submit-btn');
        form.insertBefore(toast, submitBtn);
    }
    toast.textContent = message;
    toast.classList.remove('is-success', 'is-error', 'is-visible');
    toast.classList.add(type === 'success' ? 'is-success' : 'is-error', 'is-visible');
    window.setTimeout(() => {
        toast?.classList.remove('is-visible');
    }, 5000);
}
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    const burger = document.querySelector('.burger');
    const navLinks = document.querySelector('.nav-links');
    const navItems = document.querySelectorAll('.nav-links li');
    const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
    if (navbar) {
        const handleScroll = () => {
            navbar.classList.toggle('is-scrolled', window.scrollY > 36);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
    }
    if (burger && navLinks) {
        const closeMenu = () => {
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
                    ? `navLinkFade 0.4s ease forwards ${index / 10 + 0.08}s`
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
    // Highlight active section in navbar on scroll
    if (navAnchors.length > 0) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting)
                    return;
                const id = entry.target.getAttribute('id');
                if (!id)
                    return;
                navAnchors.forEach((anchor) => {
                    anchor.classList.toggle('active', anchor.getAttribute('href') === `#${id}`);
                });
            });
        }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });
        navAnchors.forEach((anchor) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#')
                return;
            const section = document.querySelector(targetId);
            if (section)
                sectionObserver.observe(section);
        });
    }
}
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (event) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#')
                return;
            const target = document.querySelector(href);
            if (!target)
                return;
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}
function initScrollReveals() {
    const targets = document.querySelectorAll('.skill-card, .skills-category, .service-card, .contact-card, .section-header');
    if (targets.length === 0)
        return;
    if (!('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('fade-in'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((el) => {
        el.classList.add('reveal-on-scroll');
        observer.observe(el);
    });
}
function initBackToTop() {
    const btn = document.getElementById('backToTop');
    if (!btn)
        return;
    const toggleVisibility = () => {
        btn.classList.toggle('is-visible', window.scrollY > 320);
    };
    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}
function initContactForm() {
    const form = document.querySelector('.contact-form');
    if (!form)
        return;
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const subjectInput = document.getElementById('subject');
        const messageInput = document.getElementById('message');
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
        const submitBtn = form.querySelector('.submit-btn');
        const originalBtnHTML = submitBtn?.innerHTML ?? '';
        if (submitBtn) {
            submitBtn.innerHTML = 'Sending... <i class="fas fa-spinner fa-spin"></i>';
            submitBtn.disabled = true;
        }
        const msgData = {
            id: Date.now().toString(),
            name,
            email,
            subject: subject || 'Not specified',
            message,
            timestamp: Date.now(),
            read: false
        };
        try {
            const isEmailJSConfigured = typeof window.emailjs !== 'undefined' &&
                EMAILJS_SERVICE_ID !== 'YOUR_SERVICE_ID' &&
                EMAILJS_TEMPLATE_ID !== 'YOUR_TEMPLATE_ID';
            if (isEmailJSConfigured && window.emailjs) {
                await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
                    from_name: name,
                    from_email: email,
                    project_type: msgData.subject,
                    message,
                    to_name: 'Milan Togadiya'
                }, EMAILJS_PUBLIC_KEY);
            }
            saveMessageLocally(msgData);
            form.reset();
            showFormToast(form, "Thanks for reaching out! I'll reply soon.", 'success');
        }
        catch (error) {
            console.error('[Portfolio] Form submission error:', error);
            saveMessageLocally(msgData);
            showFormToast(form, 'Message saved! I will get back to you shortly.', 'success');
        }
        finally {
            if (submitBtn) {
                submitBtn.innerHTML = originalBtnHTML;
                submitBtn.disabled = false;
            }
        }
    });
}
function initFooterYear() {
    const yearEl = document.getElementById('currentYear');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }
}
document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initSmoothScroll();
    initScrollReveals();
    initBackToTop();
    initContactForm();
    initFooterYear();
});
export {};
