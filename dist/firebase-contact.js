const firebaseConfig = {
    apiKey: 'AIzaSyDnkXQ5v47iiABI8mVxyO1XRZoBHvhRITQ',
    authDomain: 'portfolio-c8f33.firebaseapp.com',
    projectId: 'portfolio-c8f33',
    storageBucket: 'portfolio-c8f33.firebasestorage.app',
    messagingSenderId: '723187942501',
    appId: '1:723187942501:web:0b93a234ef542bd748728c',
    measurementId: 'G-5RDZXNM0XH'
};
let db = null;
try {
    if (window.firebase) {
        if (!window.firebase.apps.length) {
            window.firebase.initializeApp(firebaseConfig);
        }
        db = window.firebase.firestore();
        console.log('[Firebase] Initialized successfully');
    }
}
catch (error) {
    console.error('[Firebase] Init error:', error);
}
function saveMessageToFirebase(msgData) {
    if (!db) {
        console.warn('[Firebase] Firestore not initialized');
        return Promise.resolve();
    }
    return db
        .collection('messages')
        .doc(msgData.id)
        .set(msgData)
        .then(() => {
        console.log('[Firebase] Message saved:', msgData.name, '|', msgData.email);
    })
        .catch((err) => {
        console.error('[Firebase] Save error:', err);
    });
}
document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.querySelector('.contact-form');
    if (!contactForm)
        return;
    contactForm.addEventListener('submit', () => {
        const nameEl = document.getElementById('name');
        const emailEl = document.getElementById('email');
        const subjectEl = document.getElementById('subject');
        const messageEl = document.getElementById('message');
        const name = nameEl?.value.trim() ?? '';
        const email = emailEl?.value.trim() ?? '';
        const subject = subjectEl?.value.trim() ?? '';
        const message = messageEl?.value.trim() ?? '';
        if (!name || !email || !message)
            return;
        const msgData = {
            id: Date.now().toString(),
            name,
            email,
            subject: subject || 'Not specified',
            message,
            timestamp: Date.now(),
            read: false
        };
        void saveMessageToFirebase(msgData);
    });
});
export {};
