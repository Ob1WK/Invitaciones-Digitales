(function () {
  'use strict';

  function getSlug() {
    const parts = window.location.pathname.split('/');
    const index = parts.indexOf('inv');
    return index >= 0 ? parts[index + 1] : document.documentElement.dataset.eventSlug;
  }

  async function request(path, payload) {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'No pudimos guardar los datos');
    return result;
  }

  function normalizeStatus(value) {
    const status = String(value || '').toLowerCase();
    if (status === 'si' || status === 'sí' || status === 'confirmed') return 'confirmed';
    if (status === 'no' || status === 'declined') return 'declined';
    return 'pending';
  }

  window.InvitationApi = {
    async submitRsvp(input) {
      const slug = getSlug();
      if (!slug) throw new Error('Esta vista no está vinculada a una invitación publicada');
      return request('/api/public/rsvp', {
        slug,
        name: input.name,
        status: normalizeStatus(input.status),
        partySize: Number(input.partySize || 1),
        notes: input.notes || '',
      });
    },

    async reserveGift(giftId, reservedBy) {
      const slug = getSlug();
      if (!slug) throw new Error('Esta vista no está vinculada a una invitación publicada');
      return request('/api/public/gifts', { slug, giftId, reservedBy });
    },
  };
})();
