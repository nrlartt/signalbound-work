const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./signalbound-browser.js');

function text(page, selector) {
  const el = page.document.querySelector(selector);
  assert.ok(el, `Expected element ${selector}`);
  return el.textContent;
}

function allText(page, selector) {
  return Array.from(page.document.querySelectorAll(selector)).map((el) => el.textContent);
}

async function seedDesign(page, design) {
  // Seed into the shared SealStudio data model and storage, then refresh the UI.
  page.window.SealStudio.designs.push(design);
  page.window.SealStudio.storageSet('sealpress:designs', page.window.SealStudio.designs.slice());
  await page.select('#status-filter', 'all');
  await page.flush();
}

test('designer updates the preview and saves, duplicates, and deletes designs', async () => {
  const page = await loadPage({ root: __dirname, page: 'designer.html' });
  try {
    await page.input('#design-name', 'Moon note');
    await page.select('#colour-select', 'burgundy');
    await page.select('#motif-select', 'moon');
    await page.select('#diameter-select', '25');
    await page.input('#initials-input', 'AB');
    await page.flush();

    const preview = text(page, '#seal-preview');
    assert.match(preview, /AB/);
    assert.match(preview, /moon/);

    await page.submit('#design-form', '#save-design-btn');
    await page.flush();

    assert.match(text(page, '#designer-status'), /Design saved/i);
    let cards = page.document.querySelectorAll('#designs-list .design-card');
    assert.equal(cards.length, 1);
    assert.match(cards[0].textContent, /Moon note/);
    assert.equal(page.isHidden('#designs-empty'), true);

    await page.click('#designs-list button[data-duplicate]');
    await page.flush();
    cards = page.document.querySelectorAll('#designs-list .design-card');
    assert.equal(cards.length, 2);

    await page.click('#designs-list button.danger[data-delete]');
    await page.flush();
    cards = page.document.querySelectorAll('#designs-list .design-card');
    assert.equal(cards.length, 1);
  } finally {
    page.close();
  }
});

test('orders calculate wax and price, seal when stock is sufficient, and reject insufficient stock', async () => {
  const page = await loadPage({ root: __dirname, page: 'orders.html' });
  try {
    await seedDesign(page, {
      id: 'd-25',
      name: 'Burgundy moon',
      colour: 'burgundy',
      motif: 'moon',
      diameter: 25,
      initials: 'AB'
    });

    await page.input('#recipient-name', 'Ada Lovelace');
    await page.select('#design-select', 'd-25');
    await page.input('#quantity-input', '10');
    await page.input('#order-date', '2026-05-01');
    await page.submit('#order-form', '#add-order-btn');
    await page.flush();

    let orderText = text(page, '#orders-list');
    assert.match(orderText, /Ada Lovelace/);
    assert.match(orderText, /Wax:\s*19\.8\s*g/);
    assert.match(orderText, /Price:\s*25\.00\s*EUR/);
    assert.match(orderText, /Status:\s*pending/i);

    await page.click('#orders-list button[data-seal]');
    await page.flush();

    assert.match(text(page, '#orders-status'), /Order sealed/i);
    orderText = text(page, '#orders-list');
    assert.match(orderText, /Status:\s*sealed/i);

    // Burgundy starts at 120g and 19.8g was used, leaving 100.2g.
    // A 30mm order of 50 seals needs 143g (50 * 2.6 * 1.1, rounded up to 0.1g).
    await seedDesign(page, {
      id: 'd-30',
      name: 'Large burgundy',
      colour: 'burgundy',
      motif: 'rose',
      diameter: 30,
      initials: 'CD'
    });

    await page.input('#recipient-name', 'Grace Hopper');
    await page.select('#design-select', 'd-30');
    await page.input('#quantity-input', '50');
    await page.input('#order-date', '2026-05-02');
    await page.submit('#order-form', '#add-order-btn');
    await page.flush();

    const beforeSeal = text(page, '#orders-list');
    assert.match(beforeSeal, /Grace Hopper/);
    assert.match(beforeSeal, /Wax:\s*143\s*g/);

    // Click the seal button for the pending (insufficient stock) order.
    const sealButtons = page.document.querySelectorAll('#orders-list button[data-seal]');
    assert.ok(sealButtons.length >= 1, 'Expected a seal button for the pending order');
    await page.click('#orders-list button[data-seal]');
    await page.flush();

    assert.match(text(page, '#orders-status'), /Insufficient wax stock/i);
    const afterReject = text(page, '#orders-list');
    // The large order must remain pending.
    assert.match(afterReject, /Grace Hopper[\s\S]*Status:\s*pending/i);
  } finally {
    page.close();
  }
});

test('cancelling a sealed order does not restore used wax and status filter works', async () => {
  const page = await loadPage({ root: __dirname, page: 'orders.html' });
  try {
    page.window.SealStudio.supplies.burgundy = 50;
    page.window.SealStudio.storageSet('sealpress:supplies', Object.assign({}, page.window.SealStudio.supplies));

    await seedDesign(page, {
      id: 'd-cancel',
      name: 'Seal test',
      colour: 'burgundy',
      motif: 'key',
      diameter: 25,
      initials: 'ZZ'
    });

    await page.input('#recipient-name', 'Cancel Case');
    await page.select('#design-select', 'd-cancel');
    await page.input('#quantity-input', '10');
    await page.input('#order-date', '2026-06-01');
    await page.submit('#order-form', '#add-order-btn');
    await page.flush();

    await page.click('#orders-list button[data-seal]');
    await page.flush();
    assert.match(text(page, '#orders-list'), /Status:\s*sealed/i);

    const afterSeal = page.window.SealStudio.supplies.burgundy;
    assert.equal(afterSeal, 30.2);

    await page.click('#orders-list button[data-cancel]');
    await page.flush();
    assert.match(text(page, '#orders-status'), /Order cancelled/i);
    assert.match(text(page, '#orders-list'), /Status:\s*cancelled/i);
    assert.equal(page.window.SealStudio.supplies.burgundy, 30.2);

    await page.select('#status-filter', 'sealed');
    await page.flush();
    assert.equal(page.isHidden('#orders-empty'), false);
    assert.doesNotMatch(text(page, '#orders-empty'), /Cancel Case/);

    await page.select('#status-filter', 'cancelled');
    await page.flush();
    assert.match(text(page, '#orders-list'), /Cancel Case/);
  } finally {
    page.close();
  }
});

test('supplies page adds a restock, shows movement history, and flags low stock', async () => {
  const page = await loadPage({ root: __dirname, page: 'supplies.html' });
  try {
    // Make one colour low to verify the flag.
    page.window.SealStudio.supplies.rose = 10;
    page.window.SealStudio.storageSet('sealpress:supplies', Object.assign({}, page.window.SealStudio.supplies));
    // Re-render by triggering a no-op restock reset then manual re-render via form interaction isn't exposed;
    // instead reload state through a restock that also exercises the UI.
    await page.select('#restock-colour', 'burgundy');
    await page.input('#restock-amount', '25');
    await page.submit('#restock-form', '#add-restock-btn');
    await page.flush();

    assert.match(text(page, '#supplies-status'), /Restock added/i);
    const suppliesText = text(page, '#supplies-list');
    assert.match(suppliesText, /Burgundy/);
    assert.match(suppliesText, /145\s*g/);

    // Low stock flag for rose (10g) should be visible after render.
    assert.match(suppliesText, /Rose/);
    assert.match(suppliesText, /Low stock/);

    const movementsText = text(page, '#movements-list');
    assert.match(movementsText, /restock/i);
    assert.match(movementsText, /Burgundy/);
    assert.match(movementsText, /25\s*g/);
    assert.equal(page.isHidden('#movements-empty'), true);
  } finally {
    page.close();
  }
});
