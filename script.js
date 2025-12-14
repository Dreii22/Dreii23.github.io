// ===== LOGIN CHECK =====
document.addEventListener('DOMContentLoaded', async () => {
  // Wait for API to initialize
  if (window.api) {
    await window.api.init();
  }

  const publicPages = ['login.html','register.html'];
  const currentPage = window.location.pathname.split("/").pop();

  // Check session instead of localStorage
  const session = window.api ? window.api.getCurrentUser() : null;
  if (!session && !publicPages.includes(currentPage)) {
    window.location.href = 'login.html';
  }

  // Highlight active sidebar link
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    if (link.getAttribute('href') === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Table search hook
  const inputs = document.querySelectorAll('[data-table-search]');
  inputs.forEach(input => {
    const tableId = input.getAttribute('data-table-search');
    input.addEventListener('input', () => simpleTableFilter(tableId, input.id));
  });
});

// ===== SIMPLE TABLE FILTER =====
function simpleTableFilter(tableId, inputId){
  const input = document.getElementById(inputId);
  const table = document.getElementById(tableId);
  if(!input || !table) return;
  const query = input.value.toLowerCase();
  Array.from(table.querySelectorAll('tbody tr')).forEach(row => {
    row.style.display = Array.from(row.cells).some(cell =>
      cell.textContent.toLowerCase().includes(query)
    ) ? '' : 'none';
  });
}

// ===== LOGIN FUNCTION =====
async function login(){
  const u = document.getElementById('username').value;
  const p = document.getElementById('password').value;
  const errorDiv = document.getElementById('errorMsg');

  try {
    const result = await window.api.login(u, p);
    if (result.success) {
      window.location.href = 'index.html';
    } else {
      errorDiv.textContent = result.message || "Invalid username or password";
    }
  } catch (error) {
    errorDiv.textContent = "Login failed. Please try again.";
  }
}

// ===== LOGOUT FUNCTION =====
function logout(){
  if (window.api) {
    window.api.logout();
  }
  window.location.href = 'login.html';
}

// ===== REGISTER FUNCTION =====
async function register(){
  const firstName = document.getElementById('reg-firstname')?.value;
  const lastName = document.getElementById('reg-lastname')?.value;
  const username = document.getElementById('reg-username')?.value;
  const password = document.getElementById('reg-password')?.value;
  const errorDiv = document.getElementById('regErrorMsg');

  if (!firstName || !lastName || !username || !password) {
    if (errorDiv) errorDiv.textContent = "All fields are required";
    return;
  }

  if (password.length < 6) {
    if (errorDiv) errorDiv.textContent = "Password must be at least 6 characters";
    return;
  }

  try {
    await window.api.createUser({
      username,
      password,
      first_name: firstName,
      last_name: lastName,
      role: 'admin'
    });
    alert('Registration successful! Redirecting to login...');
    window.location.href = 'login.html';
  } catch (error) {
    if (errorDiv) errorDiv.textContent = error.error || "Registration failed";
  }
}
