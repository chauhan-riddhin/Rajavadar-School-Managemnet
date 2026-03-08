// Login functionality with improved error handling
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const role = document.getElementById('role').value;

    // Show loading state
    const loginBtn = document.querySelector('.login-btn');
    const originalText = loginBtn.textContent;
    loginBtn.textContent = 'Logging in...';
    loginBtn.disabled = true;

    if (!username || !password || !role) {
        showError('Please fill in all fields');
        loginBtn.textContent = originalText;
        loginBtn.disabled = false;
        return;
    }

    try {
        console.log('Attempting login with:', { username, role }); // Debug log

        const response = await api.login(username, password, role);
        console.log('Login response:', response); // Debug log

        if (response && response.success) {
            const userRole = (response.role || role).toLowerCase();
            // Store user data
            localStorage.setItem('user', JSON.stringify({
                ...response.user,
                role: userRole
            }));

            // Log activity asynchronously
            try {
                api.addActivity(userRole, 'Login', `${response.user?.name || username} logged in successfully.`);
            } catch (e) { console.error('Failed to log activity', e); }

            showSuccess('Login successful! Redirecting...');

            // Redirect based on role
            setTimeout(() => {
                switch (userRole) {
                    case 'admin':
                        window.location.href = 'admin/dashboard.html';
                        break;
                    case 'teacher':
                        window.location.href = 'teacher/dashboard.html';
                        break;
                    case 'student':
                        window.location.href = 'student/dashboard.html';
                        break;
                    default:
                        window.location.href = 'index.html';
                }
            }, 1000);
        } else {
            showError(response?.error || 'Invalid credentials');
            loginBtn.textContent = originalText;
            loginBtn.disabled = false;
        }
    } catch (error) {
        console.error('Login error:', error);
        showError('Connection error. Please check if the API URL is correct.');
        loginBtn.textContent = originalText;
        loginBtn.disabled = false;
    }
});

function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
    errorEl.style.background = '#ff4757';

    setTimeout(() => {
        errorEl.style.display = 'none';
    }, 5000);
}

function showSuccess(message) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
    errorEl.style.background = '#00b894';

    setTimeout(() => {
        errorEl.style.display = 'none';
    }, 3000);
}

// Test connection on page load
window.addEventListener('load', async () => {
    try {
        console.log('Testing API connection...');
        const status = await api.getStatus();
        console.log('API Status:', status);

        if (status && status.needsInitialization) {
            console.log('System needs initialization');
            // Optionally show a message to admin
        }
    } catch (error) {
        console.error('API connection test failed:', error);
    }
});