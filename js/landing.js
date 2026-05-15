/* ==============================================
   LANDING.JS — Landing page interactions
   ============================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Navbar scroll effect
  const nav = document.getElementById('landing-nav');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      nav.style.padding = '0.5rem 0';
      nav.style.boxShadow = 'var(--shadow-sm)';
    } else {
      nav.style.padding = '1rem 0';
      nav.style.boxShadow = 'none';
    }
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Close mobile menu if open
        const mobileNav = document.getElementById('mobile-nav');
        if (mobileNav) mobileNav.classList.remove('active');
      }
    });
  });

  // Typing animation for mockup cursor
  const cursor = document.querySelector('.mockup-cursor');
  if (cursor) {
    cursor.style.animation = 'blink 1s step-end infinite';
  }

  // ========================
  // USER REVIEWS SYSTEM
  // ========================
  const REVIEWS_KEY = 'doceditor_reviews';
  let selectedRating = 0;

  // Seed default reviews if none exist
  function seedReviews() {
    if (!localStorage.getItem(REVIEWS_KEY)) {
      const now = new Date();
      const seed = [
        {
          id: 1,
          name: 'Meera Patel',
          role: 'UX Researcher',
          rating: 5,
          text: 'DocFlow has completely transformed how I write research reports. The auto-save feature alone has saved me countless hours. Highly recommended!',
          date: new Date(now - 3 * 86400000).toISOString(),
          color: '#6C5CE7'
        },
        {
          id: 2,
          name: 'Arjun Singh',
          role: 'Software Engineer',
          rating: 4,
          text: 'Clean interface, fast performance, and the dark mode is gorgeous. Would love to see more export options in the future.',
          date: new Date(now - 7 * 86400000).toISOString(),
          color: '#00B894'
        },
        {
          id: 3,
          name: 'Sarah Chen',
          role: 'Content Strategist',
          rating: 5,
          text: 'I switched from Google Docs and never looked back. The formatting toolbar is intuitive and the PDF export looks professional. Love it!',
          date: new Date(now - 14 * 86400000).toISOString(),
          color: '#E17055'
        }
      ];
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(seed));
    }
  }

  function getReviews() {
    return JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]');
  }

  function saveReview(review) {
    const reviews = getReviews();
    reviews.unshift(review);
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  }

  // Render reviews
  function renderReviews() {
    const list = document.getElementById('reviews-list');
    const empty = document.getElementById('reviews-empty');
    if (!list) return;

    // Clear existing cards (keep empty state)
    list.querySelectorAll('.review-card').forEach(el => el.remove());

    const reviews = getReviews();

    if (reviews.length === 0) {
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    reviews.forEach((review, i) => {
      const card = document.createElement('div');
      card.className = 'review-card';
      card.style.animationDelay = `${i * 0.08}s`;

      const initials = review.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
      const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
      const timeAgo = App.formatDate(review.date);

      card.innerHTML = `
        <div class="review-card-header">
          <div class="review-card-author">
            <div class="avatar" style="background:linear-gradient(135deg, ${review.color || '#6C5CE7'}, ${lightenColor(review.color || '#6C5CE7')})">${initials}</div>
            <div>
              <strong>${escapeHTML(review.name)}</strong>
              <span>${escapeHTML(review.role || 'User')}</span>
            </div>
          </div>
          <div class="review-card-stars">${stars}</div>
        </div>
        <p class="review-card-text">"${escapeHTML(review.text)}"</p>
        <div class="review-card-date">${timeAgo}</div>
      `;
      list.appendChild(card);
    });
  }

  // Simple color lightener for avatar gradient
  function lightenColor(hex) {
    const colors = {
      '#6C5CE7': '#A78BFA', '#00B894': '#55EFC4', '#E17055': '#FDCB6E',
      '#0984E3': '#74B9FF', '#FDCB6E': '#FFEAA7', '#E84393': '#FD79A8'
    };
    return colors[hex] || '#A78BFA';
  }

  // Escape HTML to prevent XSS
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Star rating interaction
  const starContainer = document.getElementById('star-rating');
  if (starContainer) {
    const stars = starContainer.querySelectorAll('.star-btn');

    stars.forEach(star => {
      // Hover effect
      star.addEventListener('mouseenter', () => {
        const rating = parseInt(star.dataset.rating);
        stars.forEach(s => {
          s.classList.toggle('active', parseInt(s.dataset.rating) <= rating);
        });
      });

      // Click to set
      star.addEventListener('click', () => {
        selectedRating = parseInt(star.dataset.rating);
        stars.forEach(s => {
          s.classList.toggle('active', parseInt(s.dataset.rating) <= selectedRating);
        });
      });
    });

    // Reset on mouse leave (show selected)
    starContainer.addEventListener('mouseleave', () => {
      stars.forEach(s => {
        s.classList.toggle('active', parseInt(s.dataset.rating) <= selectedRating);
      });
    });
  }

  // Form submission via Formspree (AJAX)
  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('review-name').value.trim();
      const role = document.getElementById('review-role').value.trim();
      const text = document.getElementById('review-text').value.trim();

      if (!name || !text) {
        App.showToast('Please fill in your name and review', 'error');
        return;
      }
      if (selectedRating === 0) {
        App.showToast('Please select a rating', 'error');
        return;
      }

      // Set the hidden rating field for Formspree
      document.getElementById('review-rating-value').value = selectedRating;

      const submitBtn = document.getElementById('review-submit-btn');
      const originalHTML = submitBtn.innerHTML;

      // Show loading state
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px;">Sending... <span class="save-dot" style="width:8px;height:8px;border-radius:50%;background:white;animation:pulseGlow 1s infinite;"></span></span>';

      try {
        // Send to Formspree
        const formData = new FormData(reviewForm);
        const response = await fetch(reviewForm.action, {
          method: 'POST',
          body: formData,
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          // Save locally for instant display
          const gradientColors = ['#6C5CE7','#00B894','#E17055','#0984E3','#FDCB6E','#E84393'];
          const review = {
            id: Date.now(),
            name,
            role: role || 'User',
            rating: selectedRating,
            text,
            date: new Date().toISOString(),
            color: gradientColors[Math.floor(Math.random() * gradientColors.length)]
          };

          saveReview(review);
          renderReviews();

          // Reset form
          reviewForm.reset();
          selectedRating = 0;
          document.getElementById('review-rating-value').value = 0;
          document.querySelectorAll('.star-btn').forEach(s => s.classList.remove('active'));

          // Success feedback
          const formCard = document.querySelector('.review-form-card');
          formCard.classList.add('review-submitted');
          setTimeout(() => formCard.classList.remove('review-submitted'), 600);

          App.showToast('Review submitted! Thank you 🎉', 'success');
        } else {
          throw new Error('Submission failed');
        }
      } catch (err) {
        App.showToast('Could not send review. Please try again.', 'error');
      } finally {
        // Restore button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHTML;
      }
    });
  }

  // Initialize reviews
  seedReviews();
  renderReviews();
});
