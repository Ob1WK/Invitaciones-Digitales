(async function () {
  'use strict';

  const container = document.getElementById('lista-regalos-digitales');
  if (!container) return;

  const pathParts = window.location.pathname.split('/');
  const invIdx = pathParts.indexOf('inv');
  const slug = invIdx !== -1 ? pathParts[invIdx + 1] : container.dataset.slug;
  if (!slug) return;

  const cfg = {
    primary: container.dataset.primary || '#c9a876',
    secondary: container.dataset.secondary || '#9a7070',
    fontSerif: container.dataset.fontSerif || "'Playfair Display', Georgia, serif",
    fontSans: container.dataset.fontSans || 'system-ui, sans-serif',
    bgCard: container.dataset.bgCard || '#ffffff',
    text: container.dataset.text || '#2a1f18',
    textSoft: container.dataset.textSoft || '#9a8070',
    border: container.dataset.border || 'rgba(180,140,100,0.2)',
  };

  const style = document.createElement('style');
  style.textContent = `
    #lista-regalos-digitales {
      --gw-primary:${cfg.primary}; --gw-secondary:${cfg.secondary};
      --gw-serif:${cfg.fontSerif}; --gw-sans:${cfg.fontSans};
      --gw-bg-card:${cfg.bgCard}; --gw-text:${cfg.text};
      --gw-text-soft:${cfg.textSoft}; --gw-border:${cfg.border};
    }
    .gw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:24px;padding:8px 0 24px}
    .gw-card{background:var(--gw-bg-card);border:1px solid var(--gw-border);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;transition:transform .25s,box-shadow .25s}
    .gw-card:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(0,0,0,.08)}
    .gw-card--reserved{opacity:.6}
    .gw-img-wrap{width:100%;height:200px;overflow:hidden;background:rgba(0,0,0,.03);flex-shrink:0}
    .gw-img{width:100%;height:100%;object-fit:cover;display:block}
    .gw-img-placeholder{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:2rem;color:var(--gw-border)}
    .gw-body{padding:18px;flex:1;display:flex;flex-direction:column}
    .gw-badge{display:inline-block;font-family:var(--gw-sans);font-size:.6rem;letter-spacing:.12em;text-transform:uppercase;padding:3px 10px;border-radius:100px;margin-bottom:10px;width:fit-content;background:rgba(0,0,0,.05);color:var(--gw-text-soft)}
    .gw-badge--reserved{color:var(--gw-secondary)}
    .gw-name{font-family:var(--gw-serif);font-size:1.05rem;font-weight:400;color:var(--gw-text);margin:0 0 6px;line-height:1.3}
    .gw-desc{font-family:var(--gw-sans);font-size:.78rem;color:var(--gw-text-soft);margin:0 0 10px;line-height:1.5;flex:1}
    .gw-price{font-family:var(--gw-sans);font-size:.82rem;color:var(--gw-primary);margin:0 0 14px}
    .gw-btn{display:block;width:100%;background:var(--gw-primary);color:#fff;padding:9px 20px;border-radius:100px;font-family:var(--gw-sans);font-size:.78rem;letter-spacing:.06em;text-align:center;cursor:pointer;border:none;transition:opacity .2s,transform .15s}
    .gw-btn:hover{opacity:.82;transform:translateY(-1px)}
    .gw-btn:disabled{cursor:wait;opacity:.55}
    .gw-store{display:block;margin:0 0 10px;text-align:center;color:var(--gw-primary);font:600 .72rem var(--gw-sans);letter-spacing:.05em;text-decoration:none}
    .gw-store:hover{text-decoration:underline;text-underline-offset:3px}
    .gw-reserved-note{display:block;text-align:center;font-family:var(--gw-sans);font-size:.73rem;color:var(--gw-text-soft);padding:6px 0;font-style:italic}
    .gw-state{text-align:center;padding:48px 20px;font-family:var(--gw-serif);font-style:italic;color:var(--gw-text-soft);letter-spacing:.04em}
  `;
  document.head.appendChild(style);

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showState(message) {
    container.replaceChildren(element('div', 'gw-state', message));
  }

  function safeImageUrl(value) {
    if (!value) return null;
    try {
      const url = new URL(value, window.location.origin);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch {
      return null;
    }
  }

  function safeExternalUrl(value) {
    if (!value) return null;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch {
      return null;
    }
  }

  function markReserved(card, body, button) {
    card.classList.add('gw-card--reserved');
    button.remove();
    body.prepend(element('span', 'gw-badge gw-badge--reserved', 'Reservado'));
    body.appendChild(element('span', 'gw-reserved-note', 'Este regalo ya fue elegido ♡'));
  }

  async function reserveGift(gift, card, body, button) {
    const reservedBy = window.prompt('¿A nombre de quién reservamos este regalo?')?.trim();
    if (!reservedBy) return;

    button.disabled = true;
    button.textContent = 'Reservando...';
    try {
      const response = await fetch('/api/public/gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, giftId: gift.id, reservedBy }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No pudimos reservar el regalo');
      markReserved(card, body, button);
      window.alert('¡Listo! El regalo quedó reservado a tu nombre ♡');
    } catch (error) {
      button.disabled = false;
      button.textContent = 'Regalar ♡';
      window.alert(error instanceof Error ? error.message : 'No pudimos reservar el regalo');
    }
  }

  function renderGift(gift) {
    const reserved = gift.status === 'reserved';
    const card = element('article', 'gw-card' + (reserved ? ' gw-card--reserved' : ''));
    const imageWrap = element('div', 'gw-img-wrap');
    const imageUrl = safeImageUrl(gift.image_url);

    if (imageUrl) {
      const image = element('img', 'gw-img');
      image.src = imageUrl;
      image.alt = String(gift.name || 'Regalo');
      image.loading = 'lazy';
      imageWrap.appendChild(image);
    } else {
      imageWrap.appendChild(element('div', 'gw-img-placeholder', '♡'));
    }

    const body = element('div', 'gw-body');
    if (reserved) body.appendChild(element('span', 'gw-badge gw-badge--reserved', 'Reservado'));
    body.appendChild(element('h4', 'gw-name', String(gift.name || 'Regalo')));
    body.appendChild(element('p', 'gw-desc', String(gift.description || '')));
    if (gift.price_range) body.appendChild(element('p', 'gw-price', String(gift.price_range)));

    const storeUrl = safeExternalUrl(gift.store_url);
    if (!reserved && storeUrl) {
      const storeLink = element('a', 'gw-store', 'Ver en tienda →');
      storeLink.href = storeUrl;
      storeLink.target = '_blank';
      storeLink.rel = 'noopener noreferrer';
      body.appendChild(storeLink);
    }

    if (reserved) {
      body.appendChild(element('span', 'gw-reserved-note', 'Este regalo ya fue elegido ♡'));
    } else {
      const button = element('button', 'gw-btn', 'Regalar ♡');
      button.type = 'button';
      button.addEventListener('click', () => reserveGift(gift, card, body, button));
      body.appendChild(button);
    }

    card.append(imageWrap, body);
    return card;
  }

  showState('Cargando lista de regalos... ♡');
  try {
    const response = await fetch('/api/public/gifts?slug=' + encodeURIComponent(slug));
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No pudimos cargar los regalos');

    const gifts = Array.isArray(result.gifts) ? result.gifts : [];
    if (gifts.length === 0) {
      showState('La lista de regalos estará disponible pronto ♡');
      return;
    }

    const grid = element('div', 'gw-grid');
    gifts.forEach((gift) => grid.appendChild(renderGift(gift)));
    container.replaceChildren(grid);
  } catch (error) {
    console.error('[gifts-widget]', error);
    showState('No pudimos cargar la lista de regalos. Intentá nuevamente.');
  }
})();
