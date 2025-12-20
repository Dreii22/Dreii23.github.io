/**
 * Admin Portal CRUD Operations
 * Handles all Create, Read, Update, Delete operations for admin pages
 */

// Wait for API to initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Wait a bit for database to initialize
    if (window.dbManager && !window.dbManager.db) {
        await window.dbManager.init();
    }
    if (window.api) {
        await window.api.init();
    }
    // Small delay to ensure everything is ready
    setTimeout(async () => {
        await loadAllData();
    }, 100);
});

// ========== DASHBOARD ==========
async function loadDashboard() {
    if (!document.querySelector('.card-container')) return;

    try {
        const scholarships = await window.api.getScholarships();
        const applications = await window.api.getApplications();
        const users = await window.api.getUsers('student');

        // Update cards
        const cards = document.querySelectorAll('.card p');
        if (cards[0]) cards[0].textContent = scholarships.length;
        if (cards[1]) cards[1].textContent = applications.filter(a => a.status === 'pending').length;
        if (cards[2]) cards[2].textContent = users.length;

        // Load recent applications
        const tbody = document.querySelector('.table-wrap tbody');
        if (tbody) {
            tbody.innerHTML = '';
            const recentApps = applications.slice(0, 5).sort((a, b) => 
                new Date(b.date_applied) - new Date(a.date_applied)
            );
            recentApps.forEach(app => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${app.application_id}</td>
                    <td>${app.student_name || 'N/A'}</td>
                    <td>${app.scholarship_name || 'N/A'}</td>
                    <td>${app.date_applied}</td>
                    <td>${app.status}</td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// ========== SCHOLARSHIPS ==========
async function loadScholarships() {
    const tbody = document.querySelector('table tbody');
    if (!tbody || !document.querySelector('h3')?.textContent.includes('Scholarship')) return;

    try {
        const scholarships = await window.api.getScholarships();
        tbody.innerHTML = '';

        if (scholarships.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No scholarships found. Click "+ Add Scholarship" to create one.</td></tr>';
            return;
        }

        scholarships.forEach(scholarship => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${scholarship.name}</td>
                <td>${scholarship.description || 'N/A'}</td>
                <td>
                    <button onclick="editScholarship(${scholarship.scholarship_id})">Edit</button>
                    <button onclick="deleteScholarship(${scholarship.scholarship_id})" style="margin-left:5px; background:#c62828;">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error loading scholarships:', error);
    }
}

function showScholarshipModal(scholarshipId = null) {
    const modal = document.getElementById('scholarshipModal') || createModal('scholarshipModal', 'Scholarship Form');
    const form = modal.querySelector('form') || document.createElement('form');
    
    if (!form.innerHTML) {
        form.innerHTML = `
            <label>Name: <input type="text" id="sch-name" required></label>
            <label>Description: <textarea id="sch-desc" rows="3"></textarea></label>
            <label>Deadline: <input type="date" id="sch-deadline"></label>
            <label>Status: 
                <select id="sch-status">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
            </label>
            <div style="margin-top:15px;">
                <button type="submit" class="btn-primary">Save</button>
                <button type="button" onclick="closeModal('scholarshipModal')" style="margin-left:10px;">Cancel</button>
            </div>
        `;
        modal.querySelector('.modal-content').appendChild(form);
    }

    if (scholarshipId) {
        window.api.getScholarship(scholarshipId).then(sch => {
            document.getElementById('sch-name').value = sch.name;
            document.getElementById('sch-desc').value = sch.description || '';
            document.getElementById('sch-deadline').value = sch.deadline || '';
            document.getElementById('sch-status').value = sch.status;
            form.dataset.id = scholarshipId;
        });
    } else {
        form.reset();
        delete form.dataset.id;
    }

    form.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('sch-name').value,
            description: document.getElementById('sch-desc').value,
            deadline: document.getElementById('sch-deadline').value,
            status: document.getElementById('sch-status').value
        };

        try {
            if (form.dataset.id) {
                await window.api.updateScholarship(parseInt(form.dataset.id), data);
                alert('Scholarship updated!');
            } else {
                await window.api.createScholarship(data);
                alert('Scholarship created!');
            }
            closeModal('scholarshipModal');
            await loadScholarships();
        } catch (error) {
            alert('Error: ' + (error.error || error.message));
        }
    };

    modal.style.display = 'block';
}

async function editScholarship(id) {
    showScholarshipModal(id);
}

async function deleteScholarship(id) {
    if (!confirm('Are you sure you want to delete this scholarship?')) return;
    try {
        await window.api.deleteScholarship(id);
        alert('Scholarship deleted!');
        await loadScholarships();
    } catch (error) {
        alert('Error: ' + (error.error || error.message));
    }
}

// ========== APPLICATIONS ==========
let allApplications = [];

async function loadApplications() {
    const container = document.getElementById('applications-container');
    if (!container) return;

    try {
        allApplications = await window.api.getApplications();
        filterApplications();
    } catch (error) {
        console.error('Error loading applications:', error);
        container.innerHTML = '<div class="application-card"><p>Error loading applications.</p></div>';
    }
}

function filterApplications() {
    const container = document.getElementById('applications-container');
    if (!container) return;

    const statusFilter = document.getElementById('statusFilter')?.value || '';
    const searchQuery = document.getElementById('appSearch')?.value.toLowerCase() || '';

    let filtered = allApplications;

    if (statusFilter) {
        filtered = filtered.filter(app => app.status === statusFilter);
    }

    if (searchQuery) {
        filtered = filtered.filter(app => 
            (app.student_name && app.student_name.toLowerCase().includes(searchQuery)) ||
            (app.program && app.program.toLowerCase().includes(searchQuery)) ||
            (app.scholarship_name && app.scholarship_name.toLowerCase().includes(searchQuery))
        );
    }

    container.innerHTML = '';

    if (filtered.length === 0) {
        container.innerHTML = '<div class="application-card"><p>No applications found.</p></div>';
        return;
    }

    filtered.forEach(app => {
        const card = document.createElement('div');
        card.className = 'application-card';
        card.innerHTML = `
            <div class="application-header">
                <h3 class="application-title">${app.student_name || 'N/A'}</h3>
                <div class="application-meta">
                    <div><strong>Application ID:</strong> ${app.application_id}</div>
                    <div><strong>Scholarship:</strong> ${app.scholarship_name || 'N/A'}</div>
                    <div><strong>Program:</strong> ${app.program}</div>
                    <div><strong>Date Applied:</strong> ${app.date_applied}</div>
                </div>
                <div class="application-status status-${app.status}">${app.status}</div>
            </div>
            <div class="application-actions">
                <button onclick="viewDocuments(${app.application_id}, ${app.student_id})" class="btn-card btn-primary">View Documents</button>
                <button onclick="viewApplication(${app.application_id})" class="btn-card btn-secondary">View Details</button>
                ${app.status === 'pending' ? `
                    <button onclick="updateApplicationStatus(${app.application_id}, 'approved')" class="btn-card btn-success">Approve</button>
                    <button onclick="updateApplicationStatus(${app.application_id}, 'rejected')" class="btn-card btn-danger">Reject</button>
                ` : ''}
            </div>
        `;
        container.appendChild(card);
    });
}

// Hook up search input
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('appSearch');
    if (searchInput) {
        searchInput.addEventListener('input', filterApplications);
    }
});

async function viewApplication(id) {
    try {
        const app = await window.api.getApplication(id);
        const details = `
Application ID: ${app.application_id}
Student: ${app.student_name}
Scholarship: ${app.scholarship_name}
Program: ${app.program}
Date Applied: ${app.date_applied}
Status: ${app.status}
Notes: ${app.notes || 'None'}
        `;
        alert(details);
    } catch (error) {
        alert('Error loading application');
    }
}

async function updateApplicationStatus(id, status) {
    try {
        await window.api.updateApplication(id, { status });
        alert(`Application ${status}!`);
        await loadApplications();
        await loadDashboard();
    } catch (error) {
        alert('Error updating application');
    }
}

// ========== DOCUMENTS VIEWING ==========
async function viewDocuments(applicationId, studentId) {
    try {
        console.log('Viewing documents for application:', applicationId, 'student:', studentId);
        
        // Get documents for this student
        const documents = await window.api.getDocuments(studentId);
        console.log('Retrieved documents:', documents);
        
        // Get application requirements for this application
        const appRequirements = await window.api.getApplicationRequirements(applicationId);
        console.log('Application requirements:', appRequirements);
        
        const modal = document.getElementById('documentsModal');
        const documentsList = document.getElementById('documentsList');
        
        // Store IDs for later use
        modal.dataset.applicationId = applicationId;
        modal.dataset.studentId = studentId;
        
        // Build documents list
        documentsList.innerHTML = '';
        
        if (documents.length === 0) {
            documentsList.innerHTML = '<p>No documents submitted by this student.</p>';
        } else {
            documents.forEach(doc => {
                const div = document.createElement('div');
                div.className = 'document-item';
                div.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px; border: 1px solid #ddd; margin: 5px 0; border-radius: 4px;">
                        <div>
                            <strong>${doc.document_type}</strong><br>
                            <small>File: ${doc.file_name}</small><br>
                            <small>Status: ${doc.status}</small>
                        </div>
                        <div>
                            <button onclick="updateDocumentStatus(${doc.document_id}, 'approved')" class="btn-small" style="background: #4caf50;">Approve</button>
                            <button onclick="updateDocumentStatus(${doc.document_id}, 'rejected')" class="btn-small" style="background: #c62828;">Reject</button>
                        </div>
                    </div>
                `;
                documentsList.appendChild(div);
            });
        }
        
        // Show requirements status
        if (appRequirements.length > 0) {
            const reqDiv = document.createElement('div');
            reqDiv.innerHTML = '<h4>Requirements Status:</h4>';
            appRequirements.forEach(req => {
                const reqItem = document.createElement('div');
                reqItem.innerHTML = `
                    <div style="padding: 8px; margin: 3px 0; background: #f5f5f5; border-radius: 3px;">
                        <strong>${req.requirement_name}</strong>: 
                        <span style="color: ${req.submitted ? '#4caf50' : '#c62828'};">
                            ${req.submitted ? 'Submitted' : 'Not Submitted'}
                        </span>
                        ${req.notes ? `<br><small>Notes: ${req.notes}</small>` : ''}
                    </div>
                `;
                reqDiv.appendChild(reqItem);
            });
            documentsList.appendChild(reqDiv);
        }
        
        modal.style.display = 'block';
    } catch (error) {
        console.error('Error in viewDocuments:', error);
        alert('Error loading documents: ' + error.message);
    }
}

function closeDocumentsModal() {
    document.getElementById('documentsModal').style.display = 'none';
}

async function updateDocumentStatus(documentId, status) {
    try {
        await window.api.updateDocument(documentId, { status });
        alert(`Document ${status}!`);
        // Refresh the documents modal
        const modal = document.getElementById('documentsModal');
        if (modal.style.display === 'block') {
            // Get the application and student IDs from the current context
            // This is a simplified approach - in production you'd want to store these properly
            const applicationId = modal.dataset.applicationId;
            const studentId = modal.dataset.studentId;
            if (applicationId && studentId) {
                viewDocuments(parseInt(applicationId), parseInt(studentId));
            }
        }
    } catch (error) {
        alert('Error updating document status');
    }
}

// ========== APPLICANTS ==========
async function loadApplicants() {
    const tbody = document.getElementById('applicantsTable')?.querySelector('tbody');
    if (!tbody) return;

    try {
        const users = await window.api.getUsers('student');
        tbody.innerHTML = '';

        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No applicants found.</td></tr>';
            return;
        }

        users.forEach(user => {
            const tr = document.createElement('tr');
            const createdDate = user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A';
            tr.innerHTML = `
                <td>${user.first_name} ${user.last_name}</td>
                <td>${createdDate}</td>
                <td>${user.program || 'N/A'}</td>
                <td>Active</td>
                <td>
                    <button onclick="editApplicant(${user.user_id})">Edit</button>
                    <button onclick="deleteApplicant(${user.user_id})" style="margin-left:5px; background:#c62828;">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error loading applicants:', error);
    }
}

function showApplicantModal(userId = null) {
    const modal = document.getElementById('applicantModal') || createModal('applicantModal', 'Applicant Form');
    const form = modal.querySelector('form') || document.createElement('form');
    
    if (!form.innerHTML) {
        form.innerHTML = `
            <label>First Name: <input type="text" id="app-firstname" required></label>
            <label>Last Name: <input type="text" id="app-lastname" required></label>
            <label>Email: <input type="email" id="app-email"></label>
            <label>Program: 
                <select id="app-program">
                    <option value="">Select Program</option>
                    <option value="Architecture">Architecture</option>
                    <option value="Engineering">Engineering</option>
                    <option value="IT">IT</option>
                </select>
            </label>
            ${!userId ? '<label>Username: <input type="text" id="app-username" required></label><label>Password: <input type="password" id="app-password" required></label>' : ''}
            <div style="margin-top:15px;">
                <button type="submit" class="btn-primary">Save</button>
                <button type="button" onclick="closeModal('applicantModal')" style="margin-left:10px;">Cancel</button>
            </div>
        `;
        modal.querySelector('.modal-content').appendChild(form);
    }

    if (userId) {
        window.api.getUser(userId).then(user => {
            document.getElementById('app-firstname').value = user.first_name;
            document.getElementById('app-lastname').value = user.last_name;
            document.getElementById('app-email').value = user.email || '';
            document.getElementById('app-program').value = user.program || '';
            form.dataset.id = userId;
        });
    } else {
        form.reset();
        delete form.dataset.id;
    }

    form.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
            first_name: document.getElementById('app-firstname').value,
            last_name: document.getElementById('app-lastname').value,
            email: document.getElementById('app-email').value,
            program: document.getElementById('app-program').value,
            role: 'student'
        };

        if (!form.dataset.id) {
            data.username = document.getElementById('app-username').value;
            data.password = document.getElementById('app-password').value;
        }

        try {
            if (form.dataset.id) {
                await window.api.updateUser(parseInt(form.dataset.id), data);
                alert('Applicant updated!');
            } else {
                await window.api.createUser(data);
                alert('Applicant created!');
            }
            closeModal('applicantModal');
            await loadApplicants();
        } catch (error) {
            alert('Error: ' + (error.error || error.message));
        }
    };

    modal.style.display = 'block';
}

async function editApplicant(id) {
    showApplicantModal(id);
}

async function deleteApplicant(id) {
    if (!confirm('Are you sure you want to delete this applicant? This will also delete their applications and documents.')) return;
    try {
        await window.api.deleteUser(id);
        alert('Applicant deleted!');
        await loadApplicants();
    } catch (error) {
        alert('Error: ' + (error.error || error.message));
    }
}

// ========== REPORTS ==========
async function loadReports() {
    const tbody = document.getElementById('reportsTable')?.querySelector('tbody');
    if (!tbody) return;

    try {
        const applications = await window.api.getApplications();
        tbody.innerHTML = '';

        if (applications.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No data available for reports.</td></tr>';
            return;
        }

        applications.forEach(app => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${app.student_name || 'N/A'}</td>
                <td>${app.program}</td>
                <td>${app.status}</td>
                <td>${app.date_applied}</td>
                <td><button onclick="downloadReport(${app.application_id})">Download</button></td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

async function downloadReport(id) {
    try {
        const app = await window.api.getApplication(id);
        const report = `
SCHOLARSHIP APPLICATION REPORT
==============================
Application ID: ${app.application_id}
Student: ${app.student_name}
Scholarship: ${app.scholarship_name}
Program: ${app.program}
Date Applied: ${app.date_applied}
Status: ${app.status}
Notes: ${app.notes || 'None'}
        `;
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `application-${id}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        alert('Error downloading report');
    }
}

async function exportAllReports() {
    try {
        const applications = await window.api.getApplications();
        const report = applications.map(app => `
Application ID: ${app.application_id}
Student: ${app.student_name}
Scholarship: ${app.scholarship_name}
Program: ${app.program}
Date Applied: ${app.date_applied}
Status: ${app.status}
---
        `).join('\n');
        
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `all-applications-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        alert('Error exporting reports');
    }
}

// ========== UTILITY FUNCTIONS ==========
function createModal(id, title) {
    const modal = document.createElement('div');
    modal.id = id;
    modal.className = 'modal';
    modal.style.cssText = 'display:none;position:fixed;z-index:1000;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,0.5);';
    
    const content = document.createElement('div');
    content.className = 'modal-content';
    content.style.cssText = 'background:#fff;margin:15% auto;padding:20px;border-radius:10px;width:500px;max-width:90%;';
    content.innerHTML = `<h2>${title}</h2><span class="close" onclick="closeModal('${id}')" style="float:right;font-size:28px;cursor:pointer;">&times;</span>`;
    
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    modal.onclick = (e) => {
        if (e.target === modal) closeModal(id);
    };
    
    return modal;
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

// Remove placeholder function and replace with actual functions
window.placeholder = function(msg) {
    if (msg.includes('Add Scholarship')) {
        showScholarshipModal();
    } else if (msg.includes('Add Applicant')) {
        showApplicantModal();
    } else {
        alert(msg);
    }
};

async function loadAllData() {
    await loadDashboard();
    await loadScholarships();
    await loadApplications();
    await loadApplicants();
    await loadReports();
}

// Make functions globally available
window.showScholarshipModal = showScholarshipModal;
window.editScholarship = editScholarship;
window.deleteScholarship = deleteScholarship;
window.viewApplication = viewApplication;
window.updateApplicationStatus = updateApplicationStatus;
window.viewDocuments = viewDocuments;
window.closeDocumentsModal = closeDocumentsModal;
window.updateDocumentStatus = updateDocumentStatus;
window.showApplicantModal = showApplicantModal;
window.editApplicant = editApplicant;
window.deleteApplicant = deleteApplicant;
window.downloadReport = downloadReport;
window.exportAllReports = exportAllReports;
window.filterApplications = filterApplications;
window.closeModal = closeModal;

