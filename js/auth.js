/* ==============================================
   AUTH.JS — Login/Signup form logic
   ============================================== */

// Auth logic is now handled entirely by the backend via Scalekit redirects.
// If the user clicks the Scalekit button, they go to /api/auth/login.
document.addEventListener('DOMContentLoaded', () => {
  // Check URL hash for auth errors
  const params = new URLSearchParams(window.location.search);
  if (params.get('error')) {
    App.showToast(params.get('error'), 'error');
  }
});
