(function () {
  'use strict';

  function ready(callback) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else {
      callback();
    }
  }

  function initNavigation() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.site-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });

    var current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    nav.querySelectorAll('a').forEach(function (link) {
      var href = (link.getAttribute('href') || '').toLowerCase();
      if (href === current) {
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  function renderStorageNotice() {
    var estate = window.EverclipEstate;
    if (!estate) return;
    var notice = estate.storageNotice;
    if (!notice) return;

    var region = document.querySelector('[data-storage-notice]');
    if (!region) {
      region = document.createElement('div');
      region.className = 'notice';
      region.setAttribute('data-storage-notice', '');
      region.setAttribute('role', 'status');
      var main = document.querySelector('main');
      if (main) main.insertBefore(region, main.firstChild);
      else document.body.insertBefore(region, document.body.firstChild);
    }
    region.textContent = notice;
  }

  ready(function () {
    if (window.EverclipEstate && typeof window.EverclipEstate.init === 'function') {
      window.EverclipEstate.init();
    }
    initNavigation();
    renderStorageNotice();
  });
})();
