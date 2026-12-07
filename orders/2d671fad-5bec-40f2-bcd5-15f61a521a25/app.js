document.addEventListener('DOMContentLoaded', function () {
  const productButtons = Array.from(document.querySelectorAll('.product-jump'));
  const status = document.getElementById('interaction-status');

  productButtons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      const targetId = button.getAttribute('data-scroll-target');
      const target = document.getElementById(targetId);
      if (!target) return;
      const heading = target.querySelector('h3');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (heading) heading.focus({ preventScroll: true });
      status.textContent = 'Showing ' + heading.textContent + ' details.';
    });

    button.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = (index + direction + productButtons.length) % productButtons.length;
      productButtons[nextIndex].focus();
    });
  });

  document.querySelectorAll('.faq-trigger').forEach(function (button) {
    button.addEventListener('click', function () {
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      if (!answer) return;
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
    });
  });
});
