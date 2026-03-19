/* ============================================
   Şifa Eczanesi — Main JavaScript
   - Mobile menu
   - Smooth scroll
   - Nöbetçi duty banner
   - Today highlight in hours
   - Contact form
   - Scroll-to-top
   - Fade-in animations
   ============================================ */

(function () {
  'use strict';

  // ========== Mobile Menu ==========
  const menuToggle = document.getElementById('menu-toggle');
  const navMobile = document.getElementById('nav-mobile');

  if (menuToggle && navMobile) {
    menuToggle.addEventListener('click', function () {
      const isOpen = navMobile.classList.toggle('active');
      menuToggle.classList.toggle('active');
      menuToggle.setAttribute('aria-expanded', isOpen);
      navMobile.setAttribute('aria-hidden', !isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close on backdrop click
    navMobile.addEventListener('click', function (e) {
      if (e.target === navMobile) {
        navMobile.classList.remove('active');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
        navMobile.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
    });

    // Close on link click
    navMobile.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navMobile.classList.remove('active');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
        navMobile.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      });
    });
  }

  // ========== Smooth Scroll ==========
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetId = this.getAttribute('href');
      if (targetId === '#') return;
      var target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        var headerHeight = document.querySelector('.header').offsetHeight;
        var targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 10;
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });

  // ========== Today Highlight in Hours Table ==========
  var today = new Date().getDay();
  var hoursRows = document.querySelectorAll('.hours-table tr[data-day]');
  hoursRows.forEach(function (row) {
    if (parseInt(row.getAttribute('data-day')) === today) {
      row.classList.add('today');
    }
  });

  // ========== Nöbetçi Eczane — API Integration ==========
  // CollectAPI - cached in localStorage (1 call/day max)

  var NOBETCI_CONFIG = {
    apiUrl: 'https://api.collectapi.com/health/dutyPharmacy?il=denizli&ilce=merkezefendi',
    apiKey: 'apikey 1D9ApKlOVwdzZ4qdEx2hey:1eeGTEXIKqIQQqIizjTheE',
    cacheKey: 'sifa_nobetci_cache',
    pharmacyName: 'ŞİFA ECZANESI'
  };

  // Hardcoded fallback — used ONLY if data/nobetci.json fetch fails
  var HARDCODED_DUTY_DATES = [
    "2026-03-22", "2026-04-05",
    "2026-04-19", "2026-05-03", "2026-05-17"
  ];

  // Will be populated from nobetci.json (single source of truth)
  var dutyDates = HARDCODED_DUTY_DATES;

  function formatDate(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDateTurkish(dateStr) {
    var months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];
    var parts = dateStr.split('-');
    return parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
  }

  // Check localStorage cache
  function getCachedData() {
    try {
      var cached = localStorage.getItem(NOBETCI_CONFIG.cacheKey);
      if (!cached) return null;
      var data = JSON.parse(cached);
      if (data.date === formatDate(new Date())) {
        return data; // Today's data — use cache
      }
      return null; // Stale data — need fresh fetch
    } catch (e) {
      return null;
    }
  }

  // Save to localStorage
  function cacheData(pharmacies) {
    try {
      localStorage.setItem(NOBETCI_CONFIG.cacheKey, JSON.stringify({
        date: formatDate(new Date()),
        pharmacies: pharmacies,
        timestamp: Date.now()
      }));
    } catch (e) {
      // localStorage full or unavailable — that's fine
    }
  }

  // Check if Şifa Eczanesi is on duty today
  function checkOwnDuty(pharmacies) {
    return pharmacies.some(function (p) {
      return p.name.toUpperCase().indexOf('ŞİFA') !== -1 ||
             p.name.toUpperCase().indexOf('SIFA') !== -1;
    });
  }

  // Render the on-duty pharmacy list
  function renderPharmacyList(pharmacies) {
    var listContainer = document.getElementById('nobetci-list');
    if (!listContainer || !pharmacies.length) return;

    var html = '<h4 style="margin-bottom: 1rem; color: var(--text);">📋 Bugün Nöbetçi Eczaneler <small style="color: var(--text-light);">(Merkezefendi)</small></h4>';
    html += '<div class="nobetci-pharmacy-list">';

    pharmacies.forEach(function (p) {
      var mapsUrl = 'https://maps.google.com/?q=' + encodeURIComponent(p.name + ' Denizli');
      html += '<div class="nobetci-pharmacy-item">';
      html += '<div class="nobetci-pharmacy-name">🏥 ' + capitalizeWords(p.name) + '</div>';
      html += '<div class="nobetci-pharmacy-address">' + (p.address || '') + '</div>';
      html += '<div class="nobetci-pharmacy-actions">';
      if (p.phone) {
        html += '<a href="tel:' + p.phone.replace(/[^+0-9]/g, '') + '" class="nobetci-action-btn">📞 Ara</a>';
      }
      html += '<a href="' + mapsUrl + '" target="_blank" rel="noopener" class="nobetci-action-btn">📍 Yol Tarifi</a>';
      html += '</div></div>';
    });

    html += '</div>';
    html += '<p style="margin-top: 0.75rem; font-size: var(--text-xs); color: var(--text-light);">Son güncelleme: bugün · Kaynak: CollectAPI</p>';
    listContainer.innerHTML = html;
  }

  function capitalizeWords(str) {
    return str.toLowerCase().replace(/(?:^|\s|[-(])\S/g, function (a) { return a.toUpperCase(); });
  }

  // Apply own-duty banner and status
  function applyDutyBanner(isOnDuty) {
    var banner = document.getElementById('duty-banner');
    var statusBox = document.getElementById('nobetci-status');
    var nextBox = document.getElementById('nobetci-next');

    if (isOnDuty) {
      if (banner) banner.classList.add('active');
      if (statusBox) statusBox.classList.add('active');
      if (nextBox) nextBox.innerHTML = '';
    } else {
      // Show next duty date from loaded dutyDates
      var todayStr = formatDate(new Date());
      var futureDates = dutyDates
        .filter(function (d) { return d > todayStr; })
        .sort();

      if (futureDates.length > 0 && nextBox) {
        nextBox.innerHTML = 'Bir sonraki nöbet günümüz: <strong>' + formatDateTurkish(futureDates[0]) + '</strong>';
      } else if (nextBox) {
        nextBox.innerHTML = 'Nöbet takvimimiz güncellenmektedir.';
      }
    }
  }

  // Load duty dates from nobetci.json (single source of truth)
  function loadDutyDates() {
    return fetch('data/nobetci.json')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.dutyDates && Array.isArray(data.dutyDates)) {
          dutyDates = data.dutyDates;
        }
      })
      .catch(function () {
        // JSON fetch failed — dutyDates stays as HARDCODED_DUTY_DATES
      });
  }

  // Main function
  function loadNobetciData() {
    // 0. Load duty dates from JSON first
    loadDutyDates().then(function () {
      // 1. Check cache first
      var cached = getCachedData();
      if (cached && cached.pharmacies) {
        applyDutyBanner(checkOwnDuty(cached.pharmacies));
        renderPharmacyList(cached.pharmacies);
        return; // Done — no API call needed
      }

      // 2. Fetch from API
      fetch(NOBETCI_CONFIG.apiUrl, {
        headers: {
          'authorization': NOBETCI_CONFIG.apiKey,
          'content-type': 'application/json'
        }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success && data.result) {
            cacheData(data.result);
            applyDutyBanner(checkOwnDuty(data.result));
            renderPharmacyList(data.result);
          } else {
            throw new Error('API returned no data');
          }
        })
        .catch(function () {
          // API failed — fall back to manual dates for own duty
          var todayStr = formatDate(new Date());
          var isOnDuty = dutyDates.indexOf(todayStr) !== -1;
          applyDutyBanner(isOnDuty);
        });
    });
  }

  loadNobetciData();

  // ========== Contact Form ==========
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var formStatus = document.getElementById('form-status');
      var submitBtn = document.getElementById('btn-contact-submit');

      // Simple validation
      var name = document.getElementById('contact-name').value.trim();
      var message = document.getElementById('contact-message').value.trim();

      if (!name || !message) {
        formStatus.className = 'form-status error';
        formStatus.textContent = 'Lütfen gerekli alanları doldurunuz.';
        return;
      }

      // Disable button
      submitBtn.disabled = true;
      submitBtn.textContent = 'Gönderiliyor...';

      // Submit via Formspree
      var formData = new FormData(contactForm);

      fetch(contactForm.action, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          if (response.ok) {
            formStatus.className = 'form-status success';
            formStatus.textContent = 'Mesajınız başarıyla gönderildi! En kısa sürede dönüş yapacağız.';
            contactForm.reset();
          } else {
            throw new Error('Form submission failed');
          }
        })
        .catch(function () {
          formStatus.className = 'form-status error';
          formStatus.textContent = 'Mesaj gönderilemedi. Lütfen bizi telefonla arayınız.';
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = '✉️ Mesaj Gönder';
        });
    });
  }

  // ========== Scroll to Top ==========
  var scrollTopBtn = document.getElementById('scroll-top');
  if (scrollTopBtn) {
    window.addEventListener('scroll', function () {
      if (window.pageYOffset > 600) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    });

    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ========== Fade-In on Scroll ==========
  var fadeElements = document.querySelectorAll('.fade-in');

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    fadeElements.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    // Fallback: show all immediately
    fadeElements.forEach(function (el) {
      el.classList.add('visible');
    });
  }

})();
