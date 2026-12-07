document.addEventListener('DOMContentLoaded', function () {
  const backToTop = document.getElementById('back-to-top');
  const top = document.getElementById('top');
  const status = document.getElementById('site-status');

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      const hash = link.getAttribute('href');
      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      window.location.hash = hash;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  backToTop.addEventListener('click', function () {
    top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    top.focus({ preventScroll: true });
    status.textContent = 'Returned to the top of the page.';
  });
});