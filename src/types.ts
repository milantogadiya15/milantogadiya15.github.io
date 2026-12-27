export type ProjectStatus = 'published' | 'development';

export interface Project {
    id: string;
    title: string;
    type: string;
    platform?: string;
    engine?: string;
    status: ProjectStatus;
    categories: string[];
    description: string;
    image?: string;
    video?: string;
    tags: string[];
    order?: number;
    playStoreUrl?: string;
    appStoreUrl?: string;
}

export interface ProjectsData {
    projects: Project[];
}

export interface LoadProjectsOptions {
    containerId?: string;
    limit?: number;
    isProjectsPage?: boolean;
    filterBtns?: string;
    noResultsId?: string;
    countId?: string;
}

export interface ContactMessage {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    timestamp: number;
    read: boolean;
}

export type ToastType = 'success' | 'error';

export interface EmailJSClient {
    send: (
        serviceId: string,
        templateId: string,
        params: Record<string, string>,
        publicKey: string
    ) => Promise<unknown>;
}

export interface FirebaseFirestoreDocSnapshot {
    id: string;
    data: () => Project;
}

export interface FirebaseFirestoreQuerySnapshot {
    empty: boolean;
    docs: FirebaseFirestoreDocSnapshot[];
}

export interface FirebaseFirestoreCollection {
    doc: (id: string) => {
        set: (data: ContactMessage) => Promise<void>;
    };
    get: () => Promise<FirebaseFirestoreQuerySnapshot>;
}

export interface FirebaseFirestoreInstance {
    collection: (name: string) => FirebaseFirestoreCollection;
}

export interface FirebaseAppNamespace {
    apps: unknown[];
    initializeApp: (config: Record<string, string>) => unknown;
    firestore: () => FirebaseFirestoreInstance;
}

declare global {
    interface Window {
        loadProjects?: (opts?: LoadProjectsOptions) => Promise<void>;
        emailjs?: EmailJSClient;
        firebase?: FirebaseAppNamespace;
    }
}
