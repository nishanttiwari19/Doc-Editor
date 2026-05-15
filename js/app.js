/* ==============================================
   APP.JS — Global utilities, theme, navigation
   ============================================== */

const App = {
  // Initialize global features
  init() {
    this.initTheme();
    this.initScrollReveal();
    this.initMobileMenu();
    this.initToasts();
  },

  /* ---- Theme Toggle ---- */
  initTheme() {
    const saved = localStorage.getItem('doceditor_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      btn.addEventListener('click', () => this.toggleTheme());
    });
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('doceditor_theme', next);
    // Update all toggle icons
    document.querySelectorAll('.theme-icon').forEach(icon => {
      icon.textContent = next === 'dark' ? '☀️' : '🌙';
    });
  },

  /* ---- Scroll Reveal (Intersection Observer) ---- */
  initScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  },

  /* ---- Mobile Menu ---- */
  initMobileMenu() {
    const toggle = document.getElementById('mobile-menu-toggle');
    const nav = document.getElementById('mobile-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        nav.classList.toggle('active');
        toggle.classList.toggle('active');
      });
    }
  },

  /* ---- Toast System ---- */
  initToasts() {
    if (!document.querySelector('.toast-container')) {
      const container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
  },

  showToast(message, type = 'info', duration = 3000) {
    const container = document.querySelector('.toast-container');
    const icons = { 
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>', 
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', 
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' 
    };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span class="toast-msg">${message}</span>
    `;
    container.appendChild(toast);
    
    // Animate in handled by CSS, but ensure cleanup
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px) scale(0.95)';
      toast.style.transition = 'all 0.4s var(--transition-smooth)';
      setTimeout(() => toast.remove(), 400);
    }, duration);
  },

  /* ---- Utility: Generate UUID ---- */
  uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  },

  /* ---- Utility: Format Date ---- */
  formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  /* ---- Utility: Debounce ---- */
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  /* ---- Utility: Word Count ---- */
  countWords(text) {
    const clean = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return clean ? clean.split(' ').length : 0;
  },

  /* ---- Utility: Reading Time ---- */
  readingTime(wordCount) {
    const mins = Math.ceil(wordCount / 200);
    return mins < 1 ? 'Less than 1 min' : `${mins} min read`;
  },

  /* ---- Utility: Truncate ---- */
  truncate(str, len = 80) {
    if (!str) return '';
    const clean = str.replace(/<[^>]*>/g, '');
    return clean.length > len ? clean.substring(0, len) + '...' : clean;
  }
};

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());
