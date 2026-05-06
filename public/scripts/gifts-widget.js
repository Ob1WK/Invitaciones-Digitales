(async function () {
  const container = document.getElementById('lista-regalos-digitales');
  if (!container) return;

  // Lee la configuración desde los data-attributes del contenedor.
  // Cuando edites la plantilla para un cliente, completá estos valores
  // con los colores y fuentes que usa esa plantilla.
  const cfg = {
    primary:   container.dataset.primary   || '#c9a876',
    secondary: container.dataset.secondary || '#9a7070',
    fontSerif: container.dataset.fontSerif || "'Playfair Display', Georgia, serif",
    fontSans:  container.dataset.fontSans  || "system-ui, sans-serif",
    bg:        container.dataset.bg        || '#ffffff',
    bgCard:    container.dataset.bgCard    || '#ffffff',
    text:      container.dataset.text      || '#2a1f18',
    textSoft:  container.dataset.textSoft  || '#9a8070',
    border:    container.dataset.border    || 'rgba(180,140,100,0.2)',
  };

  const pathParts = window.location.pathname.split('/');
  const invIdx = pathParts.indexOf('inv');
  const slug = invIdx !== -1 ? pathParts[invIdx + 1] : null;
  if (!slug) return;

  // Inyecta los estilos usando las variables de la plantilla
  const style = document.createElement('style');
  style.textContent = `
    #lista-regalos-digitales {
      --gw-primary:   ${cfg.primary};
      --gw-secondary: ${cfg.secondary};
      --gw-serif:     ${cfg.fontSerif};
      --gw-sans:      ${cfg.fontSans};
      --gw-bg:        ${cfg.bg};
      --gw-bg-card:   ${cfg.bgCard};
      --gw-text:      ${cfg.text};
      --gw-text-soft: ${cfg.textSoft};
      --gw-border:    ${cfg.border};
    }
    .gw-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 24px;
      padding: 8px 0 24px;
    }
    .gw-card {
      background: var(--gw-bg-card);
      border: 1px solid var(--gw-border);
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.25s, box-shadow 0.25s;
    }
    .gw-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 32px rgba(0,0,0,0.08);
    }
    .gw-card--reserved {
      opacity: 0.6;
    }
    .gw-img-wrap {
      width: 100%;
      height: 200px;
      overflow: hidden;
      background: rgba(0,0,0,0.03);
      flex-shrink: 0;
    }
    .gw-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gw-img-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2rem;
      color: var(--gw-border);
    }
    .gw-body {
      padding: 18px;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .gw-badge {
      display: inline-block;
      font-family: var(--gw-sans);
      font-size: 0.6rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 3px 10px;
      border-radius: 100px;
      margin-bottom: 10px;
      width: fit-content;
      background: rgba(0,0,0,0.05);
      color: var(--gw-text-soft);
    }
    .gw-badge--reserved {
      background: rgba(0,0,0,0.06);
      color: var(--gw-secondary);
    }
    .gw-name {
      font-family: var(--gw-serif);
      font-size: 1.05rem;
      font-weight: 400;
      color: var(--gw-text);
      margin-bottom: 6px;
      line-height: 1.3;
    }
    .gw-desc {
      font-family: var(--gw-sans);
      font-size: 0.78rem;
      color: var(--gw-text-soft);
      margin-bottom: 10px;
      line-height: 1.5;
      flex: 1;
    }
    .gw-price {
      font-family: var(--gw-sans);
      font-size: 0.82rem;
      color: var(--gw-primary);
      letter-spacing: 0.02em;
      margin-bottom: 14px;
    }
    .gw-btn {
      display: block;
      width: 100%;
      background: var(--gw-primary);
      color: #fff;
      padding: 9px 20px;
      border-radius: 100px;
      font-family: var(--gw-sans);
      font-size: 0.78rem;
      letter-spacing: 0.06em;
      text-align: center;
      cursor: pointer;
      border: none;
      transition: opacity 0.2s, transform 0.15s;
    }
    .gw-btn:hover {
      opacity: 0.82;
      transform: translateY(-1px);
    }
    .gw-reserved-note {
      display: block;
      text-align: center;
      font-family: var(--gw-sans);
      font-size: 0.73rem;
      color: var(--gw-text-soft);
      padding: 6px 0;
      font-style: italic;
    }
    .gw-state {
      text-align: center;
      padding: 48px 20px;
      font-family: var(--gw-serif);
      font-style: italic;
      color: var(--gw-text-soft);
      letter-spacing: 0.04em;
    }
  `;
  document.head.appendChild(style);

  container.innerHTML = '<div class="gw-state">Cargando lista de regalos... ♡</div>';

  try {
    const res = await fetch('/api/public/gifts?slug=' + slug);
    const data = await res.json();

    // Sólo muestra disponibles y reservados (los entregados se ocultan)
    const gifts = (data.gifts || []).filter(function (g) { return g.status !== 'delivered'; });

    if (gifts.length === 0) {
      container.innerHTML = '<div class="gw-state">La lista de regalos estará disponible pronto ♡</div>';
      return;
    }

    var html = '<div class="gw-grid">';
    gifts.forEach(function (gift) {
      var reserved = gift.status === 'reserved';
      html += '<div class="gw-card' + (reserved ? ' gw-card--reserved' : '') + '">';

      // Imagen
      html += '<div class="gw-img-wrap">';
      if (gift.image_url) {
        html += '<img src="' + gift.image_url + '" class="gw-img" alt="' + gift.name + '" loading="lazy">';
      } else {
        html += '<div class="gw-img-placeholder">♡</div>';
      }
      html += '</div>';

      // Cuerpo
      html += '<div class="gw-body">';
      if (reserved) {
        html += '<span class="gw-badge gw-badge--reserved">Reservado</span>';
      }
      html += '<h4 class="gw-name">' + gift.name + '</h4>';
      if (gift.description) {
        html += '<p class="gw-desc">' + gift.description + '</p>';
      } else {
        html += '<div class="gw-desc"></div>';
      }
      if (gift.price_range) {
        html += '<p class="gw-price">' + gift.price_range + '</p>';
      }
      if (reserved) {
        html += '<span class="gw-reserved-note">Este regalo ya fue elegido ♡</span>';
      } else {
        html += '<button class="gw-btn" onclick="alert(\'¡Gracias por tu regalo! Los novios lo recibirán con mucho amor ♡\')">Regalar ♡</button>';
      }
      html += '</div></div>';
    });
    html += '</div>';

    container.innerHTML = html;
  } catch (err) {
    console.error('[gifts-widget] Error:', err);
    container.innerHTML = '';
  }
})();
