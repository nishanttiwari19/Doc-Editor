/* ==============================================
   EDITOR.JS — Rich text editor, toolbar, autosave
   ============================================== */

const Editor = {
  docId: null,
  doc: null,
  autoSaveTimer: null,
  isDirty: false,
  findState: {
    query: '',
    matches: [],
    currentIndex: -1
  },

  async init() {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) throw new Error('Not authenticated');
      const data = await res.json();
      if (!data.authenticated) {
        window.location.href = '/login.html';
        return;
      }
    } catch (e) {
      window.location.href = '/login.html';
      return;
    }
    // Get doc ID from URL
    const params = new URLSearchParams(window.location.search);
    this.docId = params.get('id');

    if (!this.docId) {
      // Create new doc
      const newDoc = Storage.createDoc();
      this.docId = newDoc.id;
      window.history.replaceState(null, '', `editor.html?id=${this.docId}`);
    }

    this.doc = Storage.getDoc(this.docId);
    if (!this.doc) {
      window.location.href = 'dashboard.html';
      return;
    }

    this.loadDocument();
    this.bindToolbar();
    this.bindEvents();
    this.bindPageSetup();
    this.startAutoSave();
    this.updateStats();
  },

  /* ---- Load Document ---- */
  loadDocument() {
    document.getElementById('doc-title').value = this.doc.title;
    const editor = document.getElementById('editor-content');
    editor.innerHTML = this.doc.content || '';
    document.title = `${this.doc.title} — DocFlow`;
    
    // Default layout if missing
    if (!this.doc.layout) {
      this.doc.layout = {
        pageSize: 'letter',
        marginType: 'normal',
        customMargins: { top: 1, bottom: 1, left: 1, right: 1 },
        theme: 'default',
        backgroundColor: '#FFFFFF'
      };
    }
    // Handle older docs missing new layout props
    if (!this.doc.layout.theme) this.doc.layout.theme = 'default';
    if (!this.doc.layout.backgroundColor) this.doc.layout.backgroundColor = '#FFFFFF';
    
    this.applyLayout(this.doc.layout);
    
    // Set UI values
    const colorInput = document.getElementById('page-color-input');
    if (colorInput) colorInput.value = this.doc.layout.backgroundColor;
  },

  /* ---- Toolbar Bindings ---- */
  bindToolbar() {
    // execCommand buttons
    document.querySelectorAll('.toolbar-btn[data-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.cmd;
        if (cmd === 'createLink') {
          const url = prompt('Enter URL:', 'https://');
          if (url) document.execCommand(cmd, false, url);
        } else {
          document.execCommand(cmd, false, null);
        }
        this.markDirty();
        this.updateToolbarState();
        document.getElementById('editor-content').focus();
      });
    });

    // Heading select
    document.getElementById('heading-select').addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'p') {
        document.execCommand('formatBlock', false, '<p>');
      } else {
        document.execCommand('formatBlock', false, `<${val}>`);
      }
      this.markDirty();
      document.getElementById('editor-content').focus();
    });

    // Font family
    document.getElementById('font-family-select').addEventListener('change', (e) => {
      document.execCommand('fontName', false, e.target.value);
      this.markDirty();
      document.getElementById('editor-content').focus();
    });

    // Font size
    document.getElementById('font-size-select').addEventListener('change', (e) => {
      document.execCommand('fontSize', false, e.target.value);
      this.markDirty();
      document.getElementById('editor-content').focus();
    });

    // Text color
    document.getElementById('text-color-input').addEventListener('input', (e) => {
      document.execCommand('foreColor', false, e.target.value);
      this.markDirty();
    });

    // Highlight color
    const highlightColorInput = document.getElementById('highlight-color-input');
    if (highlightColorInput) {
      highlightColorInput.addEventListener('input', (e) => {
        // Fallback for hiliteColor vs backColor
        document.execCommand('hiliteColor', false, e.target.value) ||
        document.execCommand('backColor', false, e.target.value);
        this.markDirty();
      });
    }

    // Image upload
    document.getElementById('insert-image-btn').addEventListener('click', () => {
      document.getElementById('image-upload').click();
    });
    document.getElementById('image-upload').addEventListener('change', (e) => {
      this.handleImageUpload(e.target.files[0]);
    });

    // Code block
    document.getElementById('insert-code-btn').addEventListener('click', () => {
      document.execCommand('formatBlock', false, '<pre>');
      this.markDirty();
    });

    // Quote
    document.getElementById('insert-quote-btn').addEventListener('click', () => {
      document.execCommand('formatBlock', false, '<blockquote>');
      this.markDirty();
    });

    // Insert Cover Page
    const insertCoverBtn = document.getElementById('insert-cover-btn');
    if (insertCoverBtn) {
      insertCoverBtn.addEventListener('click', () => {
        this.insertCoverPage();
      });
    }

    // Page Background Color
    const pageColorInput = document.getElementById('page-color-input');
    if (pageColorInput) {
      pageColorInput.addEventListener('input', (e) => {
        this.doc.layout.backgroundColor = e.target.value;
        this.applyLayout(this.doc.layout);
        this.markDirty();
      });
    }

    // Document Themes
    const themeMenu = document.getElementById('theme-menu');
    if (themeMenu) {
      themeMenu.addEventListener('click', (e) => {
        if (e.target.classList.contains('dropdown-item')) {
          this.doc.layout.theme = e.target.dataset.theme;
          this.applyLayout(this.doc.layout);
          this.markDirty();
          themeMenu.classList.remove('active');
          App.showToast(`Theme updated to ${this.doc.layout.theme}`, 'success');
        }
      });
    }

    // Export PDF
    document.getElementById('export-pdf-btn').addEventListener('click', () => this.exportPDF());
  },

  /* ---- Cover Pages ---- */
  insertCoverPage() {
    const editor = document.getElementById('editor-content');
    
    const coverHTML = `
      <div class="doc-cover-page" style="page-break-after: always; min-height: var(--page-min-height); display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 40px;">
        <h1 style="font-size: 3em; margin-bottom: 20px;">[Document Title]</h1>
        <h2 style="font-size: 1.5em; color: var(--text-secondary); margin-bottom: 40px;">[Subtitle]</h2>
        <p style="font-size: 1.2em; color: var(--text-tertiary);">[Author Name] &bull; ${new Date().toLocaleDateString()}</p>
      </div>
      <hr style="page-break-after: always; visibility: hidden; margin: 0; padding: 0; height: 0;">
      <p><br></p>
    `;

    // Insert at the beginning of the editor content
    editor.insertAdjacentHTML('afterbegin', coverHTML);
    this.markDirty();
    App.showToast('Cover Page Inserted', 'success');
    editor.focus();
    
    // Move cursor to the title
    const firstH1 = editor.querySelector('.doc-cover-page h1');
    if (firstH1) {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(firstH1);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  },

  /* ---- Event Bindings ---- */
  bindEvents() {
    const editor = document.getElementById('editor-content');
    const titleInput = document.getElementById('doc-title');

    // Content changes
    editor.addEventListener('input', () => {
      this.markDirty();
      this.updateStats();
    });

    // Update toolbar state on selection change
    document.addEventListener('selectionchange', () => {
      this.updateToolbarState();
    });

    // Title changes
    titleInput.addEventListener('input', () => {
      this.doc.title = titleInput.value;
      document.title = `${titleInput.value} — DocFlow`;
      this.markDirty();
    });

    // Drag and drop images
    editor.addEventListener('dragover', (e) => {
      e.preventDefault();
      editor.style.outline = `2px dashed var(--accent)`;
    });
    editor.addEventListener('dragleave', () => {
      editor.style.outline = 'none';
    });
    editor.addEventListener('drop', (e) => {
      e.preventDefault();
      editor.style.outline = 'none';
      const files = e.dataTransfer.files;
      if (files.length && files[0].type.startsWith('image/')) {
        this.handleImageUpload(files[0]);
      }
    });

    // Paste images
    editor.addEventListener('paste', (e) => {
      const items = e.clipboardData.items;
      for (let item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          this.handleImageUpload(item.getAsFile());
          break;
        }
      }
    });

    // Find and Replace Bindings
    this.bindFindReplace();
  },

  /* ---- Image Upload ---- */
  handleImageUpload(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.src = e.target.result;
      img.style.maxWidth = '100%';
      img.style.borderRadius = '10px';
      img.style.margin = '16px 0';

      const editor = document.getElementById('editor-content');
      editor.focus();
      const selection = window.getSelection();
      if (selection.rangeCount) {
        const range = selection.getRangeAt(0);
        range.collapse(false);
        range.insertNode(img);
        // Move cursor after image
        range.setStartAfter(img);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        editor.appendChild(img);
      }
      this.markDirty();
      App.showToast('Image inserted', 'success');
    };
    reader.readAsDataURL(file);
  },

  /* ---- Toolbar State ---- */
  updateToolbarState() {
    const commands = ['bold', 'italic', 'underline', 'strikethrough',
                      'justifyLeft', 'justifyCenter', 'justifyRight',
                      'insertUnorderedList', 'insertOrderedList'];

    commands.forEach(cmd => {
      const btn = document.querySelector(`.toolbar-btn[data-cmd="${cmd}"]`);
      if (btn) {
        btn.classList.toggle('active', document.queryCommandState(cmd));
      }
    });
  },

  /* ---- Auto-Save ---- */
  markDirty() {
    this.isDirty = true;
    const indicator = document.getElementById('save-indicator');
    indicator.classList.add('saving');
    indicator.querySelector('.save-text').textContent = 'Saving...';
  },

  startAutoSave() {
    const interval = Storage.getPrefs().autoSaveInterval || 2000;
    this.autoSaveTimer = setInterval(() => {
      if (this.isDirty) this.save();
    }, interval);
  },

  save() {
    // Make sure we clear find highlights before saving
    this.clearFindHighlights();
    
    const editor = document.getElementById('editor-content');
    const content = editor.innerHTML;
    const wordCount = App.countWords(content);

    Storage.updateDoc(this.docId, {
      title: this.doc.title,
      content,
      wordCount,
      layout: this.doc.layout
    });

    this.isDirty = false;
    const indicator = document.getElementById('save-indicator');
    indicator.classList.remove('saving');
    indicator.querySelector('.save-text').textContent = 'Saved';
  },

  /* ---- Page Setup ---- */
  bindPageSetup() {
    const btn = document.getElementById('page-setup-btn');
    const modal = document.getElementById('page-setup-modal');
    if (!btn || !modal) return;

    const sizeSelect = document.getElementById('page-size-select');
    const marginSelect = document.getElementById('margin-select');
    const customGroup = document.getElementById('custom-margins-group');
    const applyBtn = document.getElementById('apply-page-setup-btn');

    btn.addEventListener('click', () => {
      // Load current settings into modal
      sizeSelect.value = this.doc.layout.pageSize || 'letter';
      marginSelect.value = this.doc.layout.marginType || 'normal';
      
      const cm = this.doc.layout.customMargins || { top: 1, bottom: 1, left: 1, right: 1 };
      document.getElementById('margin-top').value = cm.top;
      document.getElementById('margin-bottom').value = cm.bottom;
      document.getElementById('margin-left').value = cm.left;
      document.getElementById('margin-right').value = cm.right;

      customGroup.classList.toggle('hidden', marginSelect.value !== 'custom');
      modal.classList.add('active');
    });

    marginSelect.addEventListener('change', (e) => {
      customGroup.classList.toggle('hidden', e.target.value !== 'custom');
    });

    applyBtn.addEventListener('click', () => {
      this.doc.layout = {
        pageSize: sizeSelect.value,
        marginType: marginSelect.value,
        customMargins: {
          top: parseFloat(document.getElementById('margin-top').value) || 0,
          bottom: parseFloat(document.getElementById('margin-bottom').value) || 0,
          left: parseFloat(document.getElementById('margin-left').value) || 0,
          right: parseFloat(document.getElementById('margin-right').value) || 0
        }
      };
      
      this.applyLayout(this.doc.layout);
      this.markDirty();
      modal.classList.remove('active');
      App.showToast('Page layout applied', 'success');
    });
  },

  applyLayout(layout) {
    const editor = document.getElementById('editor-content');
    if (!editor) return;

    // Standard DPI for web is 96. 
    // Letter: 8.5 x 11 in -> 816 x 1056 px
    // A4: 8.27 x 11.69 in -> 794 x 1123 px
    // Legal: 8.5 x 14 in -> 816 x 1344 px
    const dimensions = {
      letter: { w: 816, h: 1056 },
      legal: { w: 816, h: 1344 },
      tabloid: { w: 1056, h: 1632 },
      executive: { w: 696, h: 1008 },
      a3: { w: 1123, h: 1588 },
      a4: { w: 794, h: 1123 },
      a5: { w: 559, h: 794 },
      b4: { w: 945, h: 1334 },
      b5: { w: 665, h: 945 }
    };
    
    const size = dimensions[layout.pageSize] || dimensions.letter;
    editor.style.setProperty('--page-width', `${size.w}px`);
    editor.style.setProperty('--page-min-height', `${size.h}px`);

    // Margins
    let mt, mb, ml, mr;
    if (layout.marginType === 'normal') {
      mt = mb = ml = mr = 96; // 1 inch
    } else if (layout.marginType === 'narrow') {
      mt = mb = ml = mr = 48; // 0.5 inch
    } else if (layout.marginType === 'wide') {
      mt = mb = 96; // 1 inch
      ml = mr = 192; // 2 inches
    } else {
      // Custom (inches to px)
      const cm = layout.customMargins;
      mt = (cm.top * 96);
      mb = (cm.bottom * 96);
      ml = (cm.left * 96);
      mr = (cm.right * 96);
    }

    editor.style.setProperty('--page-mt', `${mt}px`);
    editor.style.setProperty('--page-mb', `${mb}px`);
    editor.style.setProperty('--page-ml', `${ml}px`);
    editor.style.setProperty('--page-mr', `${mr}px`);

    // Background Color
    editor.style.backgroundColor = layout.backgroundColor || '#FFFFFF';

    // Theme Font and Colors
    editor.dataset.theme = layout.theme || 'default';
  },

  /* ---- Find & Replace ---- */
  bindFindReplace() {
    const toggleBtn = document.getElementById('find-replace-toggle');
    const modal = document.getElementById('find-replace-modal');
    const closeBtn = document.getElementById('close-find-replace');
    const findInput = document.getElementById('find-input');
    const replaceInput = document.getElementById('replace-input');
    const nextBtn = document.getElementById('find-next');
    const prevBtn = document.getElementById('find-prev');
    const replaceBtn = document.getElementById('replace-btn');
    const replaceAllBtn = document.getElementById('replace-all-btn');

    if (!modal) return;

    // Toggle Modal
    toggleBtn.addEventListener('click', () => {
      modal.classList.toggle('hidden');
      if (!modal.classList.contains('hidden')) {
        findInput.focus();
        this.executeFind(findInput.value);
      } else {
        this.clearFindHighlights();
      }
    });

    closeBtn.addEventListener('click', () => {
      modal.classList.add('hidden');
      this.clearFindHighlights();
    });

    // Ctrl+F shortcut
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        modal.classList.remove('hidden');
        findInput.focus();
      }
    });

    // Find Input
    findInput.addEventListener('input', () => {
      this.executeFind(findInput.value);
    });

    // Navigation
    nextBtn.addEventListener('click', () => this.navigateFind(1));
    prevBtn.addEventListener('click', () => this.navigateFind(-1));

    // Replace
    replaceBtn.addEventListener('click', () => {
      this.executeReplace(replaceInput.value, false);
    });
    replaceAllBtn.addEventListener('click', () => {
      this.executeReplace(replaceInput.value, true);
    });
  },

  executeFind(query) {
    this.clearFindHighlights();
    this.findState.query = query;
    this.findState.matches = [];
    this.findState.currentIndex = -1;

    if (!query) {
      this.updateFindUI();
      return;
    }

    const editor = document.getElementById('editor-content');
    
    // We'll use the browser's window.find() to highlight matches for a visually robust solution
    // However, window.find modifies selection. To preserve DOM cleanly without injecting 
    // too many span tags manually, we temporarily inject spans, then remove them on save.
    
    this.highlightText(editor, query);
    
    this.findState.matches = Array.from(editor.querySelectorAll('.find-highlight'));
    if (this.findState.matches.length > 0) {
      this.findState.currentIndex = 0;
      this.updateActiveMatch();
    }
    this.updateFindUI();
  },

  highlightText(node, query) {
    // Simple text node traversal and replacement
    if (node.nodeType === 3) { // Text node
      const val = node.nodeValue;
      const index = val.toLowerCase().indexOf(query.toLowerCase());
      if (index >= 0) {
        const span = document.createElement('span');
        span.className = 'find-highlight';
        span.textContent = val.substring(index, index + query.length);
        
        const after = document.createTextNode(val.substring(index + query.length));
        node.nodeValue = val.substring(0, index);
        node.parentNode.insertBefore(span, node.nextSibling);
        node.parentNode.insertBefore(after, span.nextSibling);
      }
    } else if (node.nodeType === 1 && node.childNodes && !/(script|style|span)/i.test(node.tagName)) {
      for (let i = 0; i < node.childNodes.length; i++) {
        this.highlightText(node.childNodes[i], query);
      }
    }
  },

  clearFindHighlights() {
    const editor = document.getElementById('editor-content');
    const highlights = editor.querySelectorAll('.find-highlight');
    highlights.forEach(span => {
      const parent = span.parentNode;
      parent.replaceChild(document.createTextNode(span.textContent), span);
      parent.normalize(); // merge text nodes
    });
  },

  navigateFind(direction) {
    const { matches, currentIndex } = this.findState;
    if (!matches.length) return;

    let nextIndex = currentIndex + direction;
    if (nextIndex >= matches.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = matches.length - 1;

    this.findState.currentIndex = nextIndex;
    this.updateActiveMatch();
    this.updateFindUI();
  },

  updateActiveMatch() {
    const { matches, currentIndex } = this.findState;
    matches.forEach((el, i) => {
      el.classList.toggle('active', i === currentIndex);
      if (i === currentIndex) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  },

  updateFindUI() {
    const { matches, currentIndex } = this.findState;
    const countEl = document.getElementById('find-count');
    if (countEl) {
      countEl.textContent = matches.length ? `${currentIndex + 1}/${matches.length}` : '0/0';
    }
  },

  executeReplace(replaceText, all) {
    const { matches, currentIndex } = this.findState;
    if (!matches.length) return;

    if (all) {
      matches.forEach(el => {
        el.textContent = replaceText;
        el.classList.remove('find-highlight', 'active');
      });
      this.findState.matches = [];
      this.findState.currentIndex = -1;
    } else {
      if (currentIndex >= 0 && currentIndex < matches.length) {
        const el = matches[currentIndex];
        el.textContent = replaceText;
        el.classList.remove('find-highlight', 'active');
        this.findState.matches.splice(currentIndex, 1);
        if (this.findState.currentIndex >= this.findState.matches.length) {
          this.findState.currentIndex = 0;
        }
        this.updateActiveMatch();
      }
    }
    
    // Normalize and trigger save
    const editor = document.getElementById('editor-content');
    editor.normalize();
    this.updateFindUI();
    this.markDirty();
  },

  /* ---- Stats ---- */
  updateStats() {
    const editor = document.getElementById('editor-content');
    const text = editor.innerText || '';
    const words = App.countWords(editor.innerHTML);
    const chars = text.replace(/\s/g, '').length;

    document.getElementById('word-count').textContent = `${words} word${words !== 1 ? 's' : ''}`;
    document.getElementById('char-count').textContent = `${chars} character${chars !== 1 ? 's' : ''}`;
    document.getElementById('reading-time').textContent = App.readingTime(words);
  },

  /* ---- PDF Export ---- */
  exportPDF() {
    App.showToast('Preparing PDF...', 'info');
    setTimeout(() => window.print(), 300);
  }
};

document.addEventListener('DOMContentLoaded', () => Editor.init());
