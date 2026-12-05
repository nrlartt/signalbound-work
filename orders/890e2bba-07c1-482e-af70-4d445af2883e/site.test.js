const test=require('node:test'); const assert=require('node:assert/strict'); const {loadPage}=require('./signalbound-browser.js');

// Test the Ember Roast marketing site

test('Ember Roast site loads correctly', async () => {
  const page=await loadPage({root:__dirname});
  
  // Check basic page structure
  assert.ok(page.document.querySelector('html'), 'Page has html element');
  assert.ok(page.document.querySelector('title'), 'Page has title');
  assert.ok(page.document.querySelector('main'), 'Page has main element');
  
  // Check hero section
  const heroSection=page.document.querySelector('.hero');
  assert.ok(heroSection, 'Hero section exists');
  
  const heroTitle=page.document.querySelector('.hero h1');
  assert.ok(heroTitle, 'Hero has title');
  assert.equal(heroTitle.textContent, 'Artisan Coffee, Delivered to Your Door', 'Hero title is correct');
  
  // Check features section
  const featuresSection=page.document.querySelector('#features');
  assert.ok(featuresSection, 'Features section exists');
  
  const featureCards=page.document.querySelectorAll('.feature-card');
  assert.equal(featureCards.length, 3, 'Has three feature cards');
  
  // Check pricing section
  const pricingSection=page.document.querySelector('#pricing');
  assert.ok(pricingSection, 'Pricing section exists');
  
  const pricingCards=page.document.querySelectorAll('.pricing-card');
  assert.equal(pricingCards.length, 2, 'Has two pricing cards');
  
  // Check footer
  const footer=page.document.querySelector('footer');
  assert.ok(footer, 'Footer exists');
  
  // Check mobile menu functionality
  const mobileMenuBtn=page.document.querySelector('.mobile-menu-btn');
  assert.ok(mobileMenuBtn, 'Mobile menu button exists');
  
  // Test mobile menu toggle
  await page.click('.mobile-menu-btn');
  const navMenu=page.document.querySelector('.nav-menu');
  assert.ok(navMenu.classList.contains('active'), 'Mobile menu toggles open');
  
  await page.click('.mobile-menu-btn');
  assert.ok(!navMenu.classList.contains('active'), 'Mobile menu toggles closed');
  
  // Test navigation links
  const navLinks=page.document.querySelectorAll('nav a');
  assert.equal(navLinks.length, 3, 'Has three navigation links');
  
  // Test form validation
  const emailForm=page.document.querySelector('#emailForm');
  assert.ok(emailForm, 'Email form exists');
  
  const emailInput=emailForm.querySelector('input[type="email"]');
  assert.ok(emailInput, 'Email input exists');
  
  // Test invalid email
  await page.input('input[type="email"]', 'invalid-email');
  await page.submit('#emailForm', 'button[type="submit"]');
  
  // Test valid email
  await page.input('input[type="email"]', 'test@example.com');
  await page.submit('#emailForm', 'button[type="submit"]');
  
  page.close();
});