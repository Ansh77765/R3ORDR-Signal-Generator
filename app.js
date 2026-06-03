document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // --- DOM Elements ---
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('nft-file-input');
  const btnGenerate = document.getElementById('btn-generate');
  const btnDownloadPfp = document.getElementById('btn-download-pfp');
  const btnDownloadBanner = document.getElementById('btn-download-banner');
  const previewBox = document.getElementById('preview-box');
  const previewImgSrc = document.getElementById('preview-img-src');
  const uploadIcon = document.getElementById('upload-icon');
  const uploadMainText = document.getElementById('upload-main-text');
  const uploadSubText = document.getElementById('upload-sub-text');
  const terminalLog = document.getElementById('terminal-log');
  const kitOutputCard = document.getElementById('kit-output-card');
  const swatchesRow = document.getElementById('swatches-row');

  // Output Image Elements
  const pfpOutputPreview = document.getElementById('pfp-output-preview');
  const bannerOutputPreview = document.getElementById('banner-output-preview');
  const mockupBannerImg = document.getElementById('mockup-banner-img');
  const mockupPfpImg = document.getElementById('mockup-pfp-img');
  const systemStatus = document.getElementById('system-status');

  // Mockup Text Elements
  const mockupProfileName = document.getElementById('mockup-profile-name');
  const mockupNavName = document.getElementById('mockup-nav-name');
  const mockupProfileHandle = document.getElementById('mockup-profile-handle');

  // Canvases
  const canvasExtract = document.getElementById('canvas-extract');
  const canvasPfp = document.getElementById('canvas-pfp');
  const canvasBanner = document.getElementById('canvas-banner');
  const canvasMockup = document.getElementById('canvas-mockup');

  function downloadCanvas(canvas, filename) {
    const link = document.createElement('a');

    link.href = canvas.toDataURL('image/png');
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Preload R3ORDR Logo from project workspace
  const r3ordrLogo = new Image();
  r3ordrLogo.src = 'r3ordr_logo.jpg';

  // Preload banner template (reference texture)
  const bannerTemplate = new Image();
  bannerTemplate.src = 'banner_template.png';

  // State
  let uploadedImage = null;
  let activeFileName = "nft.png";
  let extractedPalette = null;

  // --- Terminal Helpers ---
  function logToTerminal(text, type = 'sys') {
    const line = document.createElement('div');
    line.className = `terminal-line ${type}`;

    // Add prompt timestamp or indicator
    const prefix = document.createElement('span');
    prefix.style.opacity = '0.4';
    prefix.style.marginRight = '0.5rem';

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(now.getMilliseconds()).padStart(3, '0')}`;
    prefix.textContent = `[${timeStr}]`;

    const content = document.createElement('span');
    content.textContent = text;

    line.appendChild(prefix);
    line.appendChild(content);
    terminalLog.appendChild(line);

    // Auto-scroll
    terminalLog.scrollTop = terminalLog.scrollHeight;
  }

  // Delay helper for cinematic terminal pacing
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // --- Drag & Drop Handlers ---
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    }, false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  });

  dropZone.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  });

  // --- File Processing ---
  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      logToTerminal(`[ERROR] File format rejected. Only images allowed.`, 'warn');
      return;
    }

    activeFileName = file.name;
    const reader = new FileReader();

    logToTerminal(`[SYSTEM] Load request received: "${file.name}"`);
    logToTerminal(`[SYSTEM] File size: ${(file.size / 1024 / 1024).toFixed(2)} MB`);

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        uploadedImage = img;
        previewImgSrc.src = e.target.result;

        // UI Layout Adjustments
        previewBox.style.display = 'block';
        uploadIcon.style.display = 'none';
        uploadMainText.textContent = "NFT Signal Locked";
        uploadSubText.textContent = `Click or drag another to replace`;

        btnGenerate.disabled = false;
        systemStatus.textContent = "SIGNAL READY";
        systemStatus.style.borderColor = 'rgba(255,255,255,0.2)';

        logToTerminal(`[SUCCESS] Image DNA read completed: ${img.width}x${img.height}px.`);
        logToTerminal(`[SYSTEM] Ready for calibration. Click 'Generate My Signal' to boot analyzer.`);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // --- Color Space Conversion helper ---
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
      h = s = 0; // grayscale
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  // Helper to convert HSL to Hex
  function hslToHex(h, s, l) {
    l /= 100;
    const a = s * Math.min(l, 1 - l) / 100;
    const f = n => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function hexToRgbString(hex) {
    const normalized = String(hex || '').trim();
    const fullHex = normalized.length === 4
      ? `#${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}${normalized[3]}${normalized[3]}`
      : normalized;
    const bigint = parseInt(fullHex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `${r}, ${g}, ${b}`;
  }

  function rootStyleRgb(hslObj) {
    if (!hslObj || typeof hslObj.h !== 'number' || typeof hslObj.s !== 'number' || typeof hslObj.l !== 'number') {
      return '0, 240, 255';
    }
    return hexToRgbString(hslToHex(hslObj.h, hslObj.s, hslObj.l));
  }

  function colorDistance(a, b) {
    const dr = a.r - b.r;
    const dg = a.g - b.g;
    const db = a.b - b.b;

    return Math.sqrt(
      dr * dr +
      dg * dg +
      db * db
    );
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map(v =>
          Math.round(v)
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
        .toUpperCase()
    );
  }

  // --- Chromatic Pixel Ingest Engine ---
  function extractPaletteFromImage(img) {
    const ctx = canvasExtract.getContext('2d');

    const SIZE = 150;

    canvasExtract.width = SIZE;
    canvasExtract.height = SIZE;

    ctx.drawImage(img, 0, 0, SIZE, SIZE);

    const data = ctx.getImageData(
      0,
      0,
      SIZE,
      SIZE
    ).data;

    const pixels = [];

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a < 128) continue;

      pixels.push({ r, g, b });
    }

    const K = 8;

    let centroids = [];

    for (let i = 0; i < K; i++) {
      centroids.push(
        pixels[
        Math.floor(
          Math.random() * pixels.length
        )
        ]
      );
    }

    for (let iter = 0; iter < 15; iter++) {
      const groups = Array.from(
        { length: K },
        () => []
      );

      for (const pixel of pixels) {
        let bestIndex = 0;
        let bestDistance = Infinity;

        for (let c = 0; c < K; c++) {
          const dist = colorDistance(
            pixel,
            centroids[c]
          );

          if (dist < bestDistance) {
            bestDistance = dist;
            bestIndex = c;
          }
        }

        groups[bestIndex].push(pixel);
      }

      centroids = groups.map((group, index) => {
        if (!group.length)
          return centroids[index];

        const avg = group.reduce(
          (acc, p) => ({
            r: acc.r + p.r,
            g: acc.g + p.g,
            b: acc.b + p.b
          }),
          { r: 0, g: 0, b: 0 }
        );

        return {
          r: avg.r / group.length,
          g: avg.g / group.length,
          b: avg.b / group.length,
          count: group.length
        };
      });
    }

    centroids.sort(
      (a, b) => b.count - a.count
    );

    const colors = [];

    for (const c of centroids) {
      const hsl = rgbToHsl(
        c.r,
        c.g,
        c.b
      );

      colors.push({
        r: Math.round(c.r),
        g: Math.round(c.g),
        b: Math.round(c.b),
        saturation: hsl.s,
        hex: rgbToHex(
          c.r,
          c.g,
          c.b
        )
      });
    }

    colors.sort(
      (a, b) =>
        b.saturation - a.saturation
    );

    return {
      colors,
      primary: rgbToHsl(
        colors[0].r,
        colors[0].g,
        colors[0].b
      )
    };
  }

  // --- Dynamic Theme Styles Injected ---
  function updateGlobalTheme(palette) {
    const root = document.documentElement;
    const p = palette.primary;

    const hexPrimary =
      palette.colors[0]?.hex || '#00F0FF';

    const hexGlow =
      palette.colors[1]?.hex || hexPrimary;

    const hexDark =
      palette.colors[2]?.hex || '#111111';

    const hexLight =
      palette.colors[3]?.hex || '#FFFFFF';

    const hexComplement =
      palette.colors[4]?.hex || hexGlow;

    // Parse RGB variables for overlays
    // Simple rough conversion for CSS rgb() support
    const hexToRgb = (hex) => {
      const bigint = parseInt(hex.slice(1), 16);
      const r = (bigint >> 16) & 255;
      const g = (bigint >> 8) & 255;
      const b = bigint & 255;
      return `${r}, ${g}, ${b}`;
    };

    const rgbStr = hexToRgb(hexPrimary);

    root.style.setProperty('--accent-primary', hexPrimary);
    root.style.setProperty('--accent-glow', `rgba(${rgbStr}, 0.15)`);
    root.style.setProperty('--accent-glow-strong', `rgba(${rgbStr}, 0.45)`);
    root.style.setProperty('--accent-dark', hexDark);
    root.style.setProperty('--accent-light', hexLight);
    root.style.setProperty('--accent-rgb', rgbStr);

    systemStatus.style.color = hexPrimary;
    systemStatus.style.borderColor = hexPrimary;
    systemStatus.textContent = "SIGNAL ACTIVE // SEC9";

    // Re-render Dynamic Palette Swatches Row
    swatchesRow.innerHTML = '';
    const swatches = palette.colors.map((color, index) => ({
      name: `COLOR ${index + 1}`,
      hex: color.hex
    }));

    swatches.forEach(swatch => {
      const card = document.createElement('div');
      card.className = 'swatch-card';

      const colorDiv = document.createElement('div');
      colorDiv.className = 'swatch-color';
      colorDiv.style.backgroundColor = swatch.hex;

      const label = document.createElement('span');
      label.className = 'swatch-label';
      label.textContent = swatch.hex.toUpperCase();

      card.appendChild(colorDiv);
      card.appendChild(label);

      // Copy on click
      card.addEventListener('click', () => {
        navigator.clipboard.writeText(swatch.hex);
        logToTerminal(`[SYSTEM] Hex copied to clipboard: ${swatch.hex}`);

        // Subtle trigger flash
        card.style.transform = 'scale(0.95)';
        setTimeout(() => card.style.transform = 'none', 100);
      });

      swatchesRow.appendChild(card);
    });
  }

  // --- Dynamic HUD vector shape assets ---
  function drawSciFiReticle(ctx, cx, cy, r, colorHex) {
    ctx.save();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.6;

    // Outer concentric thin circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Ticks around the ring
    ctx.globalAlpha = 0.8;
    const ticks = 48;
    for (let i = 0; i < ticks; i++) {
      const angle = (i * Math.PI * 2) / ticks;
      const isMajor = i % 12 === 0;
      const len = isMajor ? 8 : 4;
      const startR = r - len;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * startR, cy + Math.sin(angle) * startR);
      ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      ctx.stroke();
    }

    // Tech corner notches
    const notchR = r - 16;
    ctx.beginPath();
    ctx.arc(cx, cy, notchR, -0.05, 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, notchR, Math.PI - 0.05, Math.PI + 0.05);
    ctx.stroke();

    // Center crosshairs (offset slightly from center)
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy); ctx.lineTo(cx - 5, cy);
    ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 15, cy);
    ctx.moveTo(cx, cy - 15); ctx.lineTo(cx, cy - 5);
    ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 15);
    ctx.stroke();

    ctx.restore();
  }

  // Draw technical HUD corner brackets [ ]
  function drawSciFiBrackets(ctx, x, y, w, h, size, colorHex) {
    ctx.save();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.75;

    // Top Left
    ctx.beginPath();
    ctx.moveTo(x + size, y); ctx.lineTo(x, y); ctx.lineTo(x, y + size);
    ctx.stroke();

    // Top Right
    ctx.beginPath();
    ctx.moveTo(x + w - size, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + size);
    ctx.stroke();

    // Bottom Left
    ctx.beginPath();
    ctx.moveTo(x, y + h - size); ctx.lineTo(x, y + h); ctx.lineTo(x + size, y + h);
    ctx.stroke();

    // Bottom Right
    ctx.beginPath();
    ctx.moveTo(x + w, y + h - size); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - size, y + h);
    ctx.stroke();

    ctx.restore();
  }

  // --- Square center-cropping mathematical helper ---
  function getSquareCropCoords(width, height) {
    const size = Math.min(width, height - 20);
    const sx = (width - size) / 2;
    // Bias toward showing the head
    const sy = 0;
    return { sx, sy, sSize: size };
  }

  // --- Graphic Composition: Profile Picture PFP (400x400) ---
  function generatePFP(img, palette) {
    const ctx = canvasPfp.getContext('2d');
    const hexPrimary = hslToHex(palette.primary.h, palette.primary.s, palette.primary.l);

    ctx.clearRect(0, 0, 400, 400);

    // A. Center Square Crop original image to cover the 400x400 canvas fully
    const { sx, sy, sSize } = getSquareCropCoords(img.width, img.height);
    ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, 400, 400);

    // B. Draw high-tech glowing outer reticles and targeting HUD
    drawSciFiReticle(ctx, 200, 200, 192, hexPrimary);

    // Custom telemetry lines at the bottom edge
    ctx.save();
    ctx.fillStyle = hexPrimary;
    ctx.globalAlpha = 0.55;
    ctx.font = '8px "JetBrains Mono", SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('R3ORDR // SIG_INT_ACTIVE // PRT_2.79', 200, 388);

    // Subtle cross notches
    ctx.fillRect(198, 12, 4, 1);
    ctx.fillRect(12, 198, 1, 4);
    ctx.fillRect(387, 198, 1, 4);

    ctx.restore();

    // Export Data URL
    return canvasPfp.toDataURL('image/png');
  }

  // --- Hexagon draw mask helper ---
  function drawHexagon(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 - Math.PI / 6; // start point offset to point upwards
      const px = x + r * Math.cos(angle);
      const py = y + r * Math.sin(angle);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  }

  // --- Graphic Composition: Cover Banner Banner (1500x500) ---
  function generateBanner(img, palette) {
    const ctx = canvasBanner.getContext('2d');
    const hexPrimary =
      palette.colors[0]?.hex || '#00F0FF';

    const hexGlow =
      palette.colors[1]?.hex || hexPrimary;

    const hexComplement =
      palette.colors[2]?.hex || hexGlow;

    const hexLight =
      palette.colors[3]?.hex || '#FFFFFF';

    const hexDark =
      palette.colors[4]?.hex || '#111111';
    ctx.clearRect(0, 0, 1500, 500);

    // Banner uses the exact reference template image, recolored by palette.
    const W = 1500;
    const H = 500;

    // 1) Draw the template to fill the banner (exact shapes/ink/scribbles)
    if (bannerTemplate && bannerTemplate.complete && bannerTemplate.naturalWidth > 0) {
      const scale = Math.max(W / bannerTemplate.naturalWidth, H / bannerTemplate.naturalHeight);
      const dw = bannerTemplate.naturalWidth * scale;
      const dh = bannerTemplate.naturalHeight * scale;
      const dx = (W - dw) / 2;
      const dy = (H - dh) / 2;
      ctx.drawImage(bannerTemplate, dx, dy, dw, dh);
    } else {
      // fallback: solid field if template isn't loaded yet
      ctx.fillStyle = hexPrimary;
      ctx.fillRect(0, 0, W, H);
    }

    // 2) Re-color pass: keep template luminance/texture but apply palette hue/sat
    // Use "color" blend mode where supported (very common in modern browsers).
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = hexPrimary;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 3) Add subtle glow variation (still preserves template)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createLinearGradient(0, 0, W, 0);
    glow.addColorStop(0, `rgba(${hexToRgbString(hexGlow)}, 0.08)`);
    glow.addColorStop(0.55, `rgba(${hexToRgbString(hexPrimary)}, 0.12)`);
    glow.addColorStop(1, `rgba(${hexToRgbString(hexGlow)}, 0.06)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Optional: small logo watermark (no reticles / no text)
    if (r3ordrLogo && r3ordrLogo.complete && r3ordrLogo.naturalWidth > 0) {
      const lw = 92;
      const lh = 92;
      const lx = W - lw - 46;
      const ly = H - lh - 38;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.shadowColor = hexGlow;
      ctx.shadowBlur = 22;
      ctx.globalAlpha = 0.55;
      ctx.drawImage(r3ordrLogo, lx, ly, lw, lh);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.drawImage(r3ordrLogo, lx, ly, lw, lh);
      ctx.restore();
    }

    // Export Data URL
    return canvasBanner.toDataURL('image/png');
  }

  // --- Graphic Composition: Realistic X Mockup Assembly Canvas (1200x800) ---
  function generateMockup(pfpDataUrl, bannerDataUrl, palette) {
    const ctx = canvasMockup.getContext('2d');
    const p = palette.primary;
    const hexPrimary = hslToHex(p.h, p.s, p.l);

    ctx.clearRect(0, 0, 1200, 800);

    // 1. Draw solid dark background shell (Obsidian Obsidian Black)
    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, 1200, 800);

    // Grid dot accent
    ctx.fillStyle = 'rgba(255,255,255,0.015)';
    for (let x = 0; x < 1200; x += 16) {
      for (let y = 0; y < 800; y += 16) {
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Draw dynamic radial background aura
    const aurGrad = ctx.createRadialGradient(600, 400, 50, 600, 400, 600);
    aurGrad.addColorStop(0, `rgba(${rootStyleRgb(p)}, 0.05)`);
    aurGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = aurGrad;
    ctx.fillRect(0, 0, 1200, 800);

    // Draw premium glassmorphic border frame enclosing mockup
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, 1120, 720);
    drawSciFiBrackets(ctx, 30, 30, 1140, 740, 20, hexPrimary);

    // 2. Desktop Profile Mockup Assembly Grid
    // Container coordinates: X: 120, Y: 100, Width: 960, Height: 600
    const mx = 120;
    const my = 100;
    const mw = 960;
    const mh = 600;

    // Mockup shell background
    ctx.fillStyle = '#000000';
    ctx.fillRect(mx, my, mw, mh);

    // Draw X Banner
    const bannerImg = new Image();
    bannerImg.src = bannerDataUrl;

    // Draw X Avatar (rounded circular overlapping)
    const pfpImg = new Image();
    pfpImg.src = pfpDataUrl;

    // Combine after image loading completes (Synchronous draw since base64 data URLs load instantly in event loop)
    ctx.drawImage(bannerImg, mx, my, mw, 220);

    // Overlapping Avatar Frame coordinates
    const ax = mx + 40;
    const ay = my + 220 - 75; // overlap banner by 75px
    const ar = 140; // Diameter

    // Draw avatar ring
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(ax + ar / 2, ay + ar / 2, ar / 2 + 6, 0, Math.PI * 2);
    ctx.fill();

    // Clip and draw PFP
    ctx.beginPath();
    ctx.arc(ax + ar / 2, ay + ar / 2, ar / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(pfpImg, ax, ay, ar, ar);
    ctx.restore();

    // Mockup UI Text Elements
    ctx.save();
    ctx.fillStyle = '#e7e9ea';
    ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
    ctx.fillText('R3ORDR SIGNAL', mx + 40, my + 340);

    // Verified Badge
    const badgeX = mx + 40 + ctx.measureText('R3ORDR SIGNAL').width + 10;
    ctx.fillStyle = hexPrimary;
    ctx.beginPath();
    ctx.arc(badgeX + 10, my + 330, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('✓', badgeX + 5, my + 334);

    // Handle
    ctx.fillStyle = '#71767b';
    ctx.font = '16px sans-serif';
    ctx.fillText('@R3ORDR_SIGNAL', mx + 40, my + 368);

    // Bio
    ctx.fillStyle = '#e7e9ea';
    ctx.font = '16px sans-serif';
    ctx.fillText('Visual identity fully calibrated to the digital DNA of NFT #8123.', mx + 40, my + 410);
    ctx.fillText('Transforming visual signatures for the next-gen decentralized grid.', mx + 40, my + 434);

    // Bio Meta (Location / Link)
    ctx.fillStyle = '#71767b';
    ctx.font = '14px sans-serif';
    ctx.fillText('📍 Neo-Saitama, Grid 9     🔗 r3ordr.xyz     Joined June 2026', mx + 40, my + 475);

    // Stats
    ctx.fillStyle = '#e7e9ea';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('12.5K', mx + 40, my + 515);
    const w1 = ctx.measureText('12.5K').width;
    ctx.fillStyle = '#71767b';
    ctx.font = '15px sans-serif';
    ctx.fillText(' Following', mx + 40 + w1, my + 515);
    const w2 = ctx.measureText(' Following').width;

    ctx.fillStyle = '#e7e9ea';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('  94.8K', mx + 40 + w1 + w2, my + 515);
    const w3 = ctx.measureText('  94.8K').width;
    ctx.fillStyle = '#71767b';
    ctx.font = '15px sans-serif';
    ctx.fillText(' Followers', mx + 40 + w1 + w2 + w3, my + 515);

    // Action Buttons: Simulated Follow Button
    ctx.fillStyle = '#eff3f4';
    ctx.beginPath();
    ctx.roundRect(mx + mw - 160, my + 240, 120, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#0f1419';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Follow', mx + mw - 100, my + 265);

    // Border Separator line at bottom
    ctx.strokeStyle = '#16181c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mx, my + 550);
    ctx.lineTo(mx + mw, my + 550);
    ctx.stroke();

    // Tabs preview
    ctx.fillStyle = '#eff3f4';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Posts', mx + 120, my + 580);

    // Tab indicator line
    ctx.strokeStyle = hexPrimary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx + 80, my + 596);
    ctx.lineTo(mx + 160, my + 596);
    ctx.stroke();

    ctx.fillStyle = '#71767b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Replies', mx + 300, my + 580);
    ctx.fillText('Highlights', mx + 480, my + 580);
    ctx.fillText('Media', mx + 660, my + 580);

    ctx.restore();

    // Return base64 mockup card
    return canvasMockup.toDataURL('image/png');
  }

  // --- Cinematic Generation Sequence Trigger ---
  btnGenerate.addEventListener('click', async () => {
    if (!uploadedImage) return;

    btnGenerate.disabled = true;
    dropZone.classList.add('scanning');

    // Simulate terminal boot sequence & calibration analytics
    logToTerminal(`[SYSTEM] INGESTING NFT DIGITAL DNA MATRIX...`, 'accent');
    await delay(600);

    logToTerminal(`[ANALYSIS] Initializing Color Spectrometry Scan...`);
    // Extract Colors!
    extractedPalette = extractPaletteFromImage(uploadedImage);
    const hexPrimary = hslToHex(extractedPalette.primary.h, extractedPalette.primary.s, extractedPalette.primary.l);
    await delay(700);

    logToTerminal(`[ANALYSIS] Dominant Hue Frequency Pinpointed at ${extractedPalette.primary.h}° HSL.`);
    logToTerminal(`[ANALYSIS] Calculated Accent Core Signal Color: ${hexPrimary.toUpperCase()}`, 'success');

    // Live shifting page theme colors instantly!
    updateGlobalTheme(extractedPalette);
    await delay(600);

    logToTerminal(`[ANALYSIS] Pinpointing character focal anchor boundaries...`);
    const { sx, sy, sSize } = getSquareCropCoords(uploadedImage.width, uploadedImage.height);
    logToTerminal(`[ANALYSIS] Anchor locked: Centered Grid (X: ${sx} | Y: ${sy} | Size: ${sSize}px)`);
    await delay(600);

    // Simple heuristic style detection based on image brightness variance
    const artStyle = extractedPalette.primary.h === 0 ? "CHROME MONOCHROME" : "NEON CYBERNETIC SPECTRUM";
    logToTerminal(`[ANALYSIS] Art Style detected: ${artStyle}`, 'success');
    logToTerminal(`[ANALYSIS] Contrast level: HIGH DYNAMIC RANGE`, 'success');

    // Dynamic text selection
    const moods = ["Hyper-Charged Cyber", "Obsidian Deep-Void", "Glitch Signal Matrix", "Holographic Aurora"];
    const activeMood = moods[Math.floor(Math.random() * moods.length)];
    logToTerminal(`[ANALYSIS] Calculated visual vibe: ${activeMood} atmosphere.`, 'success');
    await delay(500);

    logToTerminal(`[SYSTEM] Building premium R3ORDR Circular PFP frame...`);
    const pfpDataUrl = generatePFP(uploadedImage, extractedPalette);
    pfpOutputPreview.src = pfpDataUrl;
    mockupPfpImg.src = pfpDataUrl;
    await delay(700);

    logToTerminal(`[SYSTEM] Synthesizing Cover Banner (Ambient Blur + perspectiva Grid + particles)...`);
    const bannerDataUrl = generateBanner(uploadedImage, extractedPalette);
    bannerOutputPreview.src = bannerDataUrl;
    mockupBannerImg.src = bannerDataUrl;
    await delay(700);

    logToTerminal(`[SYSTEM] Assembling high-res desktop mockup dashboard...`);
    const mockupDataUrl = generateMockup(pfpDataUrl, bannerDataUrl, extractedPalette);
    await delay(500);

    const cleanName = activeFileName.split('.')[0].replace(/[-_]/g, ' ').substring(0, 16);
    const profileName = "Ansh.eth"
    const profileHandle = "@ansh_7_eth";

    mockupProfileName.innerHTML = `${profileName} <svg class="x-badge-verified" viewBox="0 0 24 24"><path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.99-3.818-3.99-.48 0-.944.09-1.37.26C14.75 2.513 13.483 1.5 12 1.5s-2.75 1.013-3.398 2.27c-.426-.17-.89-.26-1.37-.26-2.108 0-3.818 1.78-3.818 3.99 0 .495.084.965.238 1.4-1.273.65-2.148 2.02-2.148 3.6 0 1.58.875 2.95 2.148 3.6-.154.435-.238.905-.238 1.4 0 2.21 1.71 3.99 3.818 3.99.48 0 .944-.09 1.37-.26.648 1.257 1.914 2.27 3.398 2.27s2.75-1.013 3.398-2.27c.426.17.89.26 1.37.26 2.108 0 3.818-1.78 3.818-3.99 0-.495-.084-.965-.238-1.4 1.273-.65 2.148-2.02 2.148-3.6zm-12.5 4l-4-4 1.5-1.5 2.5 2.5 6-6 1.5 1.5-7.5 7.5z"/></svg>`;
    mockupNavName.innerHTML = `${profileName} <svg class="x-badge-verified" viewBox="0 0 24 24"><path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.99-3.818-3.99-.48 0-.944.09-1.37.26C14.75 2.513 13.483 1.5 12 1.5s-2.75 1.013-3.398 2.27c-.426-.17-.89-.26-1.37-.26-2.108 0-3.818 1.78-3.818 3.99 0 .495.084.965.238 1.4-1.273.65-2.148 2.02-2.148 3.6 0 1.58.875 2.95 2.148 3.6-.154.435-.238.905-.238 1.4 0 2.21 1.71 3.99 3.818 3.99.48 0 .944-.09 1.37-.26.648 1.257 1.914 2.27 3.398 2.27s2.75-1.013 3.398-2.27c.426.17.89.26 1.37.26 2.108 0 3.818-1.78 3.818-3.99 0-.495-.084-.965-.238-1.4 1.273-.65 2.148-2.02 2.148-3.6zm-12.5 4l-4-4 1.5-1.5 2.5 2.5 6-6 1.5 1.5-7.5 7.5z"/></svg>`;
    mockupProfileHandle.textContent = profileHandle;

    // Finalize UI presentation reveal
    dropZone.classList.remove('scanning');
    kitOutputCard.style.display = 'block';

    // Smooth scroll to output card on mobile
    setTimeout(() => {
      kitOutputCard.classList.add('active');
      kitOutputCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    logToTerminal(`[SUCCESS] Calibration complete. X Profile Identity Kit calibrated and ready for download.`, 'success');
    btnGenerate.disabled = false;

    const hexGlow =
      extractedPalette.colors?.[1]?.hex || hexPrimary;

    // Trigger celebratory confetti
    if (typeof confetti !== 'undefined') {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: [hexPrimary, hexGlow, '#ffffff']
      });
    }
  });

  // --- Downloader ---
  btnDownloadPfp.addEventListener('click', () => {
    downloadCanvas(
      canvasPfp,
      `${activeFileName.split('.')[0]}-pfp.png`
    );
  });

  btnDownloadBanner.addEventListener('click', () => {
    downloadCanvas(
      canvasBanner,
      `${activeFileName.split('.')[0]}-banner.png`
    );
  });

});
