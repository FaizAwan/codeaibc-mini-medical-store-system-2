/* Login page logic */
(async function () {
  await DB.seed();

  // If already logged in, go to dashboard
  if (Auth.getSession()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!username.trim() || !password) {
      errorBox.textContent = 'Please enter username and password.';
      errorBox.classList.remove('hidden');
      return;
    }

    const result = await Auth.login(username, password);
    if (result.ok) {
      window.location.href = 'dashboard.html';
    } else {
      errorBox.textContent = result.message;
      errorBox.classList.remove('hidden');
    }
  });
})();