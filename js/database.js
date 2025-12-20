/**
 * Client-Side Database Manager using IndexedDB
 * Provides SQLite-like interface for browser storage
 */
class DatabaseManager {
    constructor() {
        this.dbName = 'ScholarshipDB';
        this.version = 2; // Incremented to force schema update
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = async () => {
                this.db = request.result;
                console.log('Database opened successfully, version:', this.db.version);
                console.log('Available object stores:', Array.from(this.db.objectStoreNames));
                // Wait a bit to ensure database is fully ready
                await new Promise(resolve => setTimeout(resolve, 50));
                // Initialize sample data if needed (only on first load)
                try {
                    await this.initializeSampleData();
                } catch (error) {
                    console.log('Sample data initialization error (non-critical):', error);
                }
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                console.log('Database upgrade needed, current version:', event.oldVersion, 'new version:', event.newVersion);
                const db = event.target.result;

                // Users table
                if (!db.objectStoreNames.contains('users')) {
                    console.log('Creating users object store');
                    const userStore = db.createObjectStore('users', { keyPath: 'user_id', autoIncrement: true });
                    userStore.createIndex('username', 'username', { unique: true });
                    userStore.createIndex('role', 'role');
                }

                // Scholarships table
                if (!db.objectStoreNames.contains('scholarships')) {
                    console.log('Creating scholarships object store');
                    const scholarshipStore = db.createObjectStore('scholarships', { keyPath: 'scholarship_id', autoIncrement: true });
                    scholarshipStore.createIndex('status', 'status');
                }

                // Applications table
                if (!db.objectStoreNames.contains('applications')) {
                    console.log('Creating applications object store');
                    const appStore = db.createObjectStore('applications', { keyPath: 'application_id', autoIncrement: true });
                    appStore.createIndex('student_id', 'student_id');
                    appStore.createIndex('scholarship_id', 'scholarship_id');
                    appStore.createIndex('status', 'status');
                }

                // Documents table
                if (!db.objectStoreNames.contains('documents')) {
                    console.log('Creating documents object store');
                    const docStore = db.createObjectStore('documents', { keyPath: 'document_id', autoIncrement: true });
                    docStore.createIndex('student_id', 'student_id');
                    docStore.createIndex('status', 'status');
                }

                // Requirements table
                if (!db.objectStoreNames.contains('requirements')) {
                    console.log('Creating requirements object store');
                    const reqStore = db.createObjectStore('requirements', { keyPath: 'requirement_id', autoIncrement: true });
                    reqStore.createIndex('scholarship_id', 'scholarship_id');
                }

                // Application Requirements table
                if (!db.objectStoreNames.contains('application_requirements')) {
                    console.log('Creating application_requirements object store');
                    const appReqStore = db.createObjectStore('application_requirements', { keyPath: 'app_requirement_id', autoIncrement: true });
                    appReqStore.createIndex('application_id', 'application_id');
                    appReqStore.createIndex('requirement_id', 'requirement_id');
                }

                console.log('Database object stores:', Array.from(db.objectStoreNames));
            };
        });
    }

    async initializeSampleData() {
        if (!this.db) {
            // Wait a bit for database to be ready
            await new Promise(resolve => setTimeout(resolve, 100));
            if (!this.db) return;
        }

        // Check and create admin user if needed
        try {
            const admin = await this.getUser(null, 'admin');
            if (!admin) {
                const adminUser = {
                    username: 'admin',
                    password_hash: this.hashPassword('123'),
                    first_name: 'Admin',
                    last_name: 'User',
                    role: 'admin',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                // Use createUser method which handles transactions properly
                try {
                    await this.createUser(adminUser);
                } catch (e) {
                    // Ignore if already exists
                }
            }
        } catch (error) {
            // Ignore errors - admin might already exist
            console.log('Admin user check:', error.message || 'Already exists');
        }

        // Check and create sample scholarships if needed
        try {
            const scholarships = await this.getScholarship();
            if (scholarships.length === 0) {
                const sampleScholarships = [
                    {
                        name: 'Mayor Liza Scholarship',
                        description: 'For students with good grades in Balayan.',
                        deadline: '2026-01-15',
                        status: 'active',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    },
                    {
                        name: 'Gov. Vilma Scholarship',
                        description: 'For students with high grades in Batangas.',
                        deadline: '2026-02-10',
                        status: 'active',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    },
                    {
                        name: 'Athlete Scholarship',
                        description: 'For outstanding athletic students.',
                        deadline: '2026-03-12',
                        status: 'active',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    }
                ];
                for (const sch of sampleScholarships) {
                    try {
                        await this.createScholarship(sch);
                    } catch (e) {
                        // Ignore if exists
                    }
                }
            }
        } catch (error) {
            // Ignore errors
            console.log('Scholarship initialization:', error.message || 'Already exists');
        }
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
        // Check if username exists first (before creating transaction)
        const existing = await this.getUser(null, data.username);
        if (existing) {
            throw new Error('Username already exists');
        }

        // Now create the user in a new transaction
        const tx = this.db.transaction('users', 'readwrite');
        const store = tx.objectStore('users');

        const user = {
            username: data.username,
            password_hash: data.password_hash || this.hashPassword(data.password || ''),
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
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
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

        return new Promise((resolve, reject) => {
            // Delete related applications
            const appIndex = appStore.index('student_id');
            const appRequest = appIndex.getAll(userId);
            appRequest.onsuccess = () => {
                appRequest.result.forEach(app => {
                    try {
                        appStore.delete(app.application_id);
                    } catch (e) {
                        // Ignore if already deleted
                    }
                });
            };
            appRequest.onerror = () => {}; // Continue even if index fails

            // Delete related documents
            const docIndex = docStore.index('student_id');
            const docRequest = docIndex.getAll(userId);
            docRequest.onsuccess = () => {
                docRequest.result.forEach(doc => {
                    try {
                        docStore.delete(doc.document_id);
                    } catch (e) {
                        // Ignore if already deleted
                    }
                });
            };
            docRequest.onerror = () => {}; // Continue even if index fails

            // Delete user
            const request = userStore.delete(userId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
            
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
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
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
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

        return new Promise((resolve, reject) => {
            // Delete related applications
            const appIndex = appStore.index('scholarship_id');
            const appRequest = appIndex.getAll(scholarshipId);
            appRequest.onsuccess = () => {
                appRequest.result.forEach(app => {
                    try {
                        appStore.delete(app.application_id);
                    } catch (e) {
                        // Ignore if already deleted
                    }
                });
            };
            appRequest.onerror = () => {}; // Continue even if index fails

            // Delete scholarship
            const request = scholarshipStore.delete(scholarshipId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
            
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
        });
    }

    // ========== APPLICATION CRUD ==========
    async createApplication(data) {
        // Check for duplicate first (before creating transaction)
        const existing = await this.getApplication(null, data.student_id, data.scholarship_id);
        if (existing && existing.length > 0) {
            throw new Error('Application already exists');
        }

        // Now create the application in a new transaction
        const tx = this.db.transaction('applications', 'readwrite');
        const store = tx.objectStore('applications');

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
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
        });
    }

    async getApplication(applicationId = null, studentId = null, scholarshipId = null, status = null) {
        // First, get applications
        const appTx = this.db.transaction('applications', 'readonly');
        const appStore = appTx.objectStore('applications');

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
                allApps = allApps.filter(app => app.scholarship_id === scholarshipId);
            }
            if (status) {
                allApps = allApps.filter(app => app.status === status);
            }
            apps = allApps;
        }

        // Now join with users and scholarships in separate transactions
        const result = await Promise.all(apps.map(async (app) => {
            // Get user
            const userTx = this.db.transaction('users', 'readonly');
            const userStore = userTx.objectStore('users');
            const user = await new Promise((res, rej) => {
                const req = userStore.get(app.student_id);
                req.onsuccess = () => res(req.result);
                req.onerror = () => rej(req.error);
            });

            // Get scholarship
            const schTx = this.db.transaction('scholarships', 'readonly');
            const schStore = schTx.objectStore('scholarships');
            const scholarship = await new Promise((res, rej) => {
                const req = schStore.get(app.scholarship_id);
                req.onsuccess = () => res(req.result);
                req.onerror = () => rej(req.error);
            });

            return {
                ...app,
                student_name: user ? `${user.first_name} ${user.last_name}` : null,
                scholarship_name: scholarship ? scholarship.name : null
            };
        }));

        return applicationId ? result[0] : result;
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
        console.log('DB: getDocument called with documentId:', documentId, 'studentId:', studentId, 'status:', status);
        const tx = this.db.transaction('documents', 'readonly');
        const store = tx.objectStore('documents');

        return new Promise((resolve, reject) => {
            if (documentId) {
                const request = store.get(documentId);
                request.onsuccess = () => {
                    console.log('DB: Got document by ID:', request.result);
                    resolve(request.result || null);
                };
                request.onerror = () => reject(request.error);
            } else if (studentId) {
                const index = store.index('student_id');
                const request = index.getAll(studentId);
                request.onsuccess = () => {
                    console.log('DB: Got documents by student ID:', request.result);
                    resolve(request.result || []);
                };
                request.onerror = () => reject(request.error);
            } else if (status) {
                const index = store.index('status');
                const request = index.getAll(status);
                request.onsuccess = () => {
                    console.log('DB: Got documents by status:', request.result);
                    resolve(request.result || []);
                };
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => {
                    console.log('DB: Got all documents:', request.result);
                    resolve(request.result || []);
                };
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

    // ========== REQUIREMENT CRUD ==========
    async createRequirement(data) {
        const tx = this.db.transaction('requirements', 'readwrite');
        const store = tx.objectStore('requirements');

        const requirement = {
            scholarship_id: data.scholarship_id,
            name: data.name,
            description: data.description || null,
            required: data.required !== false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(requirement);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getRequirement(requirementId = null, scholarshipId = null) {
        const tx = this.db.transaction('requirements', 'readonly');
        const store = tx.objectStore('requirements');

        return new Promise((resolve, reject) => {
            if (requirementId) {
                const request = store.get(requirementId);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            } else if (scholarshipId) {
                const index = store.index('scholarship_id');
                const request = index.getAll(scholarshipId);
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            }
        });
    }

    async updateRequirement(requirementId, updates) {
        const tx = this.db.transaction('requirements', 'readwrite');
        const store = tx.objectStore('requirements');

        return new Promise((resolve, reject) => {
            const request = store.get(requirementId);
            request.onsuccess = () => {
                const requirement = request.result;
                if (!requirement) {
                    reject(new Error('Requirement not found'));
                    return;
                }

                Object.assign(requirement, updates);
                requirement.updated_at = new Date().toISOString();

                const updateRequest = store.put(requirement);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteRequirement(requirementId) {
        const tx = this.db.transaction(['requirements', 'application_requirements'], 'readwrite');
        const reqStore = tx.objectStore('requirements');
        const appReqStore = tx.objectStore('application_requirements');

        return new Promise((resolve, reject) => {
            // Delete related application requirements
            const reqIndex = appReqStore.index('requirement_id');
            const appReqRequest = reqIndex.getAll(requirementId);
            appReqRequest.onsuccess = () => {
                appReqRequest.result.forEach(appReq => {
                    try {
                        appReqStore.delete(appReq.app_requirement_id);
                    } catch (e) {
                        // Ignore if already deleted
                    }
                });
            };
            appReqRequest.onerror = () => {}; // Continue even if index fails

            // Delete requirement
            const request = reqStore.delete(requirementId);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
            
            // Keep transaction alive
            tx.oncomplete = () => {};
            tx.onerror = () => reject(tx.error);
        });
    }

    // ========== APPLICATION REQUIREMENT CRUD ==========
    async createApplicationRequirement(data) {
        const tx = this.db.transaction('application_requirements', 'readwrite');
        const store = tx.objectStore('application_requirements');

        const appRequirement = {
            application_id: data.application_id,
            requirement_id: data.requirement_id,
            submitted: data.submitted || false,
            document_id: data.document_id || null,
            notes: data.notes || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(appRequirement);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getApplicationRequirement(applicationId = null, requirementId = null, submitted = null) {
        const tx = this.db.transaction('application_requirements', 'readonly');
        const store = tx.objectStore('application_requirements');

        return new Promise((resolve, reject) => {
            if (applicationId) {
                const index = store.index('application_id');
                const request = index.getAll(applicationId);
                request.onsuccess = () => {
                    let results = request.result || [];
                    if (requirementId) {
                        results = results.filter(ar => ar.requirement_id === requirementId);
                    }
                    if (submitted !== null) {
                        results = results.filter(ar => ar.submitted === submitted);
                    }
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            } else if (requirementId) {
                const index = store.index('requirement_id');
                const request = index.getAll(requirementId);
                request.onsuccess = () => {
                    let results = request.result || [];
                    if (submitted !== null) {
                        results = results.filter(ar => ar.submitted === submitted);
                    }
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            } else {
                const request = store.getAll();
                request.onsuccess = () => {
                    let results = request.result || [];
                    if (submitted !== null) {
                        results = results.filter(ar => ar.submitted === submitted);
                    }
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            }
        });
    }

    async updateApplicationRequirement(appRequirementId, updates) {
        const tx = this.db.transaction('application_requirements', 'readwrite');
        const store = tx.objectStore('application_requirements');

        return new Promise((resolve, reject) => {
            const request = store.get(appRequirementId);
            request.onsuccess = () => {
                const appRequirement = request.result;
                if (!appRequirement) {
                    reject(new Error('Application requirement not found'));
                    return;
                }

                Object.assign(appRequirement, updates);
                appRequirement.updated_at = new Date().toISOString();

                const updateRequest = store.put(appRequirement);
                updateRequest.onsuccess = () => resolve(true);
                updateRequest.onerror = () => reject(updateRequest.error);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteApplicationRequirement(appRequirementId) {
        const tx = this.db.transaction('application_requirements', 'readwrite');
        const store = tx.objectStore('application_requirements');

        return new Promise((resolve, reject) => {
            const request = store.delete(appRequirementId);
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
        const requirements = await this.getRequirement();
        const applicationRequirements = await this.getApplicationRequirement();

        return {
            users,
            scholarships,
            applications,
            documents,
            requirements,
            application_requirements: applicationRequirements,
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

