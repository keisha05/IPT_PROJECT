// ---------- STORAGE KEYS ----------
const USERS_KEY = "heritage_users";
const VISITORS_KEY = "heritage_visitors";
const FEEDBACKS_KEY = "heritage_feedbacks";
const SESSION_KEY = "heritage_session";

// ---------- HELPER FUNCTIONS ----------
function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
}
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
function getVisitors() {
  return JSON.parse(localStorage.getItem(VISITORS_KEY)) || [];
}
function saveVisitors(visitors) {
  localStorage.setItem(VISITORS_KEY, JSON.stringify(visitors));
}
function getFeedbacks() {
  return JSON.parse(localStorage.getItem(FEEDBACKS_KEY)) || [];
}
function saveFeedbacks(feedbacks) {
  localStorage.setItem(FEEDBACKS_KEY, JSON.stringify(feedbacks));
}
function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY));
}
function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ---------- TRACK B: NATIVE DEBOUNCE ----------
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ---------- TRACK B: ASYNC FALLBACK WRAPPER ----------
async function safeAsync(operation, fallbackMsg = "Operation failed. Please try again.") {
  try {
    return await Promise.resolve(operation());
  } catch (err) {
    console.error(err);
    showNotification(fallbackMsg, "danger");
    return null;
  }
}

// ---------- GRACEFUL NOTIFICATION SYSTEM ----------
function showNotification(message, type = 'danger') {
  let notif = document.getElementById('globalNotification');
  if (!notif) {
    notif = document.createElement('div');
    notif.id = 'globalNotification';
    notif.style.cssText = `
      position: fixed; top: 90px; left: 50%; transform: translateX(-50%);
      padding: 14px 28px; border-radius: 12px; color: white; font-weight: 500;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25); z-index: 9999; display: none;
      max-width: 92%; text-align: center; font-size: 1rem; min-width: 280px;
    `;
    document.body.appendChild(notif);
  }
  const colors = {
    success: '#198754',
    warning: '#ffc107',
    danger: '#dc3545',
    info: '#0d6efd'
  };
  notif.style.backgroundColor = colors[type] || colors.danger;
  notif.textContent = message;
  notif.style.display = 'block';
  setTimeout(() => {
    if (notif) notif.style.display = 'none';
  }, 5000);
}

// ---- init default admin ----
function initDefaultAdmin() {
  let users = getUsers();
  const adminExists = users.some(u => u.role === "admin");
  if (!adminExists) {
    users.push({
      id: Date.now() + 1,
      email: "admin@heritage.com",
      password: "admin123",
      fullname: "Admin User",
      role: "admin"
    });
    saveUsers(users);
  }
}
initDefaultAdmin();

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

// ---- RENDER ENGINE ----
const appRoot = document.getElementById("appRoot");
const navRight = document.getElementById("navRightSection");

function renderNav() {
  const sessionUser = getSession();
  if (!sessionUser) {
    navRight.innerHTML = `
      <button class="btn btn-sm btn-outline-light me-2" onclick="navigateTo('login')">Login</button>
      <button class="btn btn-sm btn-light" onclick="navigateTo('signup')">Sign Up</button>
    `;
  } else {
    navRight.innerHTML = `
      <span class="text-light me-2"><i class="fas fa-user-circle"></i> ${escapeHtml(sessionUser.fullname)} <span class="role-badge ms-1">${sessionUser.role === 'admin' ? 'Admin' : 'Visitor'}</span></span>
      <button class="btn btn-sm logout-btn" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Logout</button>
    `;
  }
}

function navigateTo(page) {
  const user = getSession();
  if (!user && page !== 'login' && page !== 'signup') {
    page = 'login';
  }
  if (user && user.role !== 'admin' && page === 'dashboard') {
    page = 'visitor_portal';
  }
  if (user && user.role === 'admin' && page === 'visitor_portal') {
    page = 'dashboard';
  }
  renderPage(page);
}

function renderPage(page) {
  if (page === 'login') renderLogin();
  else if (page === 'signup') renderSignup();
  else if (page === 'visitor_portal') renderVisitorPortal();
  else if (page === 'dashboard') renderAdminDashboard();
  else renderLogin();
  renderNav();
}

// ---------- LOGIN PAGE ----------
function renderLogin() {
  appRoot.innerHTML = `
    <div class="container" style="max-width: 550px; margin-top: 3rem;">
      <div class="form-card auth-card">
        <h2 class="text-center mb-3"><i class="fas fa-sign-in-alt me-2 text-primary"></i>Welcome Back</h2>
        <p class="text-center text-muted mb-4">Sign in to access visitor or admin panel</p>
        <form id="loginForm">
          <div class="mb-3">
            <label>Email address</label>
            <input type="email" class="form-control" id="loginEmail" placeholder="your@email.com" required>
          </div>
          <div class="mb-3">
            <label>Password</label>
            <input type="password" class="form-control" id="loginPassword" placeholder="••••••" required>
          </div>
          <button type="submit" class="btn btn-primary w-100">Login</button>
        </form>
        <hr class="my-4">
        <p class="text-center mb-0">Don't have an account? <a href="#" onclick="navigateTo('signup')" class="text-decoration-none fw-semibold">Sign up</a></p>
      </div>
    </div>
  `;

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    safeAsync(async () => {
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const users = getUsers();
      const matched = users.find(u => u.email === email && u.password === password);
      if (matched) {
        setSession({ id: matched.id, email: matched.email, fullname: matched.fullname, role: matched.role });
        showNotification("Login successful!", "success");
        if (matched.role === 'admin') navigateTo('dashboard');
        else navigateTo('visitor_portal');
      } else {
        showNotification("Invalid email or password.", "danger");
      }
    });
  });
}

// ---------- SIGNUP PAGE ----------
function renderSignup() {
  appRoot.innerHTML = `
    <div class="container" style="max-width: 600px; margin-top: 2rem;">
      <div class="form-card auth-card">
        <h2 class="text-center mb-3"><i class="fas fa-user-plus me-2 text-success"></i>Create Account</h2>
        <form id="signupForm">
          <div class="mb-3">
            <label>Full Name</label>
            <input type="text" class="form-control" id="signupName" placeholder="John Heritage" required>
          </div>
          <div class="mb-3">
            <label>Email Address</label>
            <input type="email" class="form-control" id="signupEmail" placeholder="visitor@example.com" required>
          </div>
          <div class="mb-3">
            <label>Password</label>
            <input type="password" class="form-control" id="signupPassword" placeholder="minimum 6 chars" required>
          </div>
          <div class="mb-3">
            <label>Confirm Password</label>
            <input type="password" class="form-control" id="signupConfirm" placeholder="confirm password" required>
          </div>
          <button type="submit" class="btn btn-primary w-100">Register as Visitor</button>
        </form>
        <p class="text-center mt-3">Already have an account? <a href="#" onclick="navigateTo('login')" class="text-decoration-none">Login</a></p>
      </div>
    </div>
  `;

  document.getElementById("signupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    safeAsync(async () => {
      const fullname = document.getElementById("signupName").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value;
      const confirm = document.getElementById("signupConfirm").value;

      if (password !== confirm) return showNotification("Passwords do not match.", "danger");
      if (password.length < 4) return showNotification("Password must be at least 4 characters.", "danger");

      const users = getUsers();
      if (users.find(u => u.email === email)) return showNotification("Email already registered.", "danger");

      const newUser = { id: Date.now(), fullname, email, password, role: "visitor" };
      users.push(newUser);
      saveUsers(users);
      setSession({ id: newUser.id, email: newUser.email, fullname: newUser.fullname, role: "visitor" });
      showNotification("Account created successfully!", "success");
      navigateTo('visitor_portal');
    });
  });
}

// ---------- VISITOR PORTAL ----------
function renderVisitorPortal() {
  const currentUser = getSession();
  const userVisits = getVisitors().filter(v => v.email === currentUser?.email);

  appRoot.innerHTML = `
    <div class="container mt-4">
      <div class="row g-4">
        <div class="col-lg-6">
          <div class="form-card">
            <h4 class="mb-3"><i class="fas fa-clipboard-list text-primary"></i> Visitor Registration</h4>
            <form id="visitorRegForm">
              <div class="mb-3"><input type="text" class="form-control" name="fullname" placeholder="Full Name *" required></div>
              <div class="mb-3"><input type="tel" class="form-control" name="contact" placeholder="Contact Number *" required></div>
              <div class="mb-3"><input type="email" class="form-control" name="email" placeholder="Email Address *" value="${escapeHtml(currentUser?.email || '')}" required></div>
              <div class="mb-3"><input type="date" class="form-control" name="visitDate" required></div>
              <div class="mb-3"><input type="text" class="form-control" name="address" placeholder="Address *" required></div>
              <div class="mb-3">
                <select class="form-select" name="purpose" required>
                  <option value="">Select Purpose</option>
                  <option>Educational Tour</option><option>Research</option><option>Sightseeing</option>
                  <option>Cultural Event</option><option>Historical Study</option>
                </select>
              </div>
              <button type="submit" class="btn btn-primary w-100">Register Visit</button>
              <div id="visitorRegSuccess" class="alert alert-success mt-3 d-none">✓ Visit registered successfully!</div>
            </form>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="form-card">
            <h4 class="mb-3"><i class="fas fa-star text-warning"></i> Share Feedback</h4>
            <form id="feedbackFormPortal">
              <div class="text-center mb-3" id="starRatingWidget">
                <span class="star" data-val="1">★</span><span class="star" data-val="2">★</span>
                <span class="star" data-val="3">★</span><span class="star" data-val="4">★</span>
                <span class="star" data-val="5">★</span>
              </div>
              <input type="hidden" id="ratingValue">
              <textarea class="form-control mb-3" id="feedbackComment" rows="3" placeholder="Write your experience..."></textarea>
              <button type="submit" class="btn btn-success w-100">Submit Feedback</button>
              <div id="feedbackSuccessMsg" class="alert alert-success mt-3 d-none">Thank you for your feedback!</div>
            </form>
          </div>
          <div class="table-card mt-4">
            <h5><i class="fas fa-history"></i> Your Recent Visits</h5>
            <div id="userVisitHistory" style="max-height: 250px; overflow-y: auto;">
              ${userVisits.length === 0 ? '<p class="text-muted">No past visits yet.</p>' : `<ul class="list-group list-group-flush">${userVisits.slice(-5).map(v => `<li class="list-group-item">📅 ${new Date(v.visitDate).toLocaleDateString()} — ${escapeHtml(v.purpose)} — ${escapeHtml(v.fullname)}</li>`).join('')}</ul>`}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Star Rating
  let selectedRating = 0;
  const stars = document.querySelectorAll("#starRatingWidget .star");
  const ratingHidden = document.getElementById("ratingValue");
  function updateStarsUI(val) {
    stars.forEach(star => {
      parseInt(star.getAttribute("data-val")) <= val ? star.classList.add("active") : star.classList.remove("active");
    });
  }
  stars.forEach(star => star.addEventListener("click", () => {
    selectedRating = parseInt(star.getAttribute("data-val"));
    ratingHidden.value = selectedRating;
    updateStarsUI(selectedRating);
  }));

  // Visitor Registration
  document.getElementById("visitorRegForm").addEventListener("submit", (e) => {
    e.preventDefault();
    safeAsync(async () => {
      const fd = new FormData(e.target);
      const sessionUser = getSession();
      if (!sessionUser) {
        showNotification("Session expired. Please login again.", "warning");
        navigateTo('login');
        return;
      }
      const visitorEntry = {
        id: Date.now(), fullname: fd.get("fullname"), contact: fd.get("contact"),
        email: fd.get("email"), address: fd.get("address"), visitDate: fd.get("visitDate"),
        purpose: fd.get("purpose"), timestamp: new Date().toISOString(), userId: sessionUser.id
      };
      let all = getVisitors();
      all.push(visitorEntry);
      saveVisitors(all);
      showNotification("Visit registered successfully!", "success");
      document.getElementById("visitorRegSuccess").classList.remove("d-none");
      setTimeout(() => document.getElementById("visitorRegSuccess").classList.add("d-none"), 2000);
      e.target.reset();
    });
  });

  // Feedback Submit
  document.getElementById("feedbackFormPortal").addEventListener("submit", (e) => {
    e.preventDefault();
    safeAsync(async () => {
      const ratingVal = ratingHidden.value;
      const comment = document.getElementById("feedbackComment").value;
      if (!ratingVal) return showNotification("Please select a star rating!", "warning");

      const sessionUser = getSession();
      const newFeedback = {
        id: Date.now(), rating: parseInt(ratingVal), comment,
        date: new Date().toISOString(), userEmail: sessionUser.email, userName: sessionUser.fullname
      };
      let allFeed = getFeedbacks();
      allFeed.push(newFeedback);
      saveFeedbacks(allFeed);
      showNotification("Thank you for your feedback!", "success");
      document.getElementById("feedbackComment").value = "";
      ratingHidden.value = "";
      updateStarsUI(0);
    });
  });
}

// ---------- ADMIN DASHBOARD ----------
function renderAdminDashboard() {
  let visitors = getVisitors();
  let feedbacks = getFeedbacks();
  const avgRating = feedbacks.length ? (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1) : 0;

  const dateMap = new Map();
  visitors.forEach(v => dateMap.set(v.visitDate, (dateMap.get(v.visitDate) || 0) + 1));
  const labels = Array.from(dateMap.keys()).sort();
  const counts = labels.map(l => dateMap.get(l));

  appRoot.innerHTML = `
    <div class="container mt-4">
      <div class="dashboard-header mb-4"><h3><i class="fas fa-chart-line"></i> Heritage Site Analytics Dashboard</h3></div>
      <div class="row g-4">
        <div class="col-md-4"><div class="stats-card"><h5>Total Visitors</h5><h2 id="statTotalVisitors">${visitors.length}</h2></div></div>
        <div class="col-md-4"><div class="stats-card"><h5>Total Feedback</h5><h2 id="statTotalFeedback">${feedbacks.length}</h2></div></div>
        <div class="col-md-4"><div class="stats-card"><h5>Average Rating</h5><h2 id="statAvgRating">${avgRating}</h2></div></div>
      </div>
      <div class="table-card mt-4">
        <h5 class="mb-3"><i class="fas fa-chart-bar"></i> Visitor Analytics (Per Day)</h5>
        <canvas id="adminChart" style="max-height: 300px;"></canvas>
      </div>
      <div class="table-card mt-4">
        <div class="d-flex flex-wrap gap-2 mb-3 align-items-center">
          <input type="text" id="adminSearch" class="form-control" placeholder="🔍 Search visitor name..." style="max-width:280px;">
          <button class="btn btn-success" onclick="exportAdminCSV()">Export CSV</button>
          <button class="btn btn-danger" onclick="clearAllData()">Clear Data</button>
        </div>
        <h5><i class="fas fa-table"></i> Visitor Records</h5>
        <div style="overflow-x: auto;">
          <table class="table table-hover"><thead class="table-light"><tr><th>Name</th><th>Email</th><th>Purpose</th><th>Date</th></tr></thead><tbody id="adminVisitorTableBody"></tbody></table>
        </div>
      </div>
    </div>
  `;

  const renderAdminTable = (data) => {
    const tbody = document.getElementById("adminVisitorTableBody");
    tbody.innerHTML = data.length ? data.map(v => `<tr><td>${escapeHtml(v.fullname)}</td><td>${escapeHtml(v.email)}</td><td>${escapeHtml(v.purpose)}</td><td>${new Date(v.visitDate).toLocaleDateString()}</td></tr>`).join('') : '<tr><td colspan="4" class="text-center">No records found</td></tr>';
  };
  renderAdminTable(visitors);

  // Debounced Search (Track B)
  const debouncedSearch = debounce((value) => {
    const filtered = visitors.filter(v => v.fullname.toLowerCase().includes(value.toLowerCase()));
    renderAdminTable(filtered);
  }, 300);

  document.getElementById("adminSearch").addEventListener("input", e => debouncedSearch(e.target.value));

  // Chart
  const ctx = document.getElementById("adminChart").getContext("2d");
  if (window._adminChartInstance) window._adminChartInstance.destroy();
  window._adminChartInstance = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Visitors per Day', data: counts, backgroundColor: '#0d6efd' }] },
    options: { responsive: true }
  });
}

window.exportAdminCSV = () => safeAsync(async () => {
  const visitors = getVisitors();
  let csv = "Name,Email,Purpose,Visit Date,Contact,Address\n";
  visitors.forEach(v => csv += `"${v.fullname}","${v.email}","${v.purpose}","${v.visitDate}","${v.contact || ''}","${v.address || ''}"\n`);
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = "heritage_visitors.csv";
  link.click();
  showNotification("CSV exported successfully!", "success");
});

window.clearAllData = () => {
  if (confirm("Delete ALL visitor and feedback data?")) {
    safeAsync(async () => {
      localStorage.removeItem(VISITORS_KEY);
      localStorage.removeItem(FEEDBACKS_KEY);
      showNotification("All data cleared.", "warning");
      navigateTo('dashboard');
    });
  }
};

function logout() {
  clearSession();
  showNotification("Logged out successfully.", "info");
  navigateTo('login');
}

// Initial Load
const session = getSession();
if (session) {
  if (session.role === 'admin') renderPage('dashboard');
  else renderPage('visitor_portal');
} else {
  renderPage('login');
}
renderNav();

window.navigateTo = navigateTo;
window.logout = logout;