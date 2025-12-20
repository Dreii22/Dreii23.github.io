/* student.js
   - handles form validation for login/register
   - data rendering for dashboard, applications, documents
   - uses IndexedDB via API layer
*/

(async () => {
  // Wait for API to initialize
  await window.api.init();

  // Global variables for requirements modal
let currentScholarship = null;
let currentRequirements = [];

// --- Utility functions ---
  function $(id){ return document.getElementById(id); }
  function showError(elId, msg){ const el = $(elId); if(el) el.textContent = msg || ''; }

  // --- AUTH: register form ---
  const regForm = $('student-register-form');
  if(regForm){
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const firstName = $('firstName').value.trim();
      const lastName = $('lastName').value.trim();
      const email = $('email').value.trim();
      const birthdate = $('birthdate').value;
      const username = $('reg-username').value.trim();
      const password = $('reg-password').value;

      // basic validation
      let ok = true;
      if(!firstName){ showError('err-firstName','Required'); ok=false } else showError('err-firstName','');
      if(!lastName){ showError('err-lastName','Required'); ok=false } else showError('err-lastName','');
      if(!/^\S+@\S+\.\S+$/.test(email)){ showError('err-email','Enter valid email'); ok=false } else showError('err-email','');
      if(!birthdate){ showError('err-birthdate','Required'); ok=false } else showError('err-birthdate','');
      if(username.length < 4){ showError('err-reg-username','Min 4 chars'); ok=false } else showError('err-reg-username','');
      if(password.length < 6){ showError('err-reg-password','Min 6 chars'); ok=false } else showError('err-reg-password','');

      if(!ok) return;

      try {
        await window.api.createUser({
          username,
          password,
          first_name: firstName,
          last_name: lastName,
          email,
          birthdate,
          role: 'student'
        });
        alert('Account created! You can now sign in.');
        window.location.href = 'student-login.html';
      } catch (error) {
        showError('err-reg-username', error.error || 'Registration failed');
      }
    });
  }

  // --- AUTH: login form ---
  const loginForm = $('student-login-form');
  if(loginForm){
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = $('s-username').value.trim();
      const password = $('s-password').value;

      let ok = true;
      if(!username){ showError('err-username','Required'); ok=false } else showError('err-username','');
      if(password.length < 6){ showError('err-password','Password required (min 6)'); ok=false } else showError('err-password','');

      if(!ok) return;

      try {
        const result = await window.api.login(username, password);
        if (result.success) {
          window.location.href = 'student-dashboard.html';
        } else {
          showError('err-password', result.message || 'Invalid credentials');
        }
      } catch (error) {
        showError('err-password', 'Login failed. Please try again.');
      }
    });
  }

  // --- SIGN OUT ---
  function setupSignouts(){
    const signouts = ['signout-link','signout-link-2','signout-link-3'];
    signouts.forEach(id => {
      const el = document.getElementById(id);
      if(el) el.addEventListener('click', (ev)=>{
        ev.preventDefault();
        window.api.logout();
        window.location.href = 'student-login.html';
      });
    });
  }
  setupSignouts();

  // --- Dashboard rendering ---
  if(document.querySelector('#student-name')){
    const session = window.api.getCurrentUser();
    if (!session) {
      window.location.href = 'student-login.html';
      return;
    }

    const user = await window.api.getUser(session.user_id);
    const displayName = user ? `${user.first_name}` : session.username;
    $('student-name').textContent = displayName;

    // Load data
    const scholarships = await window.api.getScholarships('active');
    $('total-scholarships').textContent = scholarships.length;

    const apps = await window.api.getApplications(session.user_id);
    $('my-applications-count').textContent = apps.length;

    const docs = await window.api.getDocuments(session.user_id);
    $('submitted-docs-count').textContent = docs.length;

    // render scholarship list
    const list = $('scholarship-list');
    if(list){
      list.innerHTML = '';
      scholarships.forEach(s => {
        const item = document.createElement('div');
        item.className = 'item';
        item.innerHTML = `<strong>${s.name}</strong> <div class="muted">Deadline: ${s.deadline || 'N/A'}</div>
          <div style="margin-top:8px"><button class="btn small" data-id="${s.scholarship_id}">Apply</button></div>`;
        list.appendChild(item);
      });

      // handle apply button
      list.addEventListener('click', async (ev) => {
        if(ev.target && ev.target.matches('button[data-id]')){
          const scholarshipId = +ev.target.dataset.id;
          const scholarship = scholarships.find(x=>x.scholarship_id===scholarshipId);
          if(!scholarship) return;

          // Show requirements modal
          await showRequirementsModal(scholarship);
        }
      });
    }
  }

  // --- Applications page rendering & filtering ---
  const appsTableBody = document.querySelector('#applications-table tbody');
  const appSearch = $('app-search');
  const filterStatus = $('filter-status');

  async function renderApplications(){
    if(!appsTableBody) return;
    const session = window.api.getCurrentUser();
    if (!session) return;

    const apps = await window.api.getApplications(session.user_id);
    const q = appSearch ? appSearch.value.trim().toLowerCase() : '';
    const statusFilter = filterStatus ? filterStatus.value : '';

    appsTableBody.innerHTML = '';
    const filtered = apps.filter(a => {
      if(statusFilter && a.status !== statusFilter) return false;
      if(q && !(String(a.application_id).includes(q) || (a.scholarship_name && a.scholarship_name.toLowerCase().includes(q)) || a.status.toLowerCase().includes(q))) return false;
      return true;
    });

    filtered.forEach(a => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${a.application_id}</td>
                      <td>${a.scholarship_name || 'N/A'}</td>
                      <td>${a.date_applied}</td>
                      <td>${a.status}</td>
                      <td><button class="btn small" data-appid="${a.application_id}">View</button></td>`;
      appsTableBody.appendChild(tr);
    });
  }

  if(appsTableBody){
    await renderApplications();
    if(appSearch) appSearch.addEventListener('input', renderApplications);
    if(filterStatus) filterStatus.addEventListener('change', renderApplications);
    appsTableBody.addEventListener('click', async (ev)=>{
      if(ev.target && ev.target.matches('button[data-appid]')){
        const id = +ev.target.dataset.appid;
        const apps = await window.api.getApplications();
        const app = apps.find(a=>a.application_id===id);
        if(app){
          alert(`Application ${app.application_id}\nScholarship: ${app.scholarship_name}\nDate: ${app.date_applied}\nStatus: ${app.status}`);
        }
      }
    });
  }

  // --- Documents upload ---
  const docForm = $('doc-upload-form');
  const submittedList = $('submitted-list');

  async function renderDocs(){
    if(!submittedList) return;
    const session = window.api.getCurrentUser();
    if (!session) return;

    const docs = await window.api.getDocuments(session.user_id);
    submittedList.innerHTML = '';
    docs.forEach((d) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `<strong>${d.document_type}</strong> — ${d.file_name} <div class="muted">Status: ${d.status}</div>`;
      submittedList.appendChild(li);
    });
  }

  if(docForm){
    docForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const session = window.api.getCurrentUser();
      if (!session) {
        alert('Please login first');
        return;
      }

      const docType = $('doc-type').value;
      const docFileEl = $('doc-file');
      let ok = true;
      if(!docType){ showError('err-doc-type','Select a document'); ok=false } else showError('err-doc-type','');
      if(!docFileEl || !docFileEl.files || docFileEl.files.length === 0){ showError('err-doc-file','Select a PDF file'); ok=false } else {
        const f = docFileEl.files[0];
        if(f.type !== 'application/pdf'){ showError('err-doc-file','Only PDF allowed'); ok=false } else showError('err-doc-file','');
      }
      if(!ok) return;

      const f = docFileEl.files[0];
      try {
        await window.api.createDocument({
          student_id: session.user_id,
          document_type: docType,
          file_name: f.name,
          file_size: f.size
        });
        alert('Document uploaded!');
        await renderDocs();
        docForm.reset();
      } catch (error) {
        alert('Failed to upload document');
      }
    });
    await renderDocs();
  }

  // --- Requirements Modal Functions ---
  async function showRequirementsModal(scholarship) {
    currentScholarship = scholarship;
    
    // Get requirements for this scholarship
    const requirements = await window.api.getRequirements(scholarship.scholarship_id);
    currentRequirements = requirements;
    
    const modal = $('requirementsModal');
    const requirementsList = $('requirementsList');
    
    // Build requirements list with checkboxes
    requirementsList.innerHTML = '';
    if (requirements.length === 0) {
      requirementsList.innerHTML = '<p>No specific requirements for this scholarship.</p>';
    } else {
      requirements.forEach(req => {
        const div = document.createElement('div');
        div.className = 'requirement-item';
        div.innerHTML = `
          <label>
            <input type="checkbox" id="req_${req.requirement_id}" ${!req.required ? '' : 'required'}>
            <strong>${req.name}</strong>
            ${req.required ? '<span class="required">*</span>' : ''}
            <br><small>${req.description || 'No description'}</small>
          </label>
        `;
        requirementsList.appendChild(div);
      });
    }
    
    modal.style.display = 'block';
  }

  function closeRequirementsModal() {
    $('requirementsModal').style.display = 'none';
    currentScholarship = null;
    currentRequirements = [];
  }

  async function submitApplication() {
    const session = window.api.getCurrentUser();
    if (!session) {
      alert('Please login first');
      return;
    }

    // Check if all required requirements are checked
    const requiredRequirements = currentRequirements.filter(req => req.required);
    for (const req of requiredRequirements) {
      const checkbox = $(`req_${req.requirement_id}`);
      if (checkbox && !checkbox.checked) {
        alert(`Please check all required requirements: ${req.name}`);
        return;
      }
    }

    try {
      // Create application
      const applicationId = await window.api.createApplication({
        student_id: session.user_id,
        scholarship_id: currentScholarship.scholarship_id,
        program: 'General' // You might want to get this from user profile
      });

      // Create application requirement records
      for (const req of currentRequirements) {
        const checkbox = $(`req_${req.requirement_id}`);
        const submitted = checkbox ? checkbox.checked : false;
        
        await window.api.createApplicationRequirement({
          application_id: applicationId,
          requirement_id: req.requirement_id,
          submitted: submitted
        });
      }

      alert('Application submitted successfully!');
      closeRequirementsModal();
      // Reload page to update counts
      window.location.reload();
    } catch (error) {
      alert(error.error || 'Failed to submit application');
    }
  }

})();
