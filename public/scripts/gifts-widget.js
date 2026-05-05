(async function() {
  const container = document.getElementById('lista-regalos-digitales');
  if (!container) return;

  // 1. Obtener el slug de la URL actual
  const pathParts = window.location.pathname.split('/');
  const slug = pathParts[pathParts.indexOf('inv') + 1];
  
  if (!slug) return;

  // Estilos básicos para que se vea bien en cualquier HTML
  const styles = `
    .gw-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; padding: 20px 0; }
    .gw-card { background: white; border: 1px solid #efe4d8; border-radius: 12px; overflow: hidden; text-align: center; padding-bottom: 15px; transition: transform 0.2s; }
    .gw-card:hover { transform: translateY(-5px); }
    .gw-img { width: 100%; height: 180px; object-fit: cover; background: #faf5f0; }
    .gw-name { font-family: 'Playfair Display', serif; font-size: 1rem; margin: 12px 10px 5px; color: #2a1f18; }
    .gw-price { font-size: 0.9rem; color: #c9a876; font-weight: 600; margin-bottom: 12px; }
    .gw-btn { display: inline-block; background: #c9a876; color: white; padding: 8px 20px; border-radius: 100px; font-size: 0.8rem; text-decoration: none; cursor: pointer; transition: 0.2s; }
    .gw-btn:hover { background: #a8844e; }
    .gw-loading { text-align: center; color: #9a8070; padding: 40px; font-style: italic; }
  `;

  const styleSheet = document.createElement("style");
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);

  container.innerHTML = '<div class="gw-loading">Cargando lista de regalos... ♡</div>';

  try {
    // 2. Pedir los regalos a la API (necesitamos crear este endpoint público)
    const res = await fetch(`/api/public/gifts?slug=${slug}`);
    const data = await res.json();

    if (!data.gifts || data.gifts.length === 0) {
      container.innerHTML = '<div class="gw-loading">La lista de regalos estará disponible pronto.</div>';
      return;
    }

    // 3. Renderizar
    let html = '<div class="gw-grid">';
    data.gifts.forEach(gift => {
      html += `
        <div class="gw-card">
          <img src="${gift.image_url || 'https://via.placeholder.com/300x300?text=Regalo'}" class="gw-img" alt="${gift.name}">
          <h4 class="gw-name">${gift.name}</h4>
          <p class="gw-price">$${gift.price?.toLocaleString('es-AR') || '—'}</p>
          <a class="gw-btn" onclick="alert('¡Gracias! Los novios recibirán tu intención de regalo.')">Regalar ♡</a>
        </div>
      `;
    });
    html += '</div>';
    
    container.innerHTML = html;
  } catch (err) {
    console.error('Error cargando regalos:', err);
    container.innerHTML = '';
  }
})();
