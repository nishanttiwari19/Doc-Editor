/* ==============================================
   DASHBOARD.JS — Document management & UI logic
   ============================================== */

const Dashboard = {
  currentFilter: 'all',
  contextDocId: null,
  viewMode: 'grid',

  async init() {
    this.viewMode = Storage.getPrefs().viewMode || 'grid';
    this.bindEvents();
    this.updateProfile();
    this.showSkeletons();
    // Simulate loading
    setTimeout(() => {
      this.hideSkeletons();
      this.renderDocs();
      this.updateCounts();
    }, 600);
  },

  bindEvents() {
    // New doc buttons
    document.getElementById('new-doc-btn').addEventListener('click', () => this.createNewDoc());
    document.getElementById('create-doc-card').addEventListener('click', () => this.createNewDoc());
    const emptyBtn = document.getElementById('empty-create-btn');
    if (emptyBtn) emptyBtn.addEventListener('click', () => this.createNewDoc());

    // Upload doc buttons
    const fileInput = document.getElementById('doc-upload-input');
    document.getElementById('upload-doc-btn').addEventListener('click', () => fileInput.click());
    document.getElementById('upload-doc-card').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) {
        this.handleFileUpload(e.target.files[0]);
        e.target.value = ''; // reset so same file can be re-uploaded
      }
    });

    // Templates
    document.querySelectorAll('.template-card').forEach(card => {
      card.addEventListener('click', () => {
        this.createFromTemplate(card.dataset.template);
      });
    });

    // Sidebar filters
    document.querySelectorAll('.sidebar-item[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-item').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentFilter = btn.dataset.filter;
        this.updateSectionTitle();
        this.renderDocs();
      });
    });

    // Sidebar toggle
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      const main = document.querySelector('.dash-main');
      if (window.innerWidth <= 1024) {
        sidebar.classList.toggle('active');
      } else {
        sidebar.classList.toggle('collapsed');
        main.classList.toggle('expanded');
      }
    });

    // Search
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', App.debounce((e) => {
        this.renderDocs(e.target.value);
      }, 250));
    }

    // View toggle
    document.getElementById('view-grid').addEventListener('click', () => this.setView('grid'));
    document.getElementById('view-list').addEventListener('click', () => this.setView('list'));

    // Rename modal
    document.getElementById('rename-confirm').addEventListener('click', () => this.confirmRename());
    document.getElementById('rename-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.confirmRename();
    });

    // Delete modal
    document.getElementById('delete-confirm').addEventListener('click', () => this.confirmDelete());

    // Context menu — close on outside click
    document.addEventListener('click', (e) => {
      const ctx = document.getElementById('context-menu');
      if (!ctx.contains(e.target)) ctx.classList.add('hidden');
    });

    // Close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
      const sidebar = document.getElementById('sidebar');
      const toggle = document.getElementById('sidebar-toggle');
      if (window.innerWidth <= 1024 && sidebar.classList.contains('active') &&
          !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('active');
      }
    });
  },

  /* ---- Rendering ---- */
  renderDocs(searchQuery = '') {
    let docs;
    if (searchQuery) {
      docs = Storage.searchDocs(searchQuery);
    } else {
      switch (this.currentFilter) {
        case 'favorites': docs = Storage.getFavorites(); break;
        case 'recent': docs = Storage.getRecentDocs(10); break;
        case 'trash': docs = Storage.getTrash(); break;
        default: docs = Storage.getActiveDocs();
      }
    }

    const grid = document.getElementById('docs-grid');
    const emptyState = document.getElementById('empty-state');
    const trashEmpty = document.getElementById('trash-empty');
    const createCard = document.getElementById('create-doc-card');

    // Clear existing doc cards (keep create card)
    grid.querySelectorAll('.doc-card:not(.doc-card-new)').forEach(el => el.remove());

    // Show/hide states
    const isTrash = this.currentFilter === 'trash';
    createCard.style.display = isTrash ? 'none' : '';
    const uploadCard = document.getElementById('upload-doc-card');
    if (uploadCard) uploadCard.style.display = isTrash ? 'none' : '';
    emptyState.classList.add('hidden');
    trashEmpty.classList.add('hidden');

    if (docs.length === 0) {
      if (isTrash) trashEmpty.classList.remove('hidden');
      else emptyState.classList.remove('hidden');
      return;
    }

    // Render cards
    docs.forEach((doc, i) => {
      const card = document.createElement('div');
      card.className = 'doc-card';
      card.style.animationDelay = `${i * 0.05}s`;
      card.dataset.id = doc.id;

      const preview = App.truncate(doc.content, 100);
      const timeAgo = App.formatDate(doc.updatedAt);
      const favStar = doc.isFavorite ? '<span class="doc-fav-indicator">★</span>' : '';

      card.innerHTML = `
        <div class="doc-card-color" style="background:${doc.color || '#6C5CE7'}"></div>
        <div class="doc-card-body">
          <div class="doc-card-title">${doc.title}${favStar}</div>
          <div class="doc-card-preview">${preview || 'Empty document'}</div>
          <div class="doc-card-meta">
            <span>${timeAgo}</span>
            <div class="doc-card-actions">
              <button class="btn-icon btn-sm doc-menu-btn" data-id="${doc.id}" aria-label="More actions" onclick="event.stopPropagation(); Dashboard.showContextMenu(event, '${doc.id}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;

      card.addEventListener('click', () => {
        if (doc.isDeleted) return;
        window.location.href = `editor.html?id=${doc.id}`;
      });

      grid.appendChild(card);
    });

    // Apply view mode
    grid.classList.toggle('list-view', this.viewMode === 'list');
  },

  updateCounts() {
    const all = Storage.getActiveDocs();
    const favs = Storage.getFavorites();
    const trash = Storage.getTrash();
    const totalWords = all.reduce((sum, d) => sum + (d.wordCount || 0), 0);

    document.getElementById('count-all').textContent = all.length;
    document.getElementById('count-favorites').textContent = favs.length;
    document.getElementById('count-trash').textContent = trash.length;
    document.getElementById('stat-total').textContent = all.length;
    document.getElementById('stat-words').textContent = totalWords.toLocaleString();
  },

  updateSectionTitle() {
    const titles = {
      all: ['All Documents', 'Manage and organize your documents'],
      favorites: ['Favorites', 'Your starred documents'],
      recent: ['Recent', 'Recently edited documents'],
      trash: ['Trash', 'Deleted documents']
    };
    const [title, sub] = titles[this.currentFilter] || titles.all;
    document.getElementById('section-title').textContent = title;
    document.getElementById('section-subtitle').textContent = sub;
  },

  updateProfile() {
    const profile = Storage.getProfile();
    const avatar = document.getElementById('nav-avatar');
    if (avatar && profile.initials) avatar.textContent = profile.initials;
  },

  /* ---- Actions ---- */
  createNewDoc() {
    const doc = Storage.createDoc();
    window.location.href = `editor.html?id=${doc.id}`;
  },

  showContextMenu(e, docId) {
    e.preventDefault();
    e.stopPropagation();
    this.contextDocId = docId;
    const menu = document.getElementById('context-menu');
    const doc = Storage.getDoc(docId);

    // Update favorite text
    document.getElementById('ctx-fav-text').textContent =
      doc.isFavorite ? 'Remove from Favorites' : 'Add to Favorites';

    // Show trash-specific actions
    const isTrash = doc.isDeleted;
    menu.querySelectorAll('[data-action]').forEach(btn => {
      const action = btn.dataset.action;
      if (isTrash) {
        btn.style.display = (action === 'delete' || action === 'open') ? '' : 'none';
        if (action === 'open') { btn.querySelector('span') || (btn.textContent = 'Restore'); }
      } else {
        btn.style.display = '';
      }
    });

    // Position
    menu.classList.remove('hidden');
    const x = Math.min(e.clientX, window.innerWidth - 220);
    const y = Math.min(e.clientY, window.innerHeight - 250);
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';

    // Bind actions
    menu.querySelectorAll('[data-action]').forEach(btn => {
      btn.onclick = () => {
        this.handleContextAction(btn.dataset.action);
        menu.classList.add('hidden');
      };
    });
  },

  handleContextAction(action) {
    const id = this.contextDocId;
    if (!id) return;
    const doc = Storage.getDoc(id);

    switch (action) {
      case 'open':
        if (doc.isDeleted) {
          Storage.restoreDoc(id);
          App.showToast('Document restored', 'success');
          this.renderDocs();
          this.updateCounts();
        } else {
          window.location.href = `editor.html?id=${id}`;
        }
        break;
      case 'favorite':
        Storage.toggleFavorite(id);
        App.showToast(doc.isFavorite ? 'Removed from favorites' : 'Added to favorites', 'success');
        this.renderDocs();
        this.updateCounts();
        break;
      case 'rename':
        this.openRenameModal(id);
        break;
      case 'duplicate':
        Storage.duplicateDoc(id);
        App.showToast('Document duplicated', 'success');
        this.renderDocs();
        this.updateCounts();
        break;
      case 'delete':
        if (doc.isDeleted) {
          // Permanent delete
          Storage.permanentDelete(id);
          App.showToast('Permanently deleted', 'info');
        } else {
          this.openDeleteModal(id);
        }
        this.renderDocs();
        this.updateCounts();
        break;
    }
  },

  /* ---- Modals ---- */
  openRenameModal(id) {
    const doc = Storage.getDoc(id);
    this.contextDocId = id;
    document.getElementById('rename-input').value = doc.title;
    document.getElementById('rename-modal').classList.add('active');
    setTimeout(() => document.getElementById('rename-input').focus(), 100);
  },

  confirmRename() {
    const newTitle = document.getElementById('rename-input').value.trim();
    if (newTitle && this.contextDocId) {
      Storage.renameDoc(this.contextDocId, newTitle);
      App.showToast('Document renamed', 'success');
      this.closeModal('rename-modal');
      this.renderDocs();
    }
  },

  openDeleteModal(id) {
    this.contextDocId = id;
    document.getElementById('delete-modal').classList.add('active');
  },

  confirmDelete() {
    if (this.contextDocId) {
      Storage.deleteDoc(this.contextDocId);
      App.showToast('Moved to trash', 'info');
      this.closeModal('delete-modal');
      this.renderDocs();
      this.updateCounts();
    }
  },

  closeModal(id) {
    document.getElementById(id).classList.remove('active');
  },

  /* ---- View Mode ---- */
  setView(mode) {
    this.viewMode = mode;
    Storage.updatePrefs({ viewMode: mode });
    document.getElementById('view-grid').classList.toggle('active', mode === 'grid');
    document.getElementById('view-list').classList.toggle('active', mode === 'list');
    document.getElementById('docs-grid').classList.toggle('list-view', mode === 'list');
  },

  /* ---- Skeletons ---- */
  showSkeletons() {
    document.getElementById('skeleton-grid').classList.remove('hidden');
    document.getElementById('docs-grid').classList.add('hidden');
  },

  hideSkeletons() {
    document.getElementById('skeleton-grid').classList.add('hidden');
    document.getElementById('docs-grid').classList.remove('hidden');
  },

  /* ---- File Upload ---- */
  handleFileUpload(file) {
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      App.showToast('File too large. Maximum size is 5MB.', 'error');
      return;
    }

    const ext = file.name.split('.').pop().toLowerCase();
    const supportedExts = ['txt', 'html', 'htm', 'md', 'markdown', 'docx'];
    if (!supportedExts.includes(ext)) {
      App.showToast('Unsupported file type. Use .txt, .html, .md, or .docx', 'error');
      return;
    }

    App.showToast('Processing file...', 'info');

    if (ext === 'docx') {
      this.handleDocxUpload(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        let content = e.target.result;
        const title = file.name.replace(/\.[^/.]+$/, ''); // remove extension

        // Convert markdown to basic HTML
        if (ext === 'md' || ext === 'markdown') {
          content = this.markdownToHTML(content);
        }

        // Plain text: wrap in paragraphs
        if (ext === 'txt') {
          content = content.split('\n').filter(l => l.trim())
            .map(line => `<p>${line}</p>`).join('');
        }

        this.createDocFromUpload(title, content);
      };
      reader.onerror = () => App.showToast('Error reading file', 'error');
      reader.readAsText(file);
    }
  },

  handleDocxUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof mammoth === 'undefined') {
        App.showToast('DOCX support is loading. Please try again.', 'error');
        return;
      }
      mammoth.convertToHtml({ arrayBuffer: e.target.result })
        .then(result => {
          const title = file.name.replace(/\.[^/.]+$/, '');
          this.createDocFromUpload(title, result.value);
          if (result.messages.length) {
            console.warn('Mammoth warnings:', result.messages);
          }
        })
        .catch(() => App.showToast('Error processing DOCX file', 'error'));
    };
    reader.onerror = () => App.showToast('Error reading file', 'error');
    reader.readAsArrayBuffer(file);
  },

  createDocFromUpload(title, content) {
    const doc = Storage.createDoc();
    const wordCount = App.countWords(content);
    Storage.updateDoc(doc.id, { title, content, wordCount });
    App.showToast(`"${title}" uploaded successfully!`, 'success');
    // Navigate to editor
    setTimeout(() => {
      window.location.href = `editor.html?id=${doc.id}`;
    }, 500);
  },

  // Basic markdown → HTML converter
  markdownToHTML(md) {
    let html = md;
    // Headers
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    // Bold & italic
    html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Strikethrough
    html = html.replace(/~~(.+?)~~/g, '<s>$1</s>');
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    // Inline code
    html = html.replace(/`(.+?)`/g, '<code>$1</code>');
    // Blockquotes
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
    // Unordered lists
    html = html.replace(/^[\-\*] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    // Links
    html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
    // Horizontal rules
    html = html.replace(/^---$/gm, '<hr>');
    // Paragraphs (remaining lines)
    html = html.split('\n').map(line => {
      line = line.trim();
      if (!line) return '';
      if (line.startsWith('<')) return line; // already HTML
      return `<p>${line}</p>`;
    }).join('\n');
    return html;
  },

  /* ---- Templates ---- */
  createFromTemplate(type) {
    let title = 'Untitled Document';
    let content = '';

    if (type === 'resume') {
      title = 'Resume';
      content = `
        <h1 style="text-align: center;">Jane Doe</h1>
        <p style="text-align: center;">jane.doe@example.com | (555) 123-4567 | San Francisco, CA</p>
        <hr>
        <h2>Experience</h2>
        <p><strong>Senior Software Engineer</strong> — Tech Innovators Inc.</p>
        <p><em>Jan 2022 - Present</em></p>
        <ul>
          <li>Led a team of 5 engineers to rebuild the core platform.</li>
          <li>Improved application performance by 40%.</li>
        </ul>
        <p><strong>Software Engineer</strong> — Startup XYZ</p>
        <p><em>Mar 2019 - Dec 2021</em></p>
        <ul>
          <li>Developed scalable microservices using Node.js.</li>
        </ul>
        <h2>Education</h2>
        <p><strong>B.S. in Computer Science</strong> — University of Technology (2018)</p>
      `;
    } else if (type === 'notes') {
      title = 'Meeting Notes';
      content = `
        <h1>Meeting Notes</h1>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        <p><strong>Attendees:</strong> </p>
        <hr>
        <h2>Agenda</h2>
        <ol>
          <li>Project Updates</li>
          <li>Roadmap Planning</li>
        </ol>
        <h2>Action Items</h2>
        <ul>
          <li>[ ] Alice: Send weekly report</li>
          <li>[ ] Bob: Schedule follow-up meeting</li>
        </ul>
      `;
    } else if (type === 'proposal') {
      title = 'Project Proposal';
      content = `
        <h1>Project Proposal: [Project Name]</h1>
        <h2>Executive Summary</h2>
        <p>Provide a brief overview of the project, its goals, and why it is important.</p>
        <h2>Objectives</h2>
        <ul>
          <li>Objective 1</li>
          <li>Objective 2</li>
        </ul>
        <h2>Timeline & Milestones</h2>
        <p>Expected start date: ...</p>
        <p>Expected completion: ...</p>
        <h2>Budget</h2>
        <p>Estimated budget required for this initiative.</p>
      `;
    }

    const doc = Storage.createDoc(title);
    doc.content = content;
    Storage.updateDoc(doc.id, { content: doc.content });
    
    // Redirect to editor
    window.location.href = `editor.html?id=${doc.id}`;
  }
};

document.addEventListener('DOMContentLoaded', () => Dashboard.init());
