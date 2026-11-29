import './style.css';
import { addInfrastructure, googleConfigured, signIn, signOut, watchAccount, watchInfrastructure } from './account';
import type { Account, Infrastructure } from './account';
import { readNews } from './news';
import { findOffering, offerings } from './catalog';
import { limits, notice, quote, remaining, structureNames } from './domain';
import type { Offering, Order, Structure, Tier } from './domain';
import { makeSandbox } from './sandbox';

const main = document.querySelector<HTMLElement>('main')!;
const landing = main.innerHTML;
const gateway = makeSandbox(localStorage);
const money = (amount: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amount);
const asset = (name: string) => import.meta.env.BASE_URL + 'media/' + name;
const risk = `<aside class="risk"><strong>Simulation and risk disclosure</strong><p>${notice}</p></aside>`;
const metric = (label: string, value: string) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
const option = (value: string, caption = value) => `<option value="${value}">${caption}</option>`;
const field = (label: string, name: string, values: string) =>
  `<label>${label}<select name="${name}">${values}</select></label>`;
const heading = (eyebrow: string, title: string, subtitle: string) =>
  `<header class="section-head"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${subtitle}</p></header>`;
let receipt: Order | undefined;
let account: Account | null = null;
let infrastructure: Infrastructure[] = [];
let catalogUnavailable = false;
let disposeNews: (() => void) | undefined;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);

function card(offer: Offering) {
  const funded = 100 * (offer.raise - remaining(offer, gateway.read())) / offer.raise;
  return `<article class="card">
    <img src="${asset(offer.image)}" alt="" loading="lazy">
    <div class="card-body"><p class="eyebrow">${offer.category} · ${offer.location}</p>
    <h2>${offer.name}</h2><p class="pill">${structureNames[offer.structure]}</p>
    <dl class="metrics">${metric('Minimum allocation', money(offer.minimum))}
    ${metric('Illustrative annual yield', (offer.yieldBps / 100).toFixed(2) + '%')}</dl>
    <label class="progress">Simulated funding · ${Math.round(funded)}%<progress max="100" value="${funded}"></progress></label>
    <a class="text-link" href="#deal/${offer.id}">Open deal room ↗</a></div></article>`;
}

function marketplace() {
  main.innerHTML = heading('SIMULATED OFFERINGS', 'Marketplace', 'Compare commercial asset classes and participation structures.') + risk +
    `<form id="filters" class="filters">
      ${field('Asset class', 'category', option('', 'All classes') + offerings.map(o => option(o.category)).join(''))}
      ${field('Structure', 'structure', option('', 'Both structures') + Object.entries(structureNames).map(([key, value]) => option(key, value)).join(''))}
      ${field('Minimum ticket at most', 'ticket', option('', 'Any amount') + [100000, 250000, 500000].map(v => option(String(v), money(v))).join(''))}
      ${field('Illustrative annual yield at least', 'yield', option('', 'Any yield') + [8, 9, 10, 11].map(v => option(String(v * 100), v + '%')).join(''))}
      ${field('Distribution frequency', 'frequency', option('', 'Any frequency') + ['Monthly', 'Quarterly', 'Annual'].map(v => option(v)).join(''))}
      ${field('Tenure at most', 'tenure', option('', 'Any tenure') + [48, 60, 72, 84].map(v => option(String(v), v + ' months')).join(''))}
      ${field('Lock-in at most', 'lock', option('', 'Any lock-in') + [18, 24, 36].map(v => option(String(v), v + ' months')).join(''))}
      ${field('Funding progress at least', 'funded', option('', 'Any progress') + [25, 50, 75].map(v => option(String(v), v + '%')).join(''))}
    </form><p role="status" id="result-count"></p><div id="cards" class="cards"></div>
    <div id="additional-assets" class="cards"></div><p id="catalog-status" role="status"></p>`;
  const filters = main.querySelector<HTMLFormElement>('#filters')!;
  function filter() {
    const values = new FormData(filters);
    const state = gateway.read();
    const results = offerings.filter(o =>
      (!values.get('category') || values.get('category') === o.category) &&
      (!values.get('structure') || values.get('structure') === o.structure) &&
      (!values.get('ticket') || o.minimum <= Number(values.get('ticket'))) &&
      o.yieldBps >= Number(values.get('yield')) &&
      (!values.get('frequency') || values.get('frequency') === o.frequency) &&
      (!values.get('tenure') || o.tenure <= Number(values.get('tenure'))) &&
      (!values.get('lock') || o.lockIn <= Number(values.get('lock'))) &&
      100 * (o.raise - remaining(o, state)) / o.raise >= Number(values.get('funded')));
    main.querySelector('#result-count')!.textContent = `${results.length} simulated offerings`;
    main.querySelector('#cards')!.innerHTML = results.map(card).join('');
    const showListings = [...values.values()].every(value => value === '');
    main.querySelector('#additional-assets')!.innerHTML = showListings ? dynamicAssets(infrastructure) : '';
    main.querySelector('#catalog-status')!.textContent = catalogUnavailable ? 'Additional infrastructure listings are temporarily unavailable.' : '';
    main.querySelector('#result-count')!.textContent += showListings && infrastructure.length
      ? ` · ${infrastructure.length} informational listings` : '';
  }
  filters.addEventListener('change', filter);
  filters.addEventListener('catalog-update', filter);
  filter();
}

function deal(offer: Offering) {
  const state = gateway.read();
  main.innerHTML = `<a class="text-link" href="#market">← Marketplace</a>` +
    heading(offer.category + ' · ' + offer.location, offer.name, offer.description) + risk +
    `<div class="split"><section class="panel"><img class="deal-image" src="${asset(offer.image)}" alt="Illustrative property photograph">
    <h2>${structureNames[offer.structure]}</h2>
    <p>${offer.structure === 'llp'
      ? 'A special purpose LLP could hold the asset. Partner rights, profit allocations and transfer restrictions would be governed by the LLP agreement. Demo units illustrate contribution sizing.'
      : 'A token models a digital record of an underlying contractual interest. Enforceable rights, custody and transfers would depend on the legal structure and governing documents.'}</p>
    <dl class="metrics">${metric('Asset valuation', money(offer.valuation))}${metric('Target raise', money(offer.raise))}
      ${metric('Funded', Math.round(100 * (offer.raise - remaining(offer, state)) / offer.raise) + '%')}
      ${metric('Available tranche capacity', money(remaining(offer, state)))}
      ${metric('Minimum allocation', money(offer.minimum))}
      ${metric('Illustrative annual yield', offer.yieldBps / 100 + '%')}
      ${metric('Illustrative distributions', offer.frequency)}${metric('Tenure', offer.tenure + ' months')}
      ${metric('Lock-in', offer.lockIn + ' months')}</dl>
    <h2>Document vault</h2>
    <details><summary>Sample offering memorandum</summary><p>Scenario terms include a ${offer.tenure}-month tenure and a ${offer.lockIn}-month lock-in. Liquidity, occupancy and operating costs can affect distributions and exit proceeds.</p></details>
    <details><summary>${offer.structure === 'llp' ? 'Sample LLP agreement summary' : 'Sample token-holder terms'}</summary><p>Illustrative terms cover records of participation, distribution priority, eligibility and restricted transfers, subject to definitive documentation.</p></details>
    <details><summary>Sample valuation and audit summary</summary><p>Scenario asset value is ${money(offer.valuation)}. The valuation is fictional. This vault contains no independent valuation or audited financial statements.</p></details>
    </section><section class="panel allocation"><h2>Allocation simulator</h2>
    <p>One demo unit costs ${money(offer.unitPrice)}. The illustrative fee is 1%.</p>
    <form id="allocation">
      <label>Allocation amount (INR)<input type="number" name="amount" required min="${offer.minimum}" step="${offer.unitPrice}" max="${offer.raise}" value="${offer.minimum}"></label>
      <div id="estimate" aria-live="polite"></div>
      <fieldset id="eligibility"><legend>1. Demo eligibility</legend><p>${state.active ? state.tier + ' · ' + (limits[state.tier] ? 'Demo KYC verified' : 'Demo KYC pending') : 'Browse mode'} · <a href="#sandbox">Manage sandbox tier</a></p></fieldset>
      <button type="button" id="review" ${state.active && limits[state.tier] ? '' : 'disabled'}>Review allocation</button>
      <fieldset id="confirmation" hidden><legend>2. Structure and terms</legend>
        ${field('Participation structure', 'structure', option('', 'Select structure') + option(offer.structure, structureNames[offer.structure]))}
        <label class="check"><input type="checkbox" name="acknowledged" value="yes">I acknowledge the simulation terms and risk disclosure.</label>
        <button type="submit">3. Confirm simulated allocation</button>
      </fieldset><p id="order-error" role="alert"></p>
    </form></section></div>`;
  const form = main.querySelector<HTMLFormElement>('#allocation')!;
  const estimate = main.querySelector('#estimate')!;
  const error = main.querySelector('#order-error')!;
  const confirmation = main.querySelector<HTMLFieldSetElement>('#confirmation')!;
  const identifier = Array.from(crypto.getRandomValues(new Uint8Array(16)), value =>
    value.toString(16).padStart(2, '0')).join('');
  const updateQuote = () => {
    try {
      const result = quote(offer, Number(new FormData(form).get('amount')));
      estimate.innerHTML = `<dl class="metrics">${metric('Estimated units', String(result.units))}
        ${metric('Illustrative asset value share', result.ownership.toFixed(4) + '%')}
        ${metric('Estimated fee', money(result.fee))}</dl>
        <p>${offer.frequency} scenarios · ${result.scenarios.map(money).join(' / ')}<br><small>Lower / Base / Higher, before tax</small></p>`;
    } catch (cause) { estimate.textContent = (cause as Error).message; }
  };
  form.addEventListener('input', event => {
    if ((event.target as HTMLInputElement).name === 'amount') {
      confirmation.hidden = true;
      updateQuote();
    }
  });
  main.querySelector('#review')!.addEventListener('click', () => {
    if (form.reportValidity()) {
      confirmation.hidden = false;
      confirmation.querySelector('select')!.focus();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (confirmation.hidden) return;
    const values = new FormData(form);
    try {
      receipt = gateway.subscribe({ id: identifier, offeringId: offer.id,
        structure: values.get('structure') as Structure, amount: Number(values.get('amount')),
        acknowledged: values.get('acknowledged') === 'yes' });
      location.hash = '#receipt';
    } catch (cause) { error.textContent = (cause as Error).message; }
  });
  updateQuote();
}

function portfolio() {
  const state = gateway.read();
  main.innerHTML = heading('INVESTOR LEDGER', 'Portfolio', 'Track simulated holdings, distributions and receipts.') + risk;
  if (!state.active || !limits[state.tier]) {
    main.innerHTML += '<p>Open a verified demo session to view the sandbox ledger.</p><a class="button" href="#sandbox">Open sandbox settings</a>';
    return;
  }
  const invested = state.orders.reduce((sum, order) => sum + order.amount, 0);
  const distributed = state.distributions.reduce((sum, payout) => sum + payout.amount, 0);
  const valuation = (order: Order) => Math.round(order.amount * (1 + Math.min(state.period - order.startedMonth, findOffering(order.offeringId).tenure) * .002));
  const value = state.orders.reduce((sum, order) => sum + valuation(order), 0);
  const accrued = state.orders.reduce((sum, order) => {
    const offer = findOffering(order.offeringId);
    const months = offer.frequency === 'Monthly' ? 1 : offer.frequency === 'Quarterly' ? 3 : 12;
    const age = state.period - order.startedMonth;
    return age >= offer.tenure ? sum : sum + Math.round(quote(offer, order.amount).scenarios[1] * (age % months) / months);
  }, 0);
  const records = [['Date', 'Entry', 'Offering or receipt', 'Amount']];
  const history = [
    ...state.orders.map(o => [o.date, 'Allocation', findOffering(o.offeringId).name, String(o.amount)]),
    ...state.distributions.map(p => [p.date, 'Distribution', p.orderId, String(p.amount)]),
  ].sort((a, b) => b[0].localeCompare(a[0]));
  records.push(...history);
  main.innerHTML += `<section class="panel"><dl class="metrics totals">${metric('Invested capital', money(invested))}
    ${metric('Simulated current value', money(value))}${metric('Illustrative accrued payout', money(accrued))}
    ${metric('Mock distributions paid', money(distributed))}</dl>
    <p>Sandbox calendar · Month ${state.period}. Simulated values increase 0.2% of cost each month.</p>
    <button id="payout" ${state.orders.length ? '' : 'disabled'}>Advance one month and process payouts</button></section>
    <section class="panel"><h2>Holdings</h2>${state.orders.length ? state.orders.map(o => {
      const offer = findOffering(o.offeringId);
      return `<div class="ledger-row"><div><strong>${offer.name}</strong><small>${structureNames[offer.structure]} · ${o.units} units</small></div>
        <div>${money(valuation(o))}<small>Cost ${money(o.amount)} · Fee ${money(o.fee)}</small></div>
        <button type="button" data-receipt="${o.id}">Receipt</button></div>`;
    }).join('') : '<p>Your sandbox has no allocations yet.</p>'}</section>
    <section class="panel"><h2>Transaction statement</h2><p>View entries here or export the sandbox statement as CSV.</p>
    <button id="export">Download CSV</button>
    ${history.map(([date, label, source, amount]) => `<div class="ledger-row"><div><strong>${label}</strong><small>${source}</small></div>
      <time datetime="${date}">${new Date(date).toLocaleDateString('en-IN')}</time><strong>${money(Number(amount))}</strong></div>`).join('')}</section>`;
  main.querySelector('#payout')!.addEventListener('click', () => { gateway.distribute(); portfolio(); main.querySelector<HTMLElement>('#payout')?.focus(); });
  main.querySelectorAll<HTMLButtonElement>('[data-receipt]').forEach(button => button.addEventListener('click', () => {
    receipt = state.orders.find(order => order.id === button.dataset.receipt);
    location.hash = '#receipt';
  }));
  main.querySelector('#export')!.addEventListener('click', () => {
    const csv = records.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'i-rex-sandbox-statement.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

function settings() {
  const state = gateway.read();
  main.innerHTML = heading('PLAY MODE', 'Sandbox settings', 'Test the investment journey with fictional data and a local demo ledger.') + risk +
    `<section class="panel settings"><label class="check"><input id="mode" type="checkbox" role="switch" ${state.active ? 'checked' : ''}>Enable Sandbox play mode</label>
    <label>Simulated investor tier<select id="tier" ${state.active ? '' : 'disabled'}>
      ${Object.keys(limits).map(tier => `<option ${tier === state.tier ? 'selected' : ''}>${tier}</option>`).join('')}
    </select></label><p>Demo KYC · ${limits[state.tier] && state.active ? 'Verified · Allocation limit ' + money(limits[state.tier]) : 'Pending'}</p>
    <button id="reset" ${state.active ? '' : 'disabled'}>Reset sandbox ledger</button>
    <dialog id="reset-dialog"><form method="dialog"><h2>Reset sandbox ledger?</h2><p>This clears allocations, mock payouts and the demo tier on this device.</p>
    <button value="cancel" autofocus>Cancel</button> <button value="reset">Reset sandbox</button></form></dialog></section>`;
  main.querySelector<HTMLInputElement>('#mode')!.addEventListener('change', event => {
    gateway.setMode((event.target as HTMLInputElement).checked);
    render();
    main.querySelector<HTMLElement>('#mode')?.focus();
  });
  main.querySelector<HTMLSelectElement>('#tier')!.addEventListener('change', event => {
    gateway.setTier((event.target as HTMLSelectElement).value as Tier);
    settings();
    main.querySelector<HTMLElement>('#tier')?.focus();
  });
  const dialog = main.querySelector<HTMLDialogElement>('dialog')!;
  main.querySelector('#reset')!.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'reset') { gateway.reset(); receipt = undefined; settings(); main.querySelector<HTMLElement>('#reset')?.focus(); }
  });
}

function dynamicAssets(items: Infrastructure[]) {
  return items.map(item => `<article class="panel"><p class="eyebrow">${escapeHtml(item.category)} · ${escapeHtml(item.location)}</p>
    <h2>${escapeHtml(item.name)}</h2><p>${escapeHtml(item.summary)}</p></article>`).join('');
}

function accountView() {
  main.innerHTML = heading('I-REX', 'Your account', 'Sign in with your Google account to access your I-REX profile.') +
    `<section class="panel account-panel">
    ${account ? `<h2>${escapeHtml(account.name)}</h2><p>${escapeHtml(account.email)}</p>
      <p>${account.admin ? 'Administrator' : 'Investor account'}</p>
      <button id="google-out">Sign out</button>`
      : `<h2>Sign in to I-REX</h2><button id="google-in" ${googleConfigured ? '' : 'disabled'}>Continue with Google</button>
       ${googleConfigured ? '' : '<p>Google sign-in is awaiting configuration. You can explore the sandbox now.</p>'}`}
    <p id="account-status" role="status"></p>
    <div class="account-menu"><a href="#portfolio">Portfolio &amp; statements</a>
      <a href="#sandbox">Sandbox settings</a>
      ${account?.admin ? '<a href="#admin">Infrastructure admin console</a>' : ''}</div></section>`;
  bindAccountButtons();
}

function entry() {
  main.innerHTML = `<section class="entry-card" aria-labelledby="entry-title">
    <img class="entry-mark" src="${import.meta.env.BASE_URL}irex-icon.png" alt="" width="72" height="72">
    <p class="eyebrow">IGNIVA GROUP</p>
    <h1 id="entry-title">Welcome to I-REX</h1>
    <p>Igniva Realestate Exchange</p>
    <button class="entry-primary" id="google-in" ${googleConfigured ? '' : 'disabled'}>Continue with Google</button>
    ${googleConfigured ? '' : '<p class="entry-note">Google sign-in is awaiting setup.</p>'}
    <p id="account-status" role="status"></p>
    <a class="entry-secondary" href="#dashboard">Explore the sandbox</a>
    </section><p class="entry-footer">An IGNIVA platform for exploring commercial infrastructure.</p>`;
  bindAccountButtons();
}

function bindAccountButtons() {
  for (const [selector, action] of [['#google-in', signIn], ['#google-out', signOut]] as const) {
    const button = main.querySelector<HTMLButtonElement>(selector);
    const status = main.querySelector('#account-status')!;
    button?.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = 'Connecting…';
      try {
        await action();
        if (selector === '#google-in' && ['','#home'].includes(location.hash)) location.hash = '#dashboard';
        if (selector === '#google-out') location.hash = '#home';
      }
      catch (error) {
        const code = (error as { code?: string }).code;
        status.textContent = code === 'auth/popup-blocked'
          ? 'Allow pop-ups in Safari or your browser, then try again.'
          : code === 'auth/unauthorized-domain'
            ? 'This site address is not enabled for Google sign-in.'
            : 'Google sign-in or sign-out could not complete. Please try again.';
      } finally { button.disabled = false; }
    });
  }
}

function adminView() {
  main.innerHTML = heading('CATALOG MANAGEMENT', 'Infrastructure admin', 'Publish an infrastructure listing to the I-REX catalog.');
  if (!account?.admin) {
    main.innerHTML += '<p>This page requires an authorised administrator.</p><a class="button" href="#account">Go to account</a>';
    return;
  }
  main.innerHTML += `<section class="panel account-panel"><form class="admin-form" id="admin-form">
    <label>Property name<input name="name" required maxlength="100"></label>
    <label>Asset class<input name="category" required maxlength="60"></label>
    <label>Location<input name="location" required maxlength="100"></label>
    <label>Property summary<textarea name="summary" required maxlength="500"></textarea></label>
    <p class="news-status">This publishes an informational listing to all visitors.</p>
    <button type="submit">Publish infrastructure listing</button><p id="admin-status" role="status"></p></form></section>`;
  const form = main.querySelector<HTMLFormElement>('#admin-form')!;
  const button = form.querySelector('button')!;
  const status = main.querySelector('#admin-status')!;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = new FormData(form);
    button.disabled = true;
    status.textContent = 'Publishing…';
    try {
      await addInfrastructure({
        name: String(data.get('name')), category: String(data.get('category')),
        location: String(data.get('location')), summary: String(data.get('summary')),
      });
      form.reset();
      status.textContent = 'Infrastructure listing published.';
    } catch { status.textContent = 'Unable to publish. Check your admin access and complete all fields.'; }
    finally { button.disabled = false; }
  });
}

const ticker = `<p class="news-status" data-news-status role="status">Loading headlines…</p>
  <div class="news-list news-rail" data-news-list aria-label="Scrolling news headlines" tabindex="0"></div>
  <div class="news-controls" data-news-controls hidden aria-label="News controls">
    <button type="button" data-news-previous aria-label="Previous headline">←</button>
    <button type="button" data-news-toggle>Pause scrolling</button>
    <button type="button" data-news-next aria-label="Next headline">→</button>
  </div>`;

const topicLabels: Record<string, string> = {
  'ai-companies': 'AI companies',
  'india-data-centres': 'India data centres',
  'robotics-startups': 'Robotics startups',
  other: 'Technology',
};

function mountNews() {
  const list = main.querySelector<HTMLElement>('[data-news-list]')!;
  const status = main.querySelector<HTMLElement>('[data-news-status]')!;
  const controls = main.querySelector<HTMLElement>('[data-news-controls]')!;
  const toggle = main.querySelector<HTMLButtonElement>('[data-news-toggle]')!;
  const controller = new AbortController();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let requestPending = false;
  let current = '';

  function move(direction: number) {
    const max = list.scrollWidth - list.clientWidth;
    if (max <= 1) return;
    const starts = Array.from(list.children, child => {
      const start = child.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
      return Math.min(max, start);
    });
    const next = direction > 0
      ? starts.find(start => start > list.scrollLeft + 2) ?? 0
      : [...starts].reverse().find(start => start < list.scrollLeft - 2) ?? max;
    list.scrollTo({ left: next, behavior: motion.matches || next === 0 ? 'instant' : 'smooth' });
  }

  function updateToggle() {
    toggle.textContent = paused ? 'Resume scrolling' : 'Pause scrolling';
  }

  async function refresh() {
    if (requestPending) return;
    requestPending = true;
    try {
      const articles = await readNews(controller.signal);
      const signature = JSON.stringify(articles);
      if (signature === current || list.contains(document.activeElement)) return;
      current = signature;
      const offset = list.scrollLeft;
      list.replaceChildren(...articles.map(item => {
        const card = document.createElement('article');
        card.className = 'news-item';
        const topic = document.createElement('span');
        topic.className = 'news-topic';
        topic.textContent = topicLabels[item.topic ?? 'other'] ?? topicLabels.other;
        const byline = document.createElement('small');
        byline.textContent = item.publisher + ' · ' + new Date(item.publishedAt).toLocaleDateString('en-IN');
        const link = document.createElement('a');
        link.href = item.url;
        link.rel = 'noopener noreferrer';
        link.target = '_blank';
        link.textContent = item.title;
        card.append(topic, link, byline);
        return card;
      }));
      list.scrollLeft = offset;
      status.textContent = articles.length ? '' : 'Headlines are temporarily unavailable.';
      controls.hidden = articles.length < 2;
    } catch {
      if (!controller.signal.aborted && !list.children.length) status.textContent = 'Headlines are temporarily unavailable.';
    } finally {
      requestPending = false;
    }
  }

  toggle.addEventListener('click', () => { paused = !paused; updateToggle(); });
  controls.querySelector('[data-news-previous]')!.addEventListener('click', () => move(-1));
  controls.querySelector('[data-news-next]')!.addEventListener('click', () => move(1));
  updateToggle();
  const rotation = window.setInterval(() => {
    const bounds = list.getBoundingClientRect();
    if (paused || bounds.bottom <= 0 || bounds.top >= innerHeight || document.hidden || list.contains(document.activeElement)) return;
    move(1);
  }, 5000);
  const refreshTimer = window.setInterval(() => { void refresh(); }, 5 * 60_000);
  void refresh();
  return () => { controller.abort(); window.clearInterval(rotation); window.clearInterval(refreshTimer); };
}

function dashboard() {
  main.innerHTML = landing + `<div class="home-links">
    <a href="#market"><span aria-hidden="true">▦</span>Infrastructure</a>
    <a href="#portfolio"><span aria-hidden="true">◫</span>Portfolio</a>
    <a href="#news"><span aria-hidden="true">≋</span>AI &amp; Robotics</a>
    <a href="#sandbox"><span aria-hidden="true">▷</span>Sandbox</a></div>
    <section><div class="dashboard-heading"><h2>AI &amp; Robotics News</h2><a class="text-link" href="#news">All headlines ↗</a></div>
    ${ticker}</section>
    <section><div class="dashboard-heading"><h2>IGNIVA infrastructure</h2><a class="text-link" href="#market">View all ↗</a></div>
    ${risk}<div class="cards dashboard-cards">${offerings.map(card).join('')}</div></section>
    <section class="section-head"><p class="eyebrow">THE NAME</p><h2>I-REX</h2>
    <div class="derivation"><div><strong>I</strong> <span>Igniva</span></div><div><strong>RE</strong> <span>Realestate</span></div><div><strong>X</strong> <span>Exchange</span></div></div></section>`;
  disposeNews = mountNews();
}

function render() {
  disposeNews?.();
  disposeNews = undefined;
  const [page, id] = (location.hash.slice(1) || 'home').split('/');
  const entryScreen = page === 'home' && !account;
  document.body.classList.toggle('entry-screen', entryScreen);
  const state = gateway.read();
  document.querySelector('.environment')!.textContent = state.active ? 'Sandbox on' : 'Browse mode';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.getAttribute('href') === '#' + page || (page === 'home' && a.getAttribute('href') === '#dashboard')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (page === 'market') marketplace();
  else if (page === 'deal' && offerings.some(offer => offer.id === id)) deal(findOffering(id));
  else if (page === 'portfolio') portfolio();
  else if (page === 'sandbox') settings();
  else if (page === 'account') accountView();
  else if (page === 'admin') adminView();
  else if (page === 'news') {
    main.innerHTML = heading('HEADLINES', 'AI &amp; Robotics News', 'AI companies, data centre projects in India, and robotics startups.') +
      ticker;
    disposeNews = mountNews();
  }
  else if (page === 'receipt' && receipt && state.active && limits[state.tier]) {
    main.innerHTML = heading('SANDBOX RECEIPT', 'Allocation recorded', findOffering(receipt.offeringId).name) + risk +
      `<section class="panel"><p class="receipt-id">${receipt.id}</p><dl class="metrics">${metric('Allocation', money(receipt.amount))}
      ${metric('Demo units', String(receipt.units))}${metric('Simulated fee', money(receipt.fee))}
      ${metric('Acknowledged terms', receipt.terms)}</dl><a class="button" href="#portfolio">View portfolio</a></section>`;
  } else if (page === 'receipt') portfolio();
  else if (entryScreen) entry();
  else dashboard();
}

window.addEventListener('hashchange', () => {
  if (location.hash === '#main') { main.focus(); return; }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
render();

watchAccount(profile => {
  account = profile;
  if (['', '#home', '#account', '#admin'].includes(location.hash)) render();
});
watchInfrastructure(items => {
  catalogUnavailable = false;
  infrastructure = items;
  main.querySelector('#filters')?.dispatchEvent(new Event('catalog-update'));
}, () => {
  catalogUnavailable = true;
  main.querySelector('#filters')?.dispatchEvent(new Event('catalog-update'));
});
