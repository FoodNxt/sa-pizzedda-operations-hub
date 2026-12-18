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
export const giornoInventario = (quando = new Date()) => {
  const d = new Date(new Date(quando).getTime() - 5 * 3600 * 1000);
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

export const giornoPiu = (giorno, n) =>
  new Date(new Date(`${giorno}T00:00:00Z`).getTime() + n * 86400000).toISOString().split('T')[0];

// Il prodotto era previsto in un giorno passato (ultimi 31) e da allora non è stato contato
export const daRecuperare = (regola, ultimoGiorno, oggi) => {
  if (!regola || !regola.tipo || regola.tipo === 'giornaliera') return false;
  for (let i = 1; i <= 31; i++) {
    const g = giornoPiu(oggi, -i);
    if (ultimoGiorno && g <= ultimoGiorno) return false;
    if (regola.tipo === 'ogni_x_giorni' && regola.data_partenza && g < regola.data_partenza) return false;
    if (richiestoIl(regola, g)) return true;
  }
  return false;
};

// Filtra i prodotti da chiedere oggi nel locale: quelli previsti oggi più quelli saltati.
// ultimi = {prodotto_id: ultimo giorno contato}; null = non ancora caricato, nessun recupero
export const filtraPerFrequenza = (prodotti, frequenze, storeId, ultimi = null, giorno = giornoInventario()) => {
  const mappa = Object.fromEntries(frequenze.map((f) => [f.prodotto_id, f]));
  return prodotti.filter((p) => {
    const regola = regolaPerStore(mappa[p.id], storeId);
    return richiestoIl(regola, giorno) || (ultimi !== null && daRecuperare(regola, ultimi[p.id], giorno));
  });
};

// Prodotti che i dipendenti vedono nei form inventario di un locale (stesse regole dei form)
export const prodottiNelForm = (materiePrime, ricette, storeId) => {
  const daSacchi = ricette
    .filter((r) => (r.inventario_a_sacchi || Object.keys(r.soglia_minima_grammi_per_store || {}).length > 0) && r.somma_a_materia_prima_id)
    .map((r) => r.somma_a_materia_prima_id);

  const inUso = (p) => {
    if (p.in_uso_per_store && Object.keys(p.in_uso_per_store).length > 0) {
      if (p.in_uso_per_store[storeId] !== true) return false;
    } else if (p.in_uso === false) return false;
    if (p.assigned_stores && p.assigned_stores.length > 0) return p.assigned_stores.includes(storeId);
    return true;
  };

  // In negozio si chiede un solo prodotto per nome interno
  const negozio = materiePrime
    .filter((p) => (!p.posizione || p.posizione === 'negozio') && !daSacchi.includes(p.id) && inUso(p))
    .reduce((acc, p) => {
      const i = acc.findIndex((x) => x.nome_interno === p.nome_interno);
      if (i === -1) acc.push(p);
      else if (p.in_uso_per_store?.[storeId] === true && acc[i].in_uso_per_store?.[storeId] !== true) acc[i] = p;
      return acc;
    }, []);

  const cantina = materiePrime.filter((p) => p.posizione === 'cantina' && inUso(p));
  const semilavorati = ricette.filter((r) => (r.stores_form_inventario || []).includes(storeId));
  return { negozio, cantina, semilavorati };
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