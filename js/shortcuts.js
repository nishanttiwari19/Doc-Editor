/* ==============================================
   SHORTCUTS.JS — Keyboard shortcuts handler
   ============================================== */

document.addEventListener('DOMContentLoaded', () => {
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;

    // Only handle shortcuts when in editor
    if (!document.getElementById('editor-content')) return;

    if (ctrl) {
      switch (e.key.toLowerCase()) {
        case 's':
          e.preventDefault();
          Editor.save();
          App.showToast('Document saved', 'success');
          break;
        case 'b':
          // Bold — browser default, let execCommand handle
          break;
        case 'i':
          // Italic — browser default
          break;
        case 'u':
          // Underline — browser default
          break;
        case 'z':
          if (e.shiftKey) {
            // Redo
            e.preventDefault();
            document.execCommand('redo', false, null);
          }
          // Undo — browser default
          break;
        case 'e':
          e.preventDefault();
          Editor.exportPDF();
          break;
      }
    }

    // Update toolbar state after any key
    setTimeout(() => {
      if (typeof Editor !== 'undefined') {
        Editor.updateToolbarState();
        Editor.updateStats();
      }
    }, 10);
  });
});
