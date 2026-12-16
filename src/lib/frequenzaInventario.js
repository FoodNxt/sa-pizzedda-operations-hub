export const GIORNI_SETTIMANA = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mer' },
  { value: 4, label: 'Gio' },
  { value: 5, label: 'Ven' },
  { value: 6, label: 'Sab' },
  { value: 0, label: 'Dom' }
];

// Giorno dell'inventario a Roma: fino alle 5 del mattino vale ancora la sera prima
export const giornoInventario = () => {
  const d = new Date(Date.now() - 5 * 3600 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
};

export const regolaPerStore = (frequenza, storeId) =>
  frequenza?.regole_per_store?.[storeId] || frequenza?.regola || null;

export const richiestoIl = (regola, giorno) => {
  if (!regola || !regola.tipo || regola.tipo === 'giornaliera') return true;
  const data = new Date(`${giorno}T00:00:00Z`);
  if (regola.tipo === 'giorni_settimana') {
    return (regola.giorni_settimana || []).includes(data.getUTCDay());
  }
  if (regola.tipo === 'ogni_x_giorni') {
    const n = Math.max(1, Math.round(regola.ogni_giorni || 1));
    if (!regola.data_partenza) return true;
    const diff = Math.round((data - new Date(`${regola.data_partenza}T00:00:00Z`)) / 86400000);
    return ((diff % n) + n) % n === 0;
  }
  return true;
};

// Filtra i prodotti da chiedere oggi nel locale
export const filtraPerFrequenza = (prodotti, frequenze, storeId, giorno = giornoInventario()) => {
  const mappa = Object.fromEntries(frequenze.map((f) => [f.prodotto_id, f]));
  return prodotti.filter((p) => richiestoIl(regolaPerStore(mappa[p.id], storeId), giorno));
};

export const descriviRegola = (regola) => {
  if (!regola || !regola.tipo || regola.tipo === 'giornaliera') return 'Ogni giorno';
  if (regola.tipo === 'ogni_x_giorni') {
    const n = regola.ogni_giorni || 1;
    return n === 1 ? 'Ogni giorno' : `Ogni ${n} giorni`;
  }
  const giorni = GIORNI_SETTIMANA.filter((g) => (regola.giorni_settimana || []).includes(g.value));
  return giorni.length ? giorni.map((g) => g.label).join(', ') : 'Mai';
};