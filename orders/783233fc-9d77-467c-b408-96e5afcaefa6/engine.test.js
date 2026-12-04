const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

// Test that the coffee selection updates the summary correctly
// This test verifies the core interaction functionality
test('coffee selection updates summary', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    // Wait for the page to fully load and ensure elements exist
    await page.flush();
    
    // Get all coffee cards
    const coffeeCards = page.document.querySelectorAll('.coffee-card');
    assert(coffeeCards.length > 0, 'Should have coffee cards');
    
    // Get the summary element
    const summaryElement = page.document.getElementById('selection-summary');
    assert(summaryElement, 'Should have a summary element');
    
    // Click on the first coffee card
    await page.click('.coffee-card:first-child');
    
    // Verify that the summary was updated
    await page.flush();
    const summaryText = summaryElement.textContent;
    assert(summaryText.includes('Selected:'), 'Summary should indicate a selected coffee');
    
    // Click on the second coffee card
    await page.click('.coffee-card:nth-child(2)');
    
    // Verify that the summary was updated again
    await page.flush();
    const newSummaryText = summaryElement.textContent;
    assert(newSummaryText.includes('Selected:'), 'Summary should indicate a selected coffee after second click');
    
  } finally {
    await page.close();
  }
});

// Test that the page renders correctly with all sections
test('page renders all required sections', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    // Check for main sections
    assert(page.document.querySelector('header'), 'Should have header');
    assert(page.document.querySelector('main'), 'Should have main content');
    assert(page.document.querySelector('footer'), 'Should have footer');
    
    // Check for hero section
    const hero = page.document.querySelector('.hero');
    assert(hero, 'Should have hero section');
    
    // Check for about section
    const aboutSection = page.document.querySelector('.about-section');
    assert(aboutSection, 'Should have about section');
    
    // Check for menu section
    const menuSection = page.document.querySelector('.menu-section');
    assert(menuSection, 'Should have menu section');
    
    // Check for brewing tips section
    const tipsSection = page.document.querySelector('.tips-section');
    assert(tipsSection, 'Should have brewing tips section');
    
    // Check for coffee cards
    const coffeeCards = page.document.querySelectorAll('.coffee-card');
    assert(coffeeCards.length === 4, 'Should have exactly 4 coffee cards');
    
    // Check for footer content
    const footer = page.document.querySelector('footer');
    assert(footer.textContent.includes('Portland'), 'Footer should contain location');
    assert(footer.textContent.includes('@'), 'Footer should contain email');
    
  } finally {
    await page.close();
  }
});

// Test that the shop button works
// This test verifies that the shop button is present and functional
// Note: Since this is a static site, we're just checking it exists
// and can be clicked without errors
test('shop button is present and clickable', async () => {
  const page = await loadPage({ root: __dirname });
  try {
    // Find the shop button
    const shopButton = page.document.querySelector('.shop-button');
    assert(shopButton, 'Should have a shop button');
    
    // Verify it has correct class and text
    assert(shopButton.classList.contains('shop-button'), 'Shop button should have correct class');
    assert(shopButton.textContent.includes('Shop'), 'Shop button should contain "Shop" text');
    
    // Test that clicking doesn't throw errors (even though it doesn't navigate)
    await page.click('.shop-button');
    
  } finally {
    await page.close();
  }
});