/**
 * Client-Side API Layer
 * Provides unified interface for all database operations
 */
class API {
    constructor() {
        this.db = window.dbManager;
    }

    async init() {
        await this.db.init();
    }

    // ========== AUTH ==========
    async login(username, password) {
        const user = await this.db.verifyUser(username, password);
        if (user) {
            const session = {
                user_id: user.user_id,
                username: user.username,
                role: user.role,
                expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
            };
            sessionStorage.setItem('session', JSON.stringify(session));
            return { success: true, user, token: 'session_token' };
        }
        return { success: false, message: 'Invalid credentials' };
    }

    logout() {
        sessionStorage.removeItem('session');
        return { success: true };
    }

    getCurrentUser() {
        const session = sessionStorage.getItem('session');
        if (!session) return null;
        const sess = JSON.parse(session);
        if (Date.now() > sess.expires_at) {
            sessionStorage.removeItem('session');
            return null;
        }
        return sess;
    }

    // ========== USERS ==========
    async createUser(data) {
        try {
            const userId = await this.db.createUser(data);
            return { user_id: userId, message: 'User created successfully' };
        } catch (error) {
            throw { error: error.message };
        }
    }

    async getUsers(role = null) {
        const users = await this.db.getUser(null, null, role);
        return users.map(u => {
            const { password_hash, ...user } = u;
            return user;
        });
    }

    async getUser(userId) {
        const user = await this.db.getUser(userId);
        if (user) {
            const { password_hash, ...userWithoutPassword } = user;
            return userWithoutPassword;
        }
        return null;
    }

    async updateUser(userId, updates) {
        await this.db.updateUser(userId, updates);
        return { message: 'User updated successfully' };
    }

    async deleteUser(userId) {
        await this.db.deleteUser(userId);
        return { message: 'User deleted successfully' };
    }

    // ========== SCHOLARSHIPS ==========
    async createScholarship(data) {
        const scholarshipId = await this.db.createScholarship(data);
        return { scholarship_id: scholarshipId, message: 'Scholarship created' };
    }

    async getScholarships(status = null) {
        return await this.db.getScholarship(null, status);
    }

    async getScholarship(scholarshipId) {
        return await this.db.getScholarship(scholarshipId);
    }

    async updateScholarship(scholarshipId, updates) {
        await this.db.updateScholarship(scholarshipId, updates);
        return { message: 'Scholarship updated' };
    }

    async deleteScholarship(scholarshipId) {
        await this.db.deleteScholarship(scholarshipId);
        return { message: 'Scholarship deleted' };
    }

    // ========== APPLICATIONS ==========
    async createApplication(data) {
        try {
            const applicationId = await this.db.createApplication(data);
            return { application_id: applicationId, message: 'Application created' };
        } catch (error) {
            throw { error: error.message };
        }
    }

    async getApplications(studentId = null, scholarshipId = null, status = null) {
        return await this.db.getApplication(null, studentId, scholarshipId, status);
    }

    async getApplication(applicationId) {
        return await this.db.getApplication(applicationId);
    }

    async updateApplication(applicationId, updates) {
        await this.db.updateApplication(applicationId, updates);
        return { message: 'Application updated' };
    }

    async deleteApplication(applicationId) {
        await this.db.deleteApplication(applicationId);
        return { message: 'Application deleted' };
    }

    // ========== DOCUMENTS ==========
    async createDocument(data) {
        const documentId = await this.db.createDocument(data);
        return { document_id: documentId, message: 'Document created' };
    }

    async getDocuments(studentId = null, status = null) {
        console.log('API: Getting documents for student:', studentId, 'status:', status);
        const result = await this.db.getDocument(null, studentId, status);
        console.log('API: Retrieved documents from DB:', result);
        return result;
    }

    async getDocument(documentId) {
        return await this.db.getDocument(documentId);
    }

    async updateDocument(documentId, updates) {
        await this.db.updateDocument(documentId, updates);
        return { message: 'Document updated' };
    }

    async deleteDocument(documentId) {
        await this.db.deleteDocument(documentId);
        return { message: 'Document deleted' };
    }

    // ========== REQUIREMENTS ==========
    async createRequirement(data) {
        const requirementId = await this.db.createRequirement(data);
        return { requirement_id: requirementId, message: 'Requirement created' };
    }

    async getRequirements(scholarshipId = null) {
        return await this.db.getRequirement(null, scholarshipId);
    }

    async getRequirement(requirementId) {
        return await this.db.getRequirement(requirementId);
    }

    async updateRequirement(requirementId, updates) {
        await this.db.updateRequirement(requirementId, updates);
        return { message: 'Requirement updated' };
    }

    async deleteRequirement(requirementId) {
        await this.db.deleteRequirement(requirementId);
        return { message: 'Requirement deleted' };
    }

    // ========== APPLICATION REQUIREMENTS ==========
    async createApplicationRequirement(data) {
        const appReqId = await this.db.createApplicationRequirement(data);
        return { app_requirement_id: appReqId, message: 'Application requirement created' };
    }

    async getApplicationRequirements(applicationId = null, requirementId = null, submitted = null) {
        return await this.db.getApplicationRequirement(applicationId, requirementId, submitted);
    }

    async updateApplicationRequirement(appReqId, updates) {
        await this.db.updateApplicationRequirement(appReqId, updates);
        return { message: 'Application requirement updated' };
    }

    async deleteApplicationRequirement(appReqId) {
        await this.db.deleteApplicationRequirement(appReqId);
        return { message: 'Application requirement deleted' };
    }

    // ========== UTILITY ==========
    async exportData() {
        return await this.db.exportData();
    }
}

// Global API instance
window.api = new API();
window.api.init().catch(console.error);

