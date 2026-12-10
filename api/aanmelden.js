// Vercel serverless function: stuurt een ledenaanmelding per e-mail naar de ledenadministratie.
//
// Instellen in Vercel (Project → Settings → Environment Variables):
//   RESEND_API_KEY  verplicht  API-sleutel van resend.com
//   AANMELD_NAAR    verplicht  ontvanger(s) van de aanmeldingen, meerdere gescheiden door komma's
//   AANMELD_VAN     optioneel  afzender, standaard "PV Chemiepark Delfzijl <onboarding@resend.dev>"
//                              (onboarding@resend.dev mag alleen mailen naar het e-mailadres van je
//                              Resend-account; verifieer later je eigen domein en zet hier bijv.
//                              "PV Chemiepark Delfzijl <aanmelden@pvcpd.nl>")
// Na het wijzigen van een variabele: opnieuw deployen (Deployments → … → Redeploy).

const CONTRIBUTIE = 39.6;

const FIELDS = {
  voorletters: { label: 'Voorletters', required: true, max: 20 },
  achternaam: { label: 'Achternaam', required: true, max: 80 },
  adres: { label: 'Straat en huisnummer', required: true, max: 120 },
  postcode: { label: 'Postcode', required: true, max: 10 },
  woonplaats: { label: 'Woonplaats', required: true, max: 80 },
  email: { label: 'E-mail', required: true, max: 120 },
  telefoon: { label: 'Telefoon', required: false, max: 30 },
  werkgever: { label: 'Werkgever', required: true, max: 120 },
  personeelsnummer: { label: 'Personeelsnummer', required: false, max: 40 },
  bijdrage: { label: 'Bijdrage werkgever (%)', required: true, max: 3 },
  iban: { label: 'IBAN', required: false, max: 42 },
  rekeninghouder: { label: 'Naam rekeninghouder', required: false, max: 120 },
};

const ibanOk = (v) => {
  const s = v.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => c.charCodeAt(0) - 55);
  let m = 0;
  for (const d of r) m = (m * 10 + +d) % 97;
  return m === 1;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => '€ ' + n.toFixed(2).replace('.', ',');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, fout: 'Alleen POST is toegestaan.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, fout: 'Ongeldige aanvraag.' });

  // Honeypot: een verborgen veld dat mensen niet zien. Is het ingevuld, dan is het vrijwel zeker spam.
  if (body.website) return res.status(200).json({ ok: true });

  const d = {};
  for (const [key, f] of Object.entries(FIELDS)) {
    const v = typeof body[key] === 'string' ? body[key].trim() : '';
    if (v.length > f.max) return res.status(400).json({ ok: false, fout: `${f.label} is te lang.` });
    if (f.required && !v) return res.status(400).json({ ok: false, fout: `${f.label} ontbreekt.` });
    d[key] = v;
  }
  if (!['0', '50', '100'].includes(d.bijdrage)) return res.status(400).json({ ok: false, fout: 'Ongeldige werkgeversbijdrage.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return res.status(400).json({ ok: false, fout: 'Ongeldig e-mailadres.' });

  const eigen = Math.round(CONTRIBUTIE * (100 - +d.bijdrage)) / 100;
  if (eigen > 0) {
    if (!ibanOk(d.iban)) return res.status(400).json({ ok: false, fout: 'Ongeldig IBAN.' });
    if (!d.rekeninghouder) return res.status(400).json({ ok: false, fout: 'Naam rekeninghouder ontbreekt.' });
    if (body.machtiging !== true) return res.status(400).json({ ok: false, fout: 'Machtiging ontbreekt.' });
    d.iban = d.iban.replace(/\s+/g, '').toUpperCase().replace(/(.{4})/g, '$1 ').trim();
  } else {
    d.iban = '';
    d.rekeninghouder = '';
  }

  const key = process.env.RESEND_API_KEY;
  const naar = (process.env.AANMELD_NAAR || '').split(',').map((s) => s.trim()).filter(Boolean);
  const van = process.env.AANMELD_VAN || 'PV Chemiepark Delfzijl <onboarding@resend.dev>';
  if (!key || !naar.length) {
    console.error('RESEND_API_KEY of AANMELD_NAAR is niet ingesteld');
    return res.status(500).json({ ok: false, fout: 'Het formulier is nog niet ingesteld.' });
  }

  const tijd = new Date().toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam', dateStyle: 'long', timeStyle: 'short' });
  const rows = [
    ...Object.entries(FIELDS)
      .filter(([k]) => !['bijdrage', 'iban', 'rekeninghouder'].includes(k))
      .map(([k, f]) => [f.label, d[k] || '-']),
    ['Bijdrage werkgever', `${d.bijdrage}% (${eur(CONTRIBUTIE - eigen)})`],
    ['Eigen deel per jaar', eur(eigen)],
    ['Automatische incasso', eigen > 0 ? 'Ja, machtiging afgegeven' : 'Niet nodig'],
    ['IBAN', d.iban || '-'],
    ['Naam rekeninghouder', d.rekeninghouder || '-'],
    ['Aangemeld op', tijd],
  ];
  const naam = `${d.voorletters} ${d.achternaam}`;
  const text = `Nieuwe aanmelding via de website. Graag invoeren in Banster.\n\n` +
    rows.map(([l, v]) => `${l}: ${v}`).join('\n');
  const html = `<p>Nieuwe aanmelding via de website. Graag invoeren in Banster.</p>` +
    `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">` +
    rows.map(([l, v]) => `<tr><td style="border-bottom:1px solid #ddd;color:#555">${esc(l)}</td><td style="border-bottom:1px solid #ddd"><b>${esc(v)}</b></td></tr>`).join('') +
    `</table>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: van, to: naar, reply_to: d.email, subject: `Nieuwe aanmelding: ${naam}`, text, html }),
    });
    if (!r.ok) {
      console.error('Resend gaf een fout', r.status, await r.text());
      return res.status(502).json({ ok: false, fout: 'Versturen is mislukt.' });
    }
  } catch (e) {
    console.error('Resend niet bereikbaar', e);
    return res.status(502).json({ ok: false, fout: 'Versturen is mislukt.' });
  }
  return res.status(200).json({ ok: true });
};
