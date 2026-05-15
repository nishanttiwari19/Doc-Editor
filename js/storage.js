/* ==============================================
   STORAGE.JS — localStorage Document Manager
   CRUD operations, auto-save, dummy data
   ============================================== */

const Storage = {
  DOCS_KEY: 'doceditor_documents',
  PREFS_KEY: 'doceditor_preferences',
  PROFILE_KEY: 'doceditor_profile',

  /* ---- Initialize with dummy data if empty ---- */
  init() {
    if (!localStorage.getItem(this.DOCS_KEY)) {
      localStorage.setItem(this.DOCS_KEY, JSON.stringify(this.getDummyDocs()));
    }
    if (!localStorage.getItem(this.PREFS_KEY)) {
      localStorage.setItem(this.PREFS_KEY, JSON.stringify({
        theme: 'light',
        sidebarCollapsed: false,
        defaultFont: 'Inter',
        autoSaveInterval: 2000,
        viewMode: 'grid'
      }));
    }
    if (!localStorage.getItem(this.PROFILE_KEY)) {
      localStorage.setItem(this.PROFILE_KEY, JSON.stringify({
        name: 'Nishant Tiwari',
        email: 'nishant@doceditor.app',
        avatar: null,
        initials: 'NT'
      }));
    }
  },

  /* ---- Documents CRUD ---- */
  getAllDocs() {
    return JSON.parse(localStorage.getItem(this.DOCS_KEY) || '[]');
  },

  getActiveDocs() {
    return this.getAllDocs().filter(d => !d.isDeleted);
  },

  getFavorites() {
    return this.getAllDocs().filter(d => d.isFavorite && !d.isDeleted);
  },

  getTrash() {
    return this.getAllDocs().filter(d => d.isDeleted);
  },

  getRecentDocs(limit = 5) {
    return this.getActiveDocs()
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, limit);
  },

  getDoc(id) {
    return this.getAllDocs().find(d => d.id === id) || null;
  },

  createDoc(title = 'Untitled Document') {
    const docs = this.getAllDocs();
    const colors = ['#6C5CE7','#00B894','#E17055','#0984E3','#FDCB6E','#E84393'];
    const newDoc = {
      id: App.uuid(),
      title,
      content: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isFavorite: false,
      isDeleted: false,
      wordCount: 0,
      color: colors[Math.floor(Math.random() * colors.length)],
      layout: {
        pageSize: 'letter',
        marginType: 'normal',
        customMargins: { top: 1, bottom: 1, left: 1, right: 1 },
        theme: 'default',
        backgroundColor: '#FFFFFF'
      }
    };
    docs.unshift(newDoc);
    this.saveDocs(docs);
    return newDoc;
  },

  updateDoc(id, updates) {
    const docs = this.getAllDocs();
    const idx = docs.findIndex(d => d.id === id);
    if (idx !== -1) {
      docs[idx] = { ...docs[idx], ...updates, updatedAt: new Date().toISOString() };
      this.saveDocs(docs);
      return docs[idx];
    }
    return null;
  },

  deleteDoc(id) {
    return this.updateDoc(id, { isDeleted: true });
  },

  restoreDoc(id) {
    return this.updateDoc(id, { isDeleted: false });
  },

  permanentDelete(id) {
    const docs = this.getAllDocs().filter(d => d.id !== id);
    this.saveDocs(docs);
  },

  duplicateDoc(id) {
    const original = this.getDoc(id);
    if (!original) return null;
    const docs = this.getAllDocs();
    const copy = {
      ...original,
      id: App.uuid(),
      title: original.title + ' (Copy)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isFavorite: false,
      isDeleted: false
    };
    docs.unshift(copy);
    this.saveDocs(docs);
    return copy;
  },

  toggleFavorite(id) {
    const doc = this.getDoc(id);
    if (doc) return this.updateDoc(id, { isFavorite: !doc.isFavorite });
    return null;
  },

  renameDoc(id, newTitle) {
    return this.updateDoc(id, { title: newTitle });
  },

  searchDocs(query) {
    const q = query.toLowerCase();
    return this.getActiveDocs().filter(d =>
      d.title.toLowerCase().includes(q) ||
      (d.content && d.content.replace(/<[^>]*>/g, '').toLowerCase().includes(q))
    );
  },

  saveDocs(docs) {
    localStorage.setItem(this.DOCS_KEY, JSON.stringify(docs));
  },

  /* ---- Preferences ---- */
  getPrefs() {
    return JSON.parse(localStorage.getItem(this.PREFS_KEY) || '{}');
  },

  updatePrefs(updates) {
    const prefs = { ...this.getPrefs(), ...updates };
    localStorage.setItem(this.PREFS_KEY, JSON.stringify(prefs));
    return prefs;
  },

  /* ---- Profile ---- */
  getProfile() {
    return JSON.parse(localStorage.getItem(this.PROFILE_KEY) || '{}');
  },

  updateProfile(updates) {
    const profile = { ...this.getProfile(), ...updates };
    localStorage.setItem(this.PROFILE_KEY, JSON.stringify(profile));
    return profile;
  },

  /* ---- Dummy Documents ---- */
  getDummyDocs() {
    const now = new Date();
    const ago = (h) => new Date(now - h * 3600000).toISOString();

    return [
      {
        id: App.uuid(),
        title: 'Project Roadmap 2026',
        content: '<h1>Project Roadmap 2026</h1><p>This document outlines our strategic goals and milestones for the year ahead. Our team is focused on delivering exceptional products that delight users.</p><h2>Q1 Goals</h2><ul><li>Launch new editor features</li><li>Improve performance by 40%</li><li>Expand to 3 new markets</li></ul><h2>Q2 Goals</h2><ul><li>Release collaboration features</li><li>Mobile app beta launch</li><li>Reach 100K active users</li></ul><p>Each milestone has been carefully planned with input from all stakeholders to ensure alignment with our company vision.</p>',
        createdAt: ago(48),
        updatedAt: ago(2),
        isFavorite: true,
        isDeleted: false,
        wordCount: 82,
        color: '#6C5CE7'
      },
      {
        id: App.uuid(),
        title: 'Meeting Notes — Product Sync',
        content: '<h1>Meeting Notes — Product Sync</h1><p><strong>Date:</strong> May 12, 2026</p><p><strong>Attendees:</strong> Nishant, Priya, Rahul, Ankit</p><h2>Agenda</h2><ul><li>Sprint review</li><li>Upcoming features discussion</li><li>Bug triage</li></ul><h2>Key Decisions</h2><ol><li>Prioritize editor performance fixes</li><li>Delay analytics dashboard to Q3</li><li>Hire 2 more frontend engineers</li></ol><h2>Action Items</h2><ul><li>Nishant: Prepare technical spec by Friday</li><li>Priya: Update design system components</li><li>Rahul: Set up staging environment</li></ul>',
        createdAt: ago(24),
        updatedAt: ago(5),
        isFavorite: false,
        isDeleted: false,
        wordCount: 78,
        color: '#00B894'
      },
      {
        id: App.uuid(),
        title: 'Design System Guidelines',
        content: '<h1>Design System Guidelines</h1><p>Our design system ensures consistency across all products. Follow these guidelines for every new component.</p><h2>Colors</h2><p>Use our curated palette of 6 primary colors. Never use raw hex values outside the system.</p><h2>Typography</h2><p>Primary font: <strong>Inter</strong> for body text. <strong>Poppins</strong> for headings. Maintain a clear hierarchy with consistent sizing.</p><h2>Spacing</h2><p>Use the 4px grid system. All margins and paddings should be multiples of 4px for visual harmony.</p><h2>Components</h2><p>Every component should be accessible, responsive, and support both light and dark themes.</p>',
        createdAt: ago(72),
        updatedAt: ago(12),
        isFavorite: true,
        isDeleted: false,
        wordCount: 95,
        color: '#E17055'
      },
      {
        id: App.uuid(),
        title: 'Q2 Marketing Strategy',
        content: '<h1>Q2 Marketing Strategy</h1><h2>Overview</h2><p>Our Q2 strategy focuses on organic growth, content marketing, and strategic partnerships.</p><h2>Channels</h2><ol><li><strong>Content Marketing:</strong> Publish 12 blog posts, 4 case studies</li><li><strong>Social Media:</strong> Daily posts on Twitter, LinkedIn, Instagram</li><li><strong>Email:</strong> Weekly newsletter to 50K subscribers</li><li><strong>Partnerships:</strong> Co-marketing with 3 SaaS companies</li></ol><h2>Budget</h2><p>Total Q2 budget: $45,000</p><ul><li>Content: $15,000</li><li>Paid ads: $20,000</li><li>Events: $10,000</li></ul>',
        createdAt: ago(96),
        updatedAt: ago(24),
        isFavorite: false,
        isDeleted: false,
        wordCount: 88,
        color: '#0984E3'
      },
      {
        id: App.uuid(),
        title: 'Weekly Standup Notes',
        content: '<h1>Weekly Standup Notes</h1><p><em>Week of May 10, 2026</em></p><h2>What we accomplished</h2><ul><li>Shipped dark mode toggle</li><li>Fixed 14 bugs from backlog</li><li>Completed user research interviews</li></ul><h2>What\'s next</h2><ul><li>Begin editor toolbar redesign</li><li>Performance optimization sprint</li><li>A/B test new onboarding flow</li></ul><h2>Blockers</h2><p>Waiting on API documentation from the backend team. Expected by Wednesday.</p>',
        createdAt: ago(8),
        updatedAt: ago(1),
        isFavorite: false,
        isDeleted: false,
        wordCount: 68,
        color: '#FDCB6E'
      },
      {
        id: App.uuid(),
        title: 'API Documentation Draft',
        content: '<h1>API Documentation</h1><h2>Authentication</h2><p>All API requests require a Bearer token in the Authorization header.</p><p><code>Authorization: Bearer your-api-key</code></p><h2>Endpoints</h2><h3>GET /api/documents</h3><p>Returns a list of all documents for the authenticated user.</p><h3>POST /api/documents</h3><p>Creates a new document. Required fields: <code>title</code> (string).</p><h3>PUT /api/documents/:id</h3><p>Updates an existing document. Accepts <code>title</code>, <code>content</code>, and <code>metadata</code>.</p><h3>DELETE /api/documents/:id</h3><p>Moves a document to trash. Use <code>permanent=true</code> query param for permanent deletion.</p>',
        createdAt: ago(120),
        updatedAt: ago(48),
        isFavorite: false,
        isDeleted: false,
        wordCount: 92,
        color: '#E84393'
      }
    ];
  }
};

// Initialize storage on load
document.addEventListener('DOMContentLoaded', () => Storage.init());
