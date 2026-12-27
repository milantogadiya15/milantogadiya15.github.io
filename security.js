'use strict';

// =============================================
// Basic Content Protection (Mobile-Safe)
// Removed the outerWidth/outerHeight DevTools check because
// mobile address bars, toolbars, and on-screen keyboards
// trigger false-positive "Access Denied" screens.
// =============================================
(function () {
    const isEditable = (el) => {
        if (!el) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    document.addEventListener('contextmenu', function (e) {
        if (isEditable(e.target)) return;
        e.preventDefault();
    });

    document.addEventListener('dragstart', function (e) {
        if (e.target && e.target.tagName === 'IMG') {
            e.preventDefault();
        }
    });

    document.addEventListener('keydown', function (e) {
        const key = (e.key || '').toLowerCase();
        if (e.key === 'F12') {
            e.preventDefault();
            return false;
        }
        if (e.ctrlKey && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) {
            e.preventDefault();
            return false;
        }
        if (e.ctrlKey && (key === 'u' || key === 's')) {
            e.preventDefault();
            return false;
        }
    });
})();
