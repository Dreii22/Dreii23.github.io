/**
 * Client-Side Database Manager using IndexedDB
 * Provides SQLite-like interface for browser storage
 */
class DatabaseManager {
    constructor() {
        this.dbName = 'ScholarshipDB';
        this.version = 1;
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Users table
                if (!db.objectStoreNames.contains('users')) {
                    const userStore = db.createObjectStore('users', { keyPath: 'user_id', autoIncrement: true });
                    userStore.createIndex('username', 'username', { unique: true });
                    userStore.createIndex('role', 'role');
                }

                // Scholarships table
                if (!db.objectStoreNames.contains('scholarships')) {
                    const scholarshipStore = db.createObjectStore('scholarships', { keyPath: 'scholarship_id', autoIncrement: true });
                    scholarshipStore.createIndex('status', 'status');
                }

                // Applications table
                if (!db.objectStoreNames.contains('applications')) {
                    const appStore = db.createObjectStore('applications', { keyPath: 'application_id', autoIncrement: true });
                    appStore.createIndex('student_id', 'student_id');
                    appStore.createIndex('scholarship_id', 'scholarship_id');
                    appStore.createIndex('status', 'status');
                }

                // Documents table
                if (!db.objectStoreNames.contains('documents')) {
                    const docStore = db.createObjectStore('documents', { keyPath: 'document_id', autoIncrement: true });
                    docStore.createIndex('student_id', 'student_id');
                    docStore.createIndex('status', 'status');
                }

                // Initialize default admin user
                const userStore = event.target.transaction.objectStore('users');
                const adminUser = {
                    username: 'admin',
                    password_hash: this.hashPassword('123'),
                    first_name: 'Admin',
                    last_name: 'User',
                    role: 'admin',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                userStore.add(adminUser);
            };
        });
    }

    hashPassword(password) {
        // Simple hash for demo (in production, use proper hashing)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    }

    verifyPassword(password, hash) {
        return this.hashPassword(password) === hash;
    }

    // ========== USER CRUD ==========
    async createUser(data) {
        const tx = this.db.transaction('users', 'readwrite');
        const store = tx.objectStore('users');
        
        // Check if username exists
        const existing = await this.getUser(null, data.username);
        if (existing) {
            throw new Error('Username already exists');
        }

        const user = {
            username: data.username,
            password_hash: this.hashPassword(data.password),
            first_name: data.first_name,
            last_name: data.last_name,
            email: data.email || null,
            birthdate: data.birthdate || null,
            role: data.role || 'student',
            program: data.program || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(user);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getUser(userId = null, username = null, role = null) {
        const tx = this.db.transaction('users', 'readonly');
        const store = tx.objectStore('users');

        return new Promise((resolve, reject) => {
            if (userId) {
                const request = store.get(userId);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            } else if (username) {
                const index = store.index('username');
                const request = index.get(username);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            } else if (role) {
                const index = store.index('role');
                const request = index.getAll(role);
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            }
        });
    }

    async verifyUser(username, password) {
        const user = await this.getUser(null, username);
        if (!user) return null;
        if (this.verifyPassword(password, user.password_hash)) {
            const { password_hash, ...userWithoutPassword } = user;
            return userWithoutPassword;
        }
        return null;
    }

    async updateUser(userId, updates) {
        const tx = this.db.transaction('users', 'readwrite');
        const store = tx.objectStore('users');

        return new Promise((resolve, reject) => {
            const request = store.get(userId);
            request.onsuccess = () => {
                const user = request.result;
                if (!user) {
                    reject(new Error('User not found'));
                    return;
                }

                Object.assign(user, updates);
                if (updates.password) {
                    user.password_hash = this.hashPassword(updates.password);
                    delete user.password;
                }
                user.updated_at = new Date().toISOString();

                const updateRequest = store.put(user);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteUser(userId) {
        const tx = this.db.transaction(['users', 'applications', 'documents'], 'readwrite');
        const userStore = tx.objectStore('users');
        const appStore = tx.objectStore('applications');
        const docStore = tx.objectStore('documents');

        // Delete related applications and documents
        const appIndex = appStore.index('student_id');
        const appRequest = appIndex.getAll(userId);
        appRequest.onsuccess = () => {
            appRequest.result.forEach(app => appStore.delete(app.application_id));
        };

        const docIndex = docStore.index('student_id');
        const docRequest = docIndex.getAll(userId);
        docRequest.onsuccess = () => {
            docRequest.result.forEach(doc => docStore.delete(doc.document_id));
        };

        return new Promise((resolve, reject) => {
            const request = userStore.delete(userId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // ========== SCHOLARSHIP CRUD ==========
    async createScholarship(data) {
        const tx = this.db.transaction('scholarships', 'readwrite');
        const store = tx.objectStore('scholarships');

        const scholarship = {
            name: data.name,
            description: data.description || null,
            deadline: data.deadline || null,
            status: data.status || 'active',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(scholarship);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getScholarship(scholarshipId = null, status = null) {
        const tx = this.db.transaction('scholarships', 'readonly');
        const store = tx.objectStore('scholarships');

        return new Promise((resolve, reject) => {
            if (scholarshipId) {
                const request = store.get(scholarshipId);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            } else if (status) {
                const index = store.index('status');
                const request = index.getAll(status);
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            }
        });
    }

    async updateScholarship(scholarshipId, updates) {
        const tx = this.db.transaction('scholarships', 'readwrite');
        const store = tx.objectStore('scholarships');

        return new Promise((resolve, reject) => {
            const request = store.get(scholarshipId);
            request.onsuccess = () => {
                const scholarship = request.result;
                if (!scholarship) {
                    reject(new Error('Scholarship not found'));
                    return;
                }

                Object.assign(scholarship, updates);
                scholarship.updated_at = new Date().toISOString();

                const updateRequest = store.put(scholarship);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteScholarship(scholarshipId) {
        const tx = this.db.transaction(['scholarships', 'applications'], 'readwrite');
        const scholarshipStore = tx.objectStore('scholarships');
        const appStore = tx.objectStore('applications');

        // Delete related applications
        const appIndex = appStore.index('scholarship_id');
        const appRequest = appIndex.getAll(scholarshipId);
        appRequest.onsuccess = () => {
            appRequest.result.forEach(app => appStore.delete(app.application_id));
        };

        return new Promise((resolve, reject) => {
            const request = scholarshipStore.delete(scholarshipId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // ========== APPLICATION CRUD ==========
    async createApplication(data) {
        const tx = this.db.transaction('applications', 'readwrite');
        const store = tx.objectStore('applications');

        // Check for duplicate
        const existing = await this.getApplication(null, data.student_id, data.scholarship_id);
        if (existing && existing.length > 0) {
            throw new Error('Application already exists');
        }

        const application = {
            student_id: data.student_id,
            scholarship_id: data.scholarship_id,
            program: data.program,
            date_applied: new Date().toISOString().split('T')[0],
            status: 'pending',
            notes: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(application);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getApplication(applicationId = null, studentId = null, scholarshipId = null, status = null) {
        const tx = this.db.transaction(['applications', 'users', 'scholarships'], 'readonly');
        const appStore = tx.objectStore('applications');
        const userStore = tx.objectStore('users');
        const scholarshipStore = tx.objectStore('scholarships');

        return new Promise(async (resolve, reject) => {
            try {
                let apps = [];

                if (applicationId) {
                    const app = await new Promise((res, rej) => {
                        const req = appStore.get(applicationId);
                        req.onsuccess = () => res(req.result);
                        req.onerror = () => rej(req.error);
                    });
                    if (app) apps = [app];
                } else {
                    let allApps = await new Promise((res, rej) => {
                        const req = appStore.getAll();
                        req.onsuccess = () => res(req.result || []);
                        req.onerror = () => rej(req.error);
                    });

                    if (studentId) {
                        const index = appStore.index('student_id');
                        allApps = await new Promise((res, rej) => {
                            const req = index.getAll(studentId);
                            req.onsuccess = () => res(req.result || []);
                            req.onerror = () => rej(req.error);
                        });
                    }
                    if (scholarshipId) {
                        const index = appStore.index('scholarship_id');
                        allApps = allApps.filter(app => app.scholarship_id === scholarshipId);
                    }
                    if (status) {
                        const index = appStore.index('status');
                        allApps = allApps.filter(app => app.status === status);
                    }
                    apps = allApps;
                }

                // Join with users and scholarships
                const result = await Promise.all(apps.map(async (app) => {
                    const user = await new Promise((res, rej) => {
                        const req = userStore.get(app.student_id);
                        req.onsuccess = () => res(req.result);
                        req.onerror = () => rej(req.error);
                    });
                    const scholarship = await new Promise((res, rej) => {
                        const req = scholarshipStore.get(app.scholarship_id);
                        req.onsuccess = () => res(req.result);
                        req.onerror = () => rej(req.error);
                    });

                    return {
                        ...app,
                        student_name: user ? `${user.first_name} ${user.last_name}` : null,
                        scholarship_name: scholarship ? scholarship.name : null
                    };
                }));

                resolve(applicationId ? result[0] : result);
            } catch (error) {
                reject(error);
            }
        });
    }

    async updateApplication(applicationId, updates) {
        const tx = this.db.transaction('applications', 'readwrite');
        const store = tx.objectStore('applications');

        return new Promise((resolve, reject) => {
            const request = store.get(applicationId);
            request.onsuccess = () => {
                const application = request.result;
                if (!application) {
                    reject(new Error('Application not found'));
                    return;
                }

                Object.assign(application, updates);
                application.updated_at = new Date().toISOString();

                const updateRequest = store.put(application);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteApplication(applicationId) {
        const tx = this.db.transaction('applications', 'readwrite');
        const store = tx.objectStore('applications');

        return new Promise((resolve, reject) => {
            const request = store.delete(applicationId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // ========== DOCUMENT CRUD ==========
    async createDocument(data) {
        const tx = this.db.transaction('documents', 'readwrite');
        const store = tx.objectStore('documents');

        const document = {
            student_id: data.student_id,
            document_type: data.document_type,
            file_name: data.file_name,
            file_path: data.file_path || null,
            file_size: data.file_size || null,
            status: 'pending',
            uploaded_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(document);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getDocument(documentId = null, studentId = null, status = null) {
        const tx = this.db.transaction('documents', 'readonly');
        const store = tx.objectStore('documents');

        return new Promise((resolve, reject) => {
            if (documentId) {
                const request = store.get(documentId);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            } else if (studentId) {
                const index = store.index('student_id');
                const request = index.getAll(studentId);
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } else if (status) {
                const index = store.index('status');
                const request = index.getAll(status);
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            }
        });
    }

    async updateDocument(documentId, updates) {
        const tx = this.db.transaction('documents', 'readwrite');
        const store = tx.objectStore('documents');

        return new Promise((resolve, reject) => {
            const request = store.get(documentId);
            request.onsuccess = () => {
                const document = request.result;
                if (!document) {
                    reject(new Error('Document not found'));
                    return;
                }

                Object.assign(document, updates);

                const updateRequest = store.put(document);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteDocument(documentId) {
        const tx = this.db.transaction('documents', 'readwrite');
        const store = tx.objectStore('documents');

        return new Promise((resolve, reject) => {
            const request = store.delete(documentId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // ========== EXPORT/IMPORT ==========
    async exportData() {
        const users = await this.getUser();
        const scholarships = await this.getScholarship();
        const applications = await this.getApplication();
        const documents = await this.getDocument();

        return {
            users,
            scholarships,
            applications,
            documents,
            metadata: {
                last_sync: new Date().toISOString(),
                version: '1.0'
            }
        };
    }
}

// Global instance
window.dbManager = new DatabaseManager();
window.dbManager.init().catch(console.error);

