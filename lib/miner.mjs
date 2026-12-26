// ReviewGold Public — Stateless Competitor Page Auditor & Review Complaint Gold-Miner (English-First)
// Includes SSRF guard for safe public Netlify Functions deployment.

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const PRIVATE_HOST_RE = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|::1|fc00:|fe80:|172\.(1[6-9]|2\d|3[01])\.)/i;

export const SAMPLE_CASES = [
  {
    id: 'us-espresso',
    label: 'Espresso Machine ($599)',
    productName: 'ProBrew Dual-Boiler Espresso Machine ($599)',
    competitorUrl: 'https://www.brewwatches.com',
    rawReviews: `1 star - Leaked water from the steam wand after just 3 weeks! Customer support took 6 days to reply and asked me to pay return shipping to their warehouse. Never buying again.
2 stars - Way louder than advertised. Wakes up my whole apartment at 6am. Also the manual is tiny and confusing, had to watch 4 YouTube videos just to dial in the grind.
1 star - Box arrived crushed and the portafilter handle had a deep scratch right out of the package. Terrible packaging for a $600 machine.
2 stars - Machine feels cheap and plastic on the side panels, not full stainless steel like the photos imply. Temperature fluctuates wildly between shots.
3 stars - Makes decent espresso once you figure it out, love the fast heat-up time, but the drip tray is ridiculously small and overflows every 2 shots.
1 star - Stopped heating after 2 months. Warranty process is a nightmare—they want video proof and charge a $45 diagnostic fee.
2 stars - Overpriced for what you get. You still have to spend another $80 on a proper tamper and bottomless portafilter because the included plastic tamper is unusable.
1 star - Water pump makes a horrible rattling noise and pressure gauge got stuck at 4 bars. Returned it immediately.
3 stars - Looks sleek on the counter and pulls great crema when hot, but cleaning instructions are unclear and descaling took me an hour.
2 stars - Shipping took 12 days even though the website promised 3-day US delivery. No tracking update for a week.`,
  },
  {
    id: 'us-ergo-chair',
    label: 'Ergonomic Office Chair ($449)',
    productName: 'AeroMesh Pro Ergonomic Chair ($449)',
    competitorUrl: '',
    rawReviews: `1 star - Gas cylinder started sinking after 5 weeks! Support asked me to disassemble the entire base myself and pay $35 shipping to get a replacement part.
2 stars - Assembly instructions were terrible, screws weren't labeled, and one armrest hole was misaligned. Took two people 90 minutes to build.
1 star - Seat mesh feels rough and cheap against shorts, nothing like the plush breathable mesh shown in the ads.
2 stars - Armrests wobble constantly and slide forward whenever you lean on them. Very annoying for a $450 chair.
1 star - Arrived in a torn cardboard box with scuffed wheels and missing lumbar knob. Clearly poor warehouse packaging.
2 stars - Way too narrow for anyone over 5'11". Headrest hits the back of my shoulders instead of my neck. Wish they posted real torso height measurements.
3 stars - Good lumbar support once set up, but the tilt lock squeaks loudly every time I lean back on Zoom calls.
2 stars - Overpriced when you still have to buy rollerblade caster wheels separately because the stock plastic wheels scratch hardwood floors.`,
  },
];

const CLUSTERS = [
  {
    id: 'quality',
    name: 'Build Quality & Early Failure',
    risk: 'Highest Refund Risk',
    patterns: /(leak|broke|stopped|rattle|stuck|cheap|plastic|scratch|defect|fluctuat|sinking|wobble|squeak|misaligned|scuffed)/i,
    counterAngle: 'Lead above-the-fold with macro material close-ups, factory QC cycle test proof, and a zero-hassle 1-year direct replacement guarantee.',
    adHook: 'Spent $400+ only for it to leak, rattle, or sink after 3 weeks? Stop paying premium prices for plastic shortcuts.',
  },
  {
    id: 'usability',
    name: 'Setup Friction, Noise & Confusing Manuals',
    risk: 'High 2-Star Trigger',
    patterns: /(manual|confusing|youtube|figure it out|unclear|descal|too hot|loud|noise|louder|assembly|instructions|90 minutes|squeaks loudly)/i,
    counterAngle: 'Place a 60-second setup video preview, labeled-parts guarantee, and measured decibel/comfort specs inside your first 3 PDP scrolls.',
    adHook: 'Tired of spending 90 minutes decoding terrible manuals or waking up the whole house? Watch how fast this sets up.',
  },
  {
    id: 'hidden_cost',
    name: 'Hidden Add-On Costs & Value Skepticism',
    risk: 'High Cart Abandonment',
    patterns: /(overpriced|another \$|included plastic|separately|stock plastic|unusable|worth|expensive)/i,
    counterAngle: 'Add an "Everything Included in the Box" value table showing the $60–$80 worth of pro accessories you include free.',
    adHook: 'Why buy a $500 flagship only to spend another $80 replacing cheap stock accessories on day one?',
  },
  {
    id: 'support_warranty',
    name: 'Warranty Friction & Slow Support',
    risk: 'Checkout Trust Barrier',
    patterns: /(support|reply|return shipping|warranty|diagnostic fee|nightmare|refund|disassemble|replacement part)/i,
    counterAngle: 'Put a bold "30-Day Free Return Shipping + 2-Hour Human Support + Zero Restocking Fees" trust bar directly under your Add-to-Cart button.',
    adHook: 'Buying high-ticket online shouldn’t mean fighting support bots or paying return shipping if something goes wrong.',
  },
  {
    id: 'packaging_shipping',
    name: 'Damaged Packaging & Delivery Delays',
    risk: 'Immediate 1-Star Risk',
    patterns: /(box arrived|crushed|packaging|shipping took|delivery|tracking|torn cardboard|missing)/i,
    counterAngle: 'Show your double-walled molded foam packaging photo + guaranteed 48-hour insured dispatch right on the PDP.',
    adHook: 'Nothing kills unboxing excitement faster than a crushed box and scuffed hardware—see our drop-tested packaging.',
  },
  {
    id: 'sizing_expectation',
    name: 'Sizing, Capacity & Photo-vs-Reality Gap',
    risk: 'Preventable Return Risk',
    patterns: /(small|overflow|narrow|5'11|torso|photos imply|shown in the ads|measurements)/i,
    counterAngle: 'Publish an honest real-world scale photo with exact dimensions and fit guidance so buyers never feel misled.',
    adHook: 'No studio tricks—here are the exact real-world dimensions and fit benchmarks before you order.',
  },
];

async function fetchCompetitorPage(rawUrl) {
  if (!rawUrl || !rawUrl.trim()) return null;
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol) || PRIVATE_HOST_RE.test(parsed.hostname) || !parsed.hostname.includes('.')) {
    throw new Error('Private or invalid competitor URL is not allowed');
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 8000);
  try {
    const res = await fetch(parsed.href, { headers: { 'User-Agent': UA }, signal: ac.signal });
    const html = await res.text();
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim();
    const hasWarranty = /(warranty|guarantee|money[- ]back|free return)/i.test(html);
    const hasFaq = /(faq|frequently asked)/i.test(html);
    const hasCompare = /(compare|vs\.|why choose)/i.test(html);
    const hasReviews = /(review|rating|verified buyer)/i.test(html);

    let shopifyProducts = [];
    try {
      const spRes = await fetch(`${parsed.origin}/products.json?limit=5`, { headers: { 'User-Agent': UA } });
      if (spRes.ok) {
        const spJson = await spRes.json();
        if (Array.isArray(spJson?.products)) {
          shopifyProducts = spJson.products.slice(0, 5).map((p) => ({
            title: p.title,
            price: p.variants?.[0]?.price || '',
          }));
        }
      }
    } catch {}

    const weaknesses = [];
    if (!hasWarranty) weaknesses.push('No prominent risk-reversal or warranty guarantee detected above the fold');
    if (!hasFaq) weaknesses.push('Missing objection-handling FAQ section on landing page');
    if (!hasCompare) weaknesses.push('Missing competitor comparison table to defend premium pricing');
    if (!hasReviews) weaknesses.push('Weak verified review / social proof density on storefront');

    return { url: res.url || parsed.href, status: res.status, title, shopifyProducts, weaknesses };
  } catch (err) {
    return { url, error: String(err.message || err), weaknesses: ['Target site blocked automated fetch; mining completed using pasted buyer reviews.'] };
  } finally {
    clearTimeout(timer);
  }
}

export async function mineCompetitorGold({ productName = '', competitorUrl = '', rawReviews = '' } = {}) {
  const lines = String(rawReviews || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 12)
    .slice(0, 120);

  if (!lines.length && !competitorUrl) {
    throw new Error('Paste at least a few 1–3 star competitor reviews, or enter a competitor URL.');
  }

  const pageAudit = await fetchCompetitorPage(competitorUrl);
  const clusters = CLUSTERS.map((c) => {
    const hits = lines.filter((l) => c.patterns.test(l));
    return {
      id: c.id,
      name: c.name,
      risk: c.risk,
      count: hits.length,
      sharePct: lines.length ? Math.round((hits.length / lines.length) * 100) : 0,
      quotes: hits.slice(0, 3),
      counterAngle: c.counterAngle,
      adHook: c.adHook,
    };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const top1 = clusters[0];
  const top2 = clusters[1];
  const top3 = clusters[2];
  const prod = productName.trim() || pageAudit?.shopifyProducts?.[0]?.title || pageAudit?.title || 'Target High-Ticket Product';

  const pdpRewrite = {
    headline: top1
      ? `Built to eliminate "${top1.name}" — the #1 reason buyers return ${prod}`
      : `${prod} — Zero-Compromise Conversion Upgrade`,
    subheadline: [top1, top2]
      .filter(Boolean)
      .map((c) => `Directly neutralizes ${c.sharePct}% of competitor complaints around ${c.name.toLowerCase()}`)
      .join(' · ') || 'Directly counters top verified buyer objections above the fold.',
    bullets: [top1, top2, top3].filter(Boolean).map((c) => c.counterAngle),
    guaranteeBadge: '30-Day Free Return Shipping · 1-Year Direct Replacement Warranty · 2-Hour Human Support',
  };

  const compareMatrix = clusters.slice(0, 4).map((c) => ({
    dimension: c.name,
    competitorFail: c.quotes[0] ? `Verified complaint: "${c.quotes[0].slice(0, 110)}${c.quotes[0].length > 110 ? '...' : ''}"` : 'Recurring 1–2 star defect cluster',
    ourEdge: c.counterAngle,
  }));

  const adAngles = clusters.slice(0, 3).map((c, idx) => ({
    angle: `Ad Angle #${idx + 1} · Target "${c.name}" (${c.sharePct}% of complaints)`,
    hook: c.adHook,
    proof: c.quotes[0] ? `Real 1-star quote screenshot: "${c.quotes[0].slice(0, 105)}"` : 'Show side-by-side durability test',
    action: c.counterAngle,
  }));

  return {
    reportId: 'RG-' + new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14),
    generatedAt: new Date().toISOString(),
    productName: prod,
    reviewCount: lines.length,
    pageAudit,
    clusters,
    pdpRewrite,
    compareMatrix,
    adAngles,
  };
}

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildReviewGoldReportHtml(data) {
  const clusterCards = (data.clusters || []).map((c) => `
    <div class="card">
      <div class="row"><h3>${esc(c.name)}</h3><span class="badge">${c.count} hits · ${c.sharePct}% · ${esc(c.risk)}</span></div>
      <div class="quotes">${c.quotes.map((q) => `<blockquote>"${esc(q)}"</blockquote>`).join('')}</div>
      <div class="fix"><strong>Conversion Counter-Move:</strong> ${esc(c.counterAngle)}</div>
    </div>`).join('');

  const compareRows = (data.compareMatrix || []).map((r) => `
    <tr>
      <td><strong>${esc(r.dimension)}</strong></td>
      <td class="bad">${esc(r.competitorFail)}</td>
      <td class="good">${esc(r.ourEdge)}</td>
    </tr>`).join('');

  const adCards = (data.adAngles || []).map((a) => `
    <div class="card">
      <h3>${esc(a.angle)}</h3>
      <p><strong>3-Second Hook:</strong> ${esc(a.hook)}</p>
      <p><strong>Verbatim Proof:</strong> ${esc(a.proof)}</p>
      <p><strong>Landing Page Payoff:</strong> ${esc(a.action)}</p>
    </div>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>ReviewGold · ${esc(data.productName)} Conversion Dossier</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; color: #0F172A; background: #F8FAFC; padding: 36px 22px 64px; line-height: 1.65; }
  .doc { max-width: 900px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 18px; padding: 40px 44px; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #0F172A; padding-bottom: 22px; flex-wrap: wrap; }
  .eyebrow { font-size: 12px; font-weight: 800; letter-spacing: 0.1em; color: #B45309; }
  h1 { font-size: 25px; font-weight: 800; margin-top: 6px; }
  h2 { font-size: 17px; font-weight: 800; margin: 28px 0 14px; padding-left: 10px; border-left: 4px solid #0F172A; }
  h3 { font-size: 15.5px; font-weight: 700; }
  .sub { font-size: 13.5px; color: #475569; margin-top: 4px; }
  .btn { background: #0F172A; color: #FFFFFF; border: none; padding: 10px 18px; border-radius: 999px; font-size: 14px; font-weight: 600; cursor: pointer; }
  .card { border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px 20px; margin-bottom: 14px; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  .badge { background: #FEF2F2; color: #B91C1C; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
  .quotes { margin: 12px 0; display: flex; flex-direction: column; gap: 8px; }
  blockquote { background: #F8FAFC; border-left: 3px solid #94A3B8; padding: 8px 12px; font-size: 13.5px; color: #334155; }
  .fix { background: #ECFDF5; color: #065F46; padding: 10px 12px; border-radius: 10px; font-size: 14px; }
  .pdp-box { background: #F0F9FF; border: 1px solid #BAE6FD; border-radius: 14px; padding: 20px; }
  .pdp-box p { margin-top: 8px; font-size: 14px; color: #334155; }
  .pdp-box ul { margin: 12px 0 12px 18px; }
  .pdp-box li { margin-bottom: 6px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13.5px; }
  th, td { border: 1px solid #E2E8F0; padding: 11px; text-align: left; vertical-align: top; }
  th { background: #F8FAFC; font-weight: 700; }
  td.bad { background: #FEF2F2; color: #7F1D1D; }
  td.good { background: #ECFDF5; color: #065F46; }
  @media print { body { background: #FFFFFF; padding: 0; } .doc { border: none; padding: 0; } .btn { display: none; } }
</style>
</head>
<body>
  <article class="doc">
    <header class="top">
      <div>
        <div class="eyebrow">REVIEWGOLD · COMPETITOR CONVERSION DOSSIER</div>
        <h1>${esc(data.productName)}</h1>
        <div class="sub">Analyzed ${data.reviewCount} verified buyer reviews · ${data.clusters.length} refund/objection clusters · ID ${esc(data.reportId)}</div>
      </div>
      <button class="btn" onclick="window.print()">Print / Save PDF</button>
    </header>
    <h2>1. Above-the-Fold PDP Rewrite (Ready to Ship)</h2>
    <div class="pdp-box">
      <h3>${esc(data.pdpRewrite.headline)}</h3>
      <p>${esc(data.pdpRewrite.subheadline)}</p>
      <ul>${(data.pdpRewrite.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
      <p><strong>${esc(data.pdpRewrite.guaranteeBadge)}</strong></p>
    </div>
    <h2>2. Competitor Weakness vs. Winning Counter-Positioning</h2>
    <table>
      <thead><tr><th style="width:20%">Dimension</th><th style="width:40%">Competitor Buyer Evidence</th><th style="width:40%">Your Winning Counter-Copy</th></tr></thead>
      <tbody>${compareRows}</tbody>
    </table>
    <h2>3. Verbatim 1–3 Star Complaint Clusters</h2>
    ${clusterCards}
    <h2>4. High-Converting Ad / Short-Video Hooks</h2>
    ${adCards}
  </article>
</body>
</html>`;
}
