(() => {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof navigator === "undefined") return;
  const decode = (value) => typeof value === "string"
    ? value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", "\"").replaceAll("&#39;", "'").replaceAll("&#x27;", "'").replaceAll("&amp;", "&")
    : String(value ?? "");
  const fallback = (text) => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
    (document.body || document.documentElement).appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Copy failed");
  };
  const nativeWrite = navigator.clipboard && typeof navigator.clipboard.writeText === "function"
    ? navigator.clipboard.writeText.bind(navigator.clipboard)
    : null;
  const writeText = async (raw) => {
    const text = decode(raw);
    if (nativeWrite) {
      try { await nativeWrite(text); return; } catch { /* fall back inside sandboxed frame */ }
    }
    fallback(text);
  };
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = writeText;
    else Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  } catch { /* read-only clipboard prototype */ }
})();
(() => {
  'use strict';

  const collectionData = {
    "collection": {
      "name": "UMA love",
      "symbol": "UMAluv",
      "artist": "OneBlackCat",
      "tagline": "Spread the UMA love!",
      "chain": "Ethereum mainnet",
      "contract": "0xdf58889cddb2d9363fc26bfa7da5dd3c9a2f09f4",
      "standard": "ERC-721",
      "links": {
        "manifold": "https://manifold.xyz/@oneblackcat/p/umaluv",
        "etherscan": "https://etherscan.io/token/0xdf58889cddb2d9363fc26bfa7da5dd3c9a2f09f4",
        "umaDaoDiscord": "https://discord.gg/WGuGfu3Pmz"
      },
      "description": "\"UMA love\" is a collection by OneBlackCat based on UMA (Unidentified Mystery Animal), a CC0 character created by David Horvath & Sun-Min Kim. It was made possible with help of UMA DAO.",
      "snapshotDate": "2026-11-25",
      "snapshotSource": "Manifold collection page and Etherscan token inventory, read on the snapshot date"
    },
    "items": [
      { "slug": "uma-here", "title": "UMA here", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_here.jpg", "priceEth": "0.001", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1068497136", "sourceImage": "https://assets.manifold.xyz/optimized/55cc97a75543557ca654b03c75ca834da74eec61e2509305ddaad159cc7b5f30/w_1024.jpg" },
      { "slug": "uma-happy", "title": "UMA happy", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_happy.jpg", "priceEth": "0.008", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1067880688", "sourceImage": "https://assets.manifold.xyz/optimized/fd33a90022fd76caedda58a7805354e98f97858184891629ac3808026d1155e7/w_1024.jpg" },
      { "slug": "uma-chase", "title": "UMA chase", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_chase.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1071501552", "sourceImage": "https://assets.manifold.xyz/optimized/79560464cd256c7a5d54a6b6e2d59350ae54f6903afc0e49d1b4410d7c977b98/w_1024.jpg" },
      { "slug": "uma-fun", "title": "UMA fun", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_fun.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1071505648", "sourceImage": "https://assets.manifold.xyz/optimized/f307152dafc541da9ddc36e15cb8afd4ede595386131dfd4431e635ba3d54398/w_1024.jpg" },
      { "slug": "uma-reflections", "title": "UMA reflections", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_reflections.jpg", "priceEth": "0.08", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1071454448", "sourceImage": "https://assets.manifold.xyz/optimized/9fecb0ab4bc48194c6bd03ed8b41f4de8f1d685c4e04d336e1c83013348752ee/w_1024.jpg" },
      { "slug": "uma-being-held", "title": "UMA Being Held", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_being_held.jpg", "priceEth": "0.08", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1042266352", "sourceImage": "https://assets.manifold.xyz/optimized/834eb5a76c06d3acc7c89a65bbd2a580edf324ae916dcfecc99da3eec4ab7444/w_1024.jpg" },
      { "slug": "uma-telly", "title": "UMA telly", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_telly.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1042262256", "sourceImage": "https://assets.manifold.xyz/optimized/642dc676ae6401b1d4d5ffa70ec97b5d498c0979948855de960c93cd25be58d8/w_1024.jpg" },
      { "slug": "uma-inside", "title": "UMA inside", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_inside.jpg", "priceEth": "0.08", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1042252016", "sourceImage": "https://assets.manifold.xyz/optimized/e784ec2f8bbc8983bb8e7e76ce7452d3f41c1a3f3a5541383ec82733613b148d/w_1024.jpg" },
      { "slug": "uma-camping", "title": "UMA Camping", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_camping.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/1042280688", "sourceImage": "https://assets.manifold.xyz/optimized/8e22dfee09a400fc9a368b5588a2732f63b44a5ee1e8d0300e650d5006a72d94/w_1024.jpg" },
      { "slug": "uma-wet", "title": "UMA wet", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_wet.jpg", "priceEth": "0.008", "manifoldUrl": "https://manifold.xyz/@1167623569/id/3461738736", "sourceImage": "https://assets.manifold.xyz/optimized/88af6d9bdf506e979271f4b644feb6a8f54863c7c313afd42422e0495563f8d2/w_1024.jpg" },
      { "slug": "uma-stars", "title": "UMA stars", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_stars.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/3871613168", "sourceImage": "https://assets.manifold.xyz/optimized/6a5a470268081e4cade0bb30604708b99e20a899ce3da758c12c2bbbe0a7a526/w_1024.jpg" },
      { "slug": "uma-family", "title": "UMA family", "image": "https://raw.githubusercontent.com/OneBlackC4t/umaluv-snapshot/390a895fa6ec8d55f3554a15ed6e1c4835acd846/images/UMA_family.jpg", "priceEth": "0.01", "manifoldUrl": "https://manifold.xyz/@1167623569/id/3871615216", "sourceImage": "https://assets.manifold.xyz/optimized/cd47bbf9bea879de0cb5578f967dce00df0a7e201d51aa61f2f8ebddc4b517f8/w_1024.jpg" }
    ],
    "onchain": {
      "mintedTokenIds": [1, 2, 3, 4],
      "note": "Etherscan shows 4 minted tokens on this contract at snapshot time. Prices are the Manifold listing prices at snapshot time and may change."
    }
  };

  let COLLECTION = collectionData;
  let currentPuzzleImage = null;
  let puzzleCols = 3;
  let puzzleRows = 3;
  let moveCount = 0;
  let timerCount = 0;
  let timerInterval = null;
  let selectedPiece = null;
  let offsetX = 0;
  let offsetY = 0;
  let isDragging = false;
  let pieces = [];
  let canvasImg = null;

  function formatPrice(eth) {
    return eth + " ETH (listing price at snapshot, may change)";
  }

  function renderGallery(items) {
    const galleryGrid = document.getElementById('gallery-grid');
    galleryGrid.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('article');
      card.className = 'gallery-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'gridcell');
      card.setAttribute('aria-label', item.title);

      const wrap = document.createElement('div');
      wrap.className = 'gallery-image-wrap';

      let img = document.createElement('img');
      img.className = 'gallery-image';
      img.alt = item.title;
      img.loading = 'lazy';
      img.src = item.image;
      img.onerror = () => {
        wrap.innerHTML = '';
        const placeholder = document.createElement('div');
        placeholder.className = 'placeholder-card';
        placeholder.textContent = 'Image unavailable';
        wrap.appendChild(placeholder);
      };

      wrap.appendChild(img);

      const title = document.createElement('h3');
      title.textContent = item.title;

      card.appendChild(wrap);
      card.appendChild(title);

      card.addEventListener('click', () => openDetail(item));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' '){
          e.preventDefault();
          openDetail(item);
        }
      });

      galleryGrid.appendChild(card);
    });
  }

  function openDetail(item) {
    const detailName = document.getElementById('detail-name');
    const detailPrice = document.getElementById('detail-price');
    const detailManifold = document.getElementById('detail-manifold');
    const detailImage = document.getElementById('detail-image');

    detailName.textContent = item.title;
    detailPrice.textContent = formatPrice(item.priceEth);
    detailManifold.href = item.manifoldUrl;
    detailManifold.textContent = 'View on Manifold';
    detailImage.src = item.image;
    detailImage.alt = item.title;
    detailImage.onerror = () => {
      detailImage.src = '';
      detailImage.alt = 'Image unavailable';
      detailImage.style.display = 'none';
    };
    detailSection.hidden = false;
    closeDetailBtn.focus();
  }

  function closeDetail() {
    detailSection.hidden = true;
  }

  const closeDetailBtn = document.getElementById('close-detail');
  const detailSection = document.getElementById('detail');
  closeDetailBtn.addEventListener('click', closeDetail);
  detailSection.addEventListener('click', e => {
    if (e.target === detailSection) closeDetail();
  });

  function populateArtworkSelect(items) {
    const artworkSelect = document.getElementById('artwork-select');
    artworkSelect.innerHTML = '<option value="random">Random</option>';
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item.slug;
      option.textContent = item.title;
      artworkSelect.appendChild(option);
    });
  }

  function selectRandomItem() {
    const items = COLLECTION.items;
    return items[Math.floor(Math.random() * items.length)];
  }

  function startPuzzle() {
    const slug = artworkSelect.value;
    const parts = difficultySelect.value.split('x');
    puzzleCols = parseInt(parts[0], 10);
    puzzleRows = parseInt(parts[1], 10);

    moveCount = 0;
    timerCount = 0;
    moveCounter.textContent = '0';
    timerDisplay.textContent = '00:00';
    celebration.hidden = true;
    pieces = [];
    canvasImg = null;
    puzzleCanvas.innerHTML = '';
    previewWrapper.hidden = true;
    previewImage.src = '';

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;

    startPuzzleBtn.disabled = true;
    artworkSelect.disabled = true;
    difficultySelect.disabled = true;

    const item = selectRandomItem();
    currentPuzzleImage = item;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = item.image;
    img.onload = () => {
      canvasImg = img;
      previewImage.src = item.image;
      previewImage.alt = item.title;
      if (previewToggle.checked) previewWrapper.hidden = false;
      initPuzzleCanvas(img);
      startPuzzleBtn.disabled = false;
      artworkSelect.disabled = false;
      difficultySelect.disabled = false;
      startTimer();
    };
    img.onerror = () => {
      startPuzzleBtn.disabled = false;
      artworkSelect.disabled = false;
      difficultySelect.disabled = false;
      puzzleCanvas.innerHTML = '';
      const msg = document.createElement('p');
      msg.textContent = 'Image failed to load. Please choose another artwork.';
      puzzleCanvasArea.appendChild(msg);
    };
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      timerCount++;
      const m = Math.floor(timerCount / 60).toString().padStart(2, '0');
      const s = (timerCount % 60).toString().padStart(2, '0');
      timerDisplay.textContent = m + ':' + s;
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
  }

  function initPuzzleCanvas(img) {
    const canvas = puzzleCanvas;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;
    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
    ctx.scale(dpr, dpr);

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = displayWidth / displayHeight;

    let drawWidth, drawHeight, offsetXDraw, offsetYDraw;

    if (imgAspect > canvasAspect) {
      drawHeight = displayHeight;
      drawWidth = displayHeight * imgAspect;
      offsetXDraw = (displayWidth - drawWidth) / 2;
      offsetYDraw = 0;
    } else {
      drawWidth = displayWidth;
      drawHeight = displayWidth / imgAspect;
      offsetXDraw = 0;
      offsetYDraw = (displayHeight - drawHeight) / 2;
    }

    let cellWidth = drawWidth / puzzleCols;
    let cellHeight = drawHeight / puzzleRows;

    for (let row = 0; row < puzzleRows; row++) {
      for (let col = 0; col < puzzleCols; col++) {
        const pieceCanvas = document.createElement('canvas');
        pieceCanvas.className = 'puzzle-piece';
        pieceCanvas.width = cellWidth;
        pieceCanvas.height = cellHeight;
        pieceCanvas.style.position = 'absolute';
        pieceCanvas.style.left = (col * cellWidth) + 'px';
        pieceCanvas.style.top = (row * cellHeight) + 'px';
        pieceCanvas.style.cursor = 'grab';
        pieceCanvas.style.touchAction = 'none';

        const pctx = pieceCanvas.getContext('2d');
        pctx.drawImage(
          img,
          offsetXDraw + col * cellWidth,
          offsetYDraw + row * cellHeight,
          cellWidth,
          cellHeight,
          0,
          0,
          cellWidth,
          cellHeight
        );

        pieceCanvas.pieceX = col;
        pieceCanvas.pieceY = row;
        pieceCanvas.targetCol = col;
        pieceCanvas.targetRow = row;
        pieceCanvas.originalLeft = col * cellWidth;
        pieceCanvas.originalTop = row * cellHeight;
        pieceCanvas.currentLeft = col * cellWidth;
        pieceCanvas.currentTop = row * cellHeight;
        pieceCanvas.dragging = false;

        pieceCanvas.addEventListener('mousedown', startDrag);
        pieceCanvas.addEventListener('touchstart', startDrag, { passive: false });

        canvas.parentElement.appendChild(pieceCanvas);
        pieces.push(pieceCanvas);
      }
    }

    shufflePieces();
  }

  function shufflePieces() {
    const container = puzzleCanvas.parentElement;
    const shuffled = pieces.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    shuffled.forEach(piece => {
      piece.style.left = (Math.random() * (puzzleCanvas.clientWidth - piece.width)) + 'px';
      piece.style.top = (Math.random() * (puzzleCanvas.clientHeight - piece.height)) + 'px';
      container.appendChild(piece);
    });
  }

  function getClientPosition(e) {
    if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  }

  function startDrag(e) {
    const piece = e.target.closest('.puzzle-piece');
    if (!piece) return;
    selectedPiece = piece;
    isDragging = true;
    piece.dragging = true;
    piece.style.cursor = 'grabbing';
    let pos = getClientPosition(e);
    let rect = piece.getBoundingClientRect();
    offsetX = pos.x - rect.left;
    offsetY = pos.y - rect.top;
    piece.style.zIndex = '100';
    e.preventDefault();
  }

  function moveDrag(e) {
    if (!isDragging || !selectedPiece) return;
    e.preventDefault();
    const pos = getClientPosition(e);
    let containerRect = puzzleCanvas.parentElement.getBoundingClientRect();
    let left = pos.x - containerRect.left - offsetX;
    let top = pos.y - containerRect.top - offsetY;
    left = Math.max(0, Math.min(puzzleCanvas.clientWidth - selectedPiece.width, left));
    top = Math.max(0, Math.min(puzzleCanvas.clientHeight - selectedPiece.height, top));
    selectedPiece.style.left = left + 'px';
    selectedPiece.style.top = top + 'px';
    selectedPiece.currentLeft = left;
    selectedPiece.currentTop = top;
  }

  function endDrag(e) {
    if (!isDragging || !selectedPiece) return;
    e.preventDefault();
    selectedPiece.dragging = false;
    selectedPiece.style.cursor = 'grab';
    selectedPiece.style.zIndex = '';

    const rect = selectedPiece.getBoundingClientRect();
    const containerRect = puzzleCanvas.parentElement.getBoundingClientRect();
    const centerX = rect.left - containerRect.left + selectedPiece.width / 2;
    const centerY = rect.top - containerRect.top + selectedPiece.height / 2;

    const cellWidth = puzzleCanvas.clientWidth / puzzleCols;
    const cellHeight = puzzleCanvas.clientHeight / puzzleRows;
    const col = Math.floor(centerX / cellWidth);
    const row = Math.floor(centerY / cellHeight);

    const targetLeft = selectedPiece.targetCol * cellWidth;
    const targetTop = selectedPiece.targetRow * cellHeight;
    const toleranceX = cellWidth * 0.3;
    const toleranceY = cellHeight * 0.3;

    const nearTarget = Math.abs(centerX - targetLeft - cellWidth / 2) < toleranceX &&
      Math.abs(centerY - targetTop - cellHeight / 2) < toleranceY;

    if (nearTarget) {
      selectedPiece.style.left = targetLeft + 'px';
      selectedPiece.style.top = targetTop + 'px';
      selectedPiece.currentLeft = targetLeft;
      selectedPiece.currentTop = targetTop;
      moveCount++;
      moveCounter.textContent = String(moveCount);
      checkWin();
    } else {
      selectedPiece.style.left = selectedPiece.originalLeft + 'px';
      selectedPiece.style.top = selectedPiece.originalTop + 'px';
      selectedPiece.currentLeft = selectedPiece.originalLeft;
      selectedPiece.currentTop = selectedPiece.originalTop;
    }

    selectedPiece = null;
    isDragging = false;
  }

  function checkWin() {
    const allCorrect = pieces.every(piece => {
      return Math.abs(piece.currentLeft - piece.originalLeft) < 2 &&
        Math.abs(piece.currentTop - piece.originalTop) < 2;
    });
    if (allCorrect) {
      celebration.hidden = false;
      stopTimer();
      setTimeout(() => {
        celebration.hidden = true;
      }, 3000);
    }
  }

  function resetPuzzle() {
    stopTimer();
    timerCount = 0;
    timerDisplay.textContent = '00:00';
    moveCount = 0;
    moveCounter.textContent = '0';
    celebration.hidden = true;
    pieces.forEach(piece => piece.remove());
    pieces = [];
    puzzleCanvas.innerHTML = '';
    canvasImg = null;
    previewWrapper.hidden = true;
    previewImage.src = '';
    startPuzzleBtn.disabled = false;
    artworkSelect.disabled = false;
    difficultySelect.disabled = false;
  }

  function copyAddress() {
    const text = contractAddress ? contractAddress.textContent : '';
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'absolute';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      // clipboard unavailable
    }
    document.body.removeChild(textarea);
    const wasPressed = copyAddressBtn.getAttribute('aria-pressed') === 'true';
    copyAddressBtn.setAttribute('aria-pressed', String(!wasPressed));
    setTimeout(() => {
      copyAddressBtn.setAttribute('aria-pressed', 'false');
    }, 1500);
  }

  function setupEventListeners() {
    const startPuzzleBtn = document.getElementById('start-puzzle-btn');
    const restartPuzzleBtn = document.getElementById('restart-puzzle-btn');
    const previewToggle = document.getElementById('preview-toggle');
    const puzzleCanvas = document.getElementById('puzzle-canvas');
    const copyAddressBtn = document.getElementById('copy-address-btn');
    const contractAddress = document.getElementById('contract-address');

    startPuzzleBtn.addEventListener('click', startPuzzle);
    restartPuzzleBtn.addEventListener('click', () => {
      resetPuzzle();
      startPuzzle();
    });

    previewToggle.addEventListener('change', () => {
      if (previewToggle.checked && canvasImg) {
        previewWrapper.hidden = false;
      } else {
        previewWrapper.hidden = true;
      }
    });

    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('touchmove', moveDrag, { passive: false });
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchend', endDrag);

    copyAddressBtn.addEventListener('click', copyAddress);
  }

  function init() {
    renderGallery(COLLECTION.items);
    populateArtworkSelect(COLLECTION.items);
    setupEventListeners();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();