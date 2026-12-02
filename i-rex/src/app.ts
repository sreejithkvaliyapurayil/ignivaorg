import './style.css';
import { terms, privacy } from './policies';
import { addInfrastructure, googleConfigured, signIn, signOut, watchAccount, watchInfrastructure } from './account';
import type { Account, Infrastructure } from './account';
import { readNews } from './news';
import type { Headline } from './news';
import { findOffering, offerings } from './catalog';
import type { CatalogOffering } from './catalog';
import { limits, notice, distributionScenarios, quote, remaining, structureNames } from './domain';
import type { Offering, Order, Structure, Tier } from './domain';
import { makeSandbox } from './sandbox';
import './site-metrics';

const main = document.querySelector<HTMLElement>('main')!;
const androidDownload = 'https://github.com/sreejithkvaliyapurayil/ignivaorg/releases/download/irex-android-v1.0.7/I-REX_1.0.7.apk';
const gateway = makeSandbox(localStorage);
const money = (amount: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amount);
const media = new URL(import.meta.env.BASE_URL + 'media/', document.baseURI);
const asset = (name: string) => new URL(name, media).href;
const risk = `<aside class="risk"><strong>Simulation and risk disclosure</strong><p>${notice}</p></aside>`;
const yieldLabel = (offer: Offering) => (offer.yieldRange ?? [offer.yieldBps]).map(rate => rate / 100).join('–') + '%';
const metric = (label: string, value: string) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
const option = (value: string, caption = value) => `<option value="${value}">${caption}</option>`;
const field = (label: string, name: string, values: string) =>
  `<label>${label}<select name="${name}">${values}</select></label>`;
const heading = (eyebrow: string, title: string, subtitle: string) =>
  `<header class="section-head"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${subtitle}</p></header>`;
let receipt: Order | undefined;
let account: Account | null = null;
let onboardingTimer: number | undefined;
const onboardingKey = (uid: string) => 'irex-onboarding-v1:' + uid;
const policyLinks = '<a href="#terms">Terms and Conditions</a> and <a href="#privacy">Privacy Policy</a>';
const allotted = [
  ['IGNIVA Airport Hotel', 'showcase/airport-hotel-sunset.webp'],
  ['Calicut Trade Centre', 'portfolio/calicut-arrival.webp'],
  ['Cochin Trade Centre Pvt Ltd', 'cochin-convention.webp'],
  ['IGNIVA 4in Bazaar Tech Mall', asset('4in-bazaar.jpeg')],
  ['Calicut Beach Bay', 'portfolio/beach-bay-feature.webp'],
] as const;

function assetCards() {
  return offerings.map(card).join('') + allotted.map(([name, photo]) => `<article class="card allotted-card">
    <img src="${new URL(photo, 'https://www.ignivagroup.com/assets/').href}" alt="" loading="lazy">
    <div class="card-body"><h2>${name}</h2><p class="pill">Allotted</p>
    <button class="allotted-button" type="button" disabled>Open deal room</button></div></article>`).join('');
}

const investmentHeadline = 'Invest in real estate with just ₹1 lakh';
const propertyIllustration = `<div class="property-illustration" role="img" aria-label="Illustration of a commercial property"
  style="background-image:url('${asset('property-intro.jpg')}')"></div>`;
const investmentCaption = 'Illustrative minimum for selected assets. Each deal room lists its own minimum.';

function onboarding() {
  const slides = [
    [investmentHeadline, '', investmentCaption],
    ['Understand fractional participation', 'workspace.webp', 'Review how structures and indicative allocations work.'],
    ['Explore the asset portfolio', 'showcase/myg.webp', 'See the projects featured on I-REX.'],
    ['Read before requesting an allocation', 'airport-hotel.webp', 'Review the terms, privacy information and risks.'],
  ];
  main.innerHTML = `<section class="entry-card onboarding-card">
    ${slides.map(([title, image, copy], index) => `<section data-onboarding-slide ${index ? 'hidden' : ''}>
      ${image ? `<img src="https://www.ignivagroup.com/assets/${image}" alt="">` : propertyIllustration}
      <h1>${title}</h1><p>${copy}</p></section>`).join('')}
    <section id="getting-started" hidden><h1>Let’s get started</h1>
      <p>By continuing, you agree to the I-REX ${policyLinks}.</p>
      <button id="accept-onboarding" type="button">Continue</button></section>
    <button id="skip-onboarding" type="button">Skip intro</button></section>`;
  const panels = [...main.querySelectorAll<HTMLElement>('[data-onboarding-slide]')];
  let index = 0;
  function finish() {
    window.clearInterval(onboardingTimer);
    panels.forEach(panel => { panel.hidden = true; });
    main.querySelector<HTMLElement>('#getting-started')!.hidden = false;
    main.querySelector<HTMLElement>('#skip-onboarding')!.hidden = true;
    main.querySelector<HTMLElement>('#accept-onboarding')!.focus();
  }
  main.querySelector('#skip-onboarding')!.addEventListener('click', finish);
  main.querySelector('#accept-onboarding')!.addEventListener('click', () => {
    if (!account) return;
    localStorage.setItem(onboardingKey(account.uid), new Date().toISOString());
    if (location.hash === '#dashboard') render();
    else location.hash = '#dashboard';
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  else onboardingTimer = window.setInterval(() => {
    panels[index].hidden = true;
    index += 1;
    if (index === panels.length) finish();
    else panels[index].hidden = false;
  }, 2000);
}

let infrastructure: Infrastructure[] = [];
let catalogUnavailable = false;
let disposeNews: (() => void) | undefined;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);

function card(offer: Offering) {
  const funded = 100 * (offer.raise - remaining(offer, gateway.read())) / offer.raise;
  return `<article class="card" data-offering="${offer.id}">
    <img src="${asset(offer.image)}" alt="" loading="lazy">
    <div class="card-body"><p class="eyebrow">${offer.category} · ${offer.location}</p>
    <h2>${offer.name}</h2><p class="pill">${structureNames[offer.structure]}</p>
    <dl class="metrics">${metric('Minimum allocation', money(offer.minimum))}
    ${metric('Illustrative annual yield', yieldLabel(offer))}</dl>
    <label class="progress">Simulated funding · ${Math.round(funded)}%<progress max="100" value="${funded}"></progress></label>
    <a class="text-link" href="#deal/${offer.id}">Open deal room ↗</a></div></article>`;
}

function marketplace() {
  main.innerHTML = '<header class="section-head"><p class="eyebrow">SIMULATED OFFERINGS</p><p>Compare commercial asset classes and participation structures.</p></header>' + risk +
    `<p role="status" id="result-count"></p><div class="cards">${assetCards()}</div>
    <div id="additional-assets" class="cards"></div><p id="catalog-status" role="status"></p>`;
  updateMarketplaceListings();
}

function updateMarketplaceListings() {
  const count = main.querySelector('#result-count');
  if (!count) return;
  count.textContent = `${offerings.length} simulated offerings` +
    (infrastructure.length ? ` · ${infrastructure.length} informational listings` : '');
  main.querySelector('#additional-assets')!.innerHTML = dynamicAssets(infrastructure);
  main.querySelector('#catalog-status')!.textContent = catalogUnavailable ? 'Additional infrastructure listings are temporarily unavailable.' : '';
}

function deal(offer: CatalogOffering) {
  const state = gateway.read();
  const demo = state.active && Boolean(limits[state.tier]);
  const gallery = offer.photos.map(([path, caption]) => {
    const url = 'https://www.ignivagroup.com/assets/' + path;
    return `<figure><a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="View full image: ${caption}">
      <img class="deal-image" src="${url}" alt="" loading="lazy" decoding="async"></a>
      <figcaption>${caption}</figcaption></figure>`;
  }).join('');
  main.innerHTML = `<a class="text-link" href="#market">← Assets</a>` +
    heading(offer.category + ' · ' + offer.location, offer.name, offer.description) + risk +
    `<div class="split"><section class="panel"><section aria-labelledby="gallery-heading">
    <h2 id="gallery-heading">Property gallery</h2><div class="deal-gallery">${gallery}</div></section>
    <h2>${structureNames[offer.structure]}</h2>
    <p>${offer.structure === 'llp'
      ? 'A special purpose LLP could hold the asset. Partner rights, profit allocations and transfer restrictions would be governed by the LLP agreement. Demo units illustrate contribution sizing.'
      : 'A token models a digital record of an underlying contractual interest. Enforceable rights, custody and transfers would depend on the legal structure and governing documents.'}</p>
    <dl class="metrics">${metric('Asset valuation', money(offer.valuation))}${metric('Target raise', money(offer.raise))}
      ${metric('Funded', Math.round(100 * (offer.raise - remaining(offer, state)) / offer.raise) + '%')}
      ${metric('Available tranche capacity', money(remaining(offer, state)))}
      ${metric('Minimum allocation', money(offer.minimum))}
      ${metric('Illustrative annual yield', yieldLabel(offer))}
      ${metric('Illustrative distributions', offer.frequency)}${metric('Tenure', offer.tenure + ' months')}
      ${metric('Lock-in', offer.lockIn + ' months')}</dl>
    <h2>Document vault</h2>
    <details><summary>Sample offering memorandum</summary><p>Scenario terms include a ${offer.tenure}-month tenure and a ${offer.lockIn}-month lock-in. Liquidity, occupancy and operating costs can affect distributions and exit proceeds.</p></details>
    <details><summary>${offer.structure === 'llp' ? 'Sample LLP agreement summary' : 'Sample token-holder terms'}</summary><p>Illustrative terms cover records of participation, distribution priority, eligibility and restricted transfers, subject to definitive documentation.</p></details>
    <details><summary>Sample valuation and audit summary</summary><p>Scenario asset value is ${money(offer.valuation)}. The valuation is fictional. This vault contains no independent valuation or audited financial statements.</p></details>
    </section><section class="panel allocation"><h2>Allocation simulator</h2>
    <p>One demo unit costs ${money(offer.unitPrice)}. The illustrative fee is 0.1%.</p>
    <form id="allocation">
      <label>Allocation amount (INR)<input type="number" name="amount" required min="${offer.minimum}" step="${offer.unitPrice}" max="${offer.raise}" value="${offer.minimum}"></label>
      <div id="estimate" aria-live="polite"></div>
      <fieldset id="eligibility"><legend>1. Demo eligibility</legend><p>${state.active ? state.tier + ' · ' + (limits[state.tier] ? 'Demo KYC verified' : 'Demo KYC pending') : 'Demo mode off'} · <a href="#sandbox">Manage demo tier</a></p></fieldset>
      <button type="button" id="review">Review allocation</button>
      <fieldset id="confirmation" hidden><legend>2. Structure and terms</legend>
        ${field('Participation structure', 'structure', option('', 'Select structure') + option(offer.structure, structureNames[offer.structure]))}
        <label class="check"><input type="checkbox" name="acknowledged" value="yes">I acknowledge the simulation terms and risk disclosure.</label>
        ${account ? '<p>Your email app will open a request addressed to IGNIVA. Review it and tap Send using your Google account.</p><button type="submit" name="action" value="email">Request fractional ownership</button>' : '<p><a href="#account">Sign in with Google</a> to request fractional ownership.</p>'}
        ${demo ? '<button type="submit" name="action" value="demo">Confirm simulated allocation</button>' : ''}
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
      const amount = Number(values.get('amount'));
      if (values.get('structure') !== offer.structure || values.get('acknowledged') !== 'yes') {
        throw new Error('Select the participation structure and acknowledge the simulation terms.');
      }
      quote(offer, amount);
      if ((event.submitter as HTMLButtonElement | null)?.value === 'email' && account) {
        const subject = 'Fractional Ownership Submitted';
        const body = ['Fractional ownership enquiry', 'Project: ' + offer.name,
          'Indicative amount: ' + money(amount), 'Account: ' + account.email,
          'Please contact me about the applicable documents and next steps.'].join('\r\n');
        location.href = 'mailto:info@ignivagroup.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        error.textContent = 'Send the draft from your email app to complete the request.';
        return;
      }
      if ((event.submitter as HTMLButtonElement | null)?.value !== 'demo') return;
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
    main.innerHTML += '<p>Open a verified demo session to view the demo ledger.</p><a class="button" href="#sandbox">Open demo settings</a>';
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
    return age >= offer.tenure ? sum : sum + Math.round(distributionScenarios(offer, order.amount)[1] * (age % months) / months);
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
    <p>Demo calendar · Month ${state.period}. Simulated values increase 0.2% of cost each month.</p>
    <button id="payout" ${state.orders.length ? '' : 'disabled'}>Advance one month and process payouts</button></section>
    <section class="panel"><h2>Holdings</h2>${state.orders.length ? state.orders.map(o => {
      const offer = findOffering(o.offeringId);
      return `<div class="ledger-row"><div><strong>${offer.name}</strong><small>${structureNames[offer.structure]} · ${o.units} units</small></div>
        <div>${money(valuation(o))}<small>Cost ${money(o.amount)} · Fee ${money(o.fee)}</small></div>
        <button type="button" data-receipt="${o.id}">Receipt</button></div>`;
    }).join('') : '<p>Your demo account has no allocations yet.</p>'}</section>
    <section class="panel"><h2>Transaction statement</h2><p>View entries here or export the demo statement as CSV.</p>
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
    link.download = 'i-rex-demo-statement.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

function settings() {
  const state = gateway.read();
  main.innerHTML = heading('PLAY MODE', 'Demo settings', 'Test the investment journey with fictional data and a local demo ledger.') + risk +
    `<section class="panel settings"><label class="check"><input id="mode" type="checkbox" role="switch" ${state.active ? 'checked' : ''}>Enable demo mode</label>
    <label>Simulated investor tier<select id="tier" ${state.active ? '' : 'disabled'}>
      ${Object.keys(limits).map(tier => `<option ${tier === state.tier ? 'selected' : ''}>${tier}</option>`).join('')}
    </select></label><p>Demo KYC · ${limits[state.tier] && state.active ? 'Verified · Allocation limit ' + money(limits[state.tier]) : 'Pending'}</p>
    <button id="reset" ${state.active ? '' : 'disabled'}>Reset demo ledger</button>
    <dialog id="reset-dialog"><form method="dialog"><h2>Reset demo ledger?</h2><p>This clears allocations, mock payouts and the demo tier on this device.</p>
    <button value="cancel" autofocus>Cancel</button> <button value="reset">Reset demo</button></form></dialog></section>`;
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
       ${googleConfigured ? '' : '<p>Google sign-in is awaiting configuration. You can explore the demo now.</p>'}`}
    <p id="account-status" role="status"></p>
    <div class="account-menu"><a href="#portfolio">Portfolio &amp; statements</a>
      <a href="#sandbox">Demo settings</a>
      ${account?.admin ? '<a href="#admin">Infrastructure admin console</a>' : ''}</div></section>`;
  bindAccountButtons();
}

function entry() {
  main.innerHTML = `<section class="entry-card" aria-labelledby="entry-title">
    <img class="entry-property" src="${asset(offerings[0].image)}" alt="IGNIVA Tech Island concept visualisation">
    <div class="entry-mark" role="img" aria-label="I-REX.">I-REX<span aria-hidden="true"></span></div>
    <h1 id="entry-title">Welcome to I-REX</h1>
    <p>Igniva Real Estate Exchange Limited</p>
    <button class="entry-primary" id="google-in" ${googleConfigured ? '' : 'disabled'}>Continue with Google</button>
    ${googleConfigured ? '' : '<p class="entry-note">Google sign-in is awaiting setup.</p>'}
    <p id="account-status" role="status"></p>
    <div><a class="entry-secondary" href="${androidDownload}">Download Android APK (1.0.7)</a></div>
    <div><a class="entry-secondary" href="#iphone">Download for iPhone Users</a></div>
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
        location.hash = '#home';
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

const ignivaNews = [
  { title: 'IGNIVA launches Igniva Tech Island and I-REX App', publisher: 'Dhanam Online', url: 'https://dhanamonline.com/business-kerala/igniva-tech-island-kochi-investment-project-shhn' },
  { title: 'IGNIVA Group plans to invest ₹600 crore in Willingdon Island, Kochi', publisher: 'IGNIVA on Instagram', url: 'https://www.instagram.com/p/DgP98HVovbF/?cnvx=MWhlMnZpNG9wcTIxYQ==' },
  { title: 'IGNIVA Group inaugurates Cochin Trade Centre with the SLK Season 3 launch and a Sid Sriram concert', publisher: 'IGNIVA on Instagram', url: 'https://www.instagram.com/reel/DdRWFw4zR-V/?lqvp=MWhlbmFoYmRzYmZmdg==' },
];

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

  function renderNews(feed: Awaited<ReturnType<typeof readNews>> = []) {
    const articles: (Omit<Headline, 'publishedAt'> & { publishedAt?: string })[] = [...ignivaNews, ...feed.filter(item => !ignivaNews.some(featured => featured.url === item.url))];
    const signature = JSON.stringify(articles);
    if (signature === current || list.contains(document.activeElement)) return;
    current = signature;
    const offset = list.scrollLeft;
    list.replaceChildren(...articles.map(item => {
      const card = document.createElement('article');
      card.className = 'news-item';
      const topic = document.createElement('span');
      topic.className = 'news-topic';
      topic.textContent = item.publishedAt ? (topicLabels[item.topic ?? 'other'] ?? topicLabels.other) : 'IGNIVA News';
      const byline = document.createElement('small');
      byline.textContent = item.publishedAt ? item.publisher + ' · ' + new Date(item.publishedAt).toLocaleDateString('en-IN') : item.publisher;
      const link = document.createElement('a');
      link.href = item.url;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      link.textContent = item.title;
      const sourceHost = new URL(item.url).hostname.replace(/^www\./, '');
      const mark = document.createElement('img');
      mark.className = 'publisher-mark';
      mark.alt = '';
      mark.loading = 'lazy';
      mark.src = 'https://icons.duckduckgo.com/ip3/' + encodeURIComponent(sourceHost) + '.ico';
      mark.addEventListener('error', () => mark.remove(), { once: true });
      byline.prepend(mark);
      card.append(topic, link, byline);
      return card;
    }));
    list.scrollLeft = offset;
    status.textContent = articles.length ? '' : 'Headlines are temporarily unavailable.';
    controls.hidden = articles.length < 2;
  }

  async function refresh() {
    if (requestPending) return;
    requestPending = true;
    try {
      renderNews(await readNews(controller.signal));
    } catch {
      // The permanent IGNIVA headlines remain visible if the feed fails.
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
  renderNews();
  void refresh();
  return () => { controller.abort(); window.clearInterval(rotation); window.clearInterval(refreshTimer); };
}

const guideTopics = [
  ['I-REX', '?', 'Explore the available IGNIVA properties and open a deal room to review its terms.'],
  ['Listings', '▤', 'Each deal room shows the property, its participation structure and the applicable minimum.'],
  ['Returns', '▥', 'The figures in the app are illustrative. Review the governing documents for the terms of an offering.'],
  ['Ownership', '◈', 'Review the relevant agreement to understand the legal structure and participation rights.'],
  ['Security', '✓', 'Sign in with Google and review the privacy policy to see how your data is handled.'],
  ['Process', '→', 'Choose an asset, review the deal room and submit an enquiry when you are ready.'],
] as const;

const guideReels = ['DgFsNYdB9Rq', 'DgCqOM-B32Q', 'Df7mYXbBh21'] as const;
const reelUrl = (id: string) => `https://www.instagram.com/reel/${id}/`;

const regions = [
  { id: 'india', name: 'India', bounds: [67, 6, 98, 37], zoom: 5, center: [22, 80] },
  { id: 'south-india', name: 'South India', bounds: [73, 7, 85, 20], zoom: 6, center: [14, 78] },
  { id: 'kerala', name: 'Kerala', bounds: [74.7, 8.1, 77.6, 12.9], zoom: 7, center: [10.5, 76.3] },
] as const;

function regionalBaskets(selected?: string) {
  const region = regions.find(item => item.id === selected);
  if (!region) {
    return regions.map(item => `<a class="regional-tile" href="#baskets/${item.id}"><img src="${asset('map-' + item.id + '.svg')}" alt=""><small>${offerings.length} properties</small><strong>${item.name} Basket</strong></a>`).join('');
  }
  const map = 'https://www.openstreetmap.org/export/embed.html?bbox=' + region.bounds.join('%2C') + '&amp;layer=mapnik';
  return `<section class="dashboard-section"><h1>${region.name} Basket</h1>
    <iframe class="regional-map" title="Map of ${region.name}" src="${map}" loading="lazy"></iframe>
    <p>Current IGNIVA listings in this region are in Kerala.</p>
    <div class="dashboard-properties">${offerings.map(card).join('')}</div>
    <a href="#baskets">See all baskets</a></section>`;
}

function featuredProperties() {
  const open = offerings.map(offer => `<a class="property-tile" href="#deal/${offer.id}">
    <div class="property-tile-summary"><img src="${asset(offer.image)}" alt="" loading="lazy">
      <div><strong>${offer.name}</strong><small>${offer.location}</small></div>
    </div>
    <dl class="property-tile-metrics">${metric('Minimum allocation', money(offer.minimum))}${metric('Illustrative annual yield', yieldLabel(offer))}</dl>
  </a>`);
  const closed = allotted.map(([name, photo]) => `<article class="property-tile">
    <div class="property-tile-summary"><img src="${new URL(photo, 'https://www.ignivagroup.com/assets/').href}" alt="" loading="lazy">
      <div><strong>${name}</strong><small>Allotted</small></div>
    </div>
  </article>`);
  return [...open, ...closed].join('');
}

function dashboard() {
  main.innerHTML = `<div class="reference-dashboard">
    <section class="dashboard-guides" aria-label="Investment guides">
      ${guideTopics.map(([label, icon], index) => `<button type="button" data-guide="${index}"><span class="guide-thumbnail" aria-hidden="true"><span>${icon}</span></span>${label}</button>`).join('')}
    </section>
    <section class="dashboard-section">
      <div class="dashboard-heading"><h2>Recently viewed</h2></div>
      <div class="dashboard-recent" data-recent></div>
    </section>
    <section class="dashboard-section recently-added">
      <div class="dashboard-heading"><h2>Newly added properties</h2><a href="#market">See all ↗</a></div>
      <div class="dashboard-properties">${featuredProperties()}</div>
    </section>
    <section class="dashboard-section"><h2>Ownership &amp; security</h2>${risk}
      <a class="text-link" href="#terms">View terms and conditions</a>
    </section>
    <section class="dashboard-section"><h2>Need help investing?</h2>
      <div class="dashboard-support-grid">
        <article class="promotion-tile"><img class="manager-photo" src="https://images.pexels.com/photos/1181524/pexels-photo-1181524.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=360" alt="" loading="lazy">
          <h3>Talk to your investment manager</h3><a class="button" href="mailto:info@ignivagroup.com">Request a call</a></article>
        <article class="promotion-tile"><img src="https://icons.duckduckgo.com/ip3/whatsapp.com.ico" alt="" loading="lazy">
          <h3>Connect with us on WhatsApp</h3><a class="button" href="https://wa.me/919645614820" target="_blank" rel="noopener noreferrer">Open WhatsApp</a></article>
        <article class="promotion-tile"><img src="https://icons.duckduckgo.com/ip3/instagram.com.ico" alt="" loading="lazy">
          <h3>Follow us on Instagram</h3><a class="button" href="https://www.instagram.com/igniva_techisland/" target="_blank" rel="noopener noreferrer">Follow</a></article>
        <article class="promotion-tile"><span class="promotion-icon" aria-hidden="true">♧</span><h3>Invite a friend</h3>
          <p>Proposed offer · Gift ₹1,000 and earn ₹1,000. Offer details pending.</p>
          <a class="button" href="https://wa.me/?text=Explore%20I-REX%3A%20https%3A%2F%2Fwww.ignivagroup.com%2Fi-rex%2F" target="_blank" rel="noopener noreferrer">Share I-REX</a></article>
      </div>
    </section>
    <section class="dashboard-section"><h2>Curated baskets</h2><p class="section-note">Discover properties by region.</p>
      <div class="regional-grid">${regionalBaskets()}<a class="regional-tile regional-all" href="#baskets"><small>${regions.length} baskets</small><strong>See all ↗</strong></a></div>
    </section>
    <section class="dashboard-section"><div class="dashboard-heading"><h2>Limited time opportunities</h2><a href="#market">See all ↗</a></div>
      <p class="section-note">Currently open for allocation enquiries</p>
      <div class="opportunity-list">${offerings.map(offer => `<a href="#deal/${offer.id}"><img src="${asset(offer.image)}" alt="" loading="lazy"><span><strong>${offer.name}</strong><small>${offer.location}</small></span><span><small>Illustrative annual yield</small><b>${yieldLabel(offer)}</b></span></a>`).join('')}</div>
    </section>
    <section class="dashboard-section"><div class="dashboard-heading"><h2>In the news</h2><a class="text-link" href="#news">See all ↗</a></div>
      ${ticker}
    </section>
    <section class="dashboard-brand" aria-label="I-REX"><strong>I-REX<span>.</span></strong><p>Real places. A closer connection to the places we build.</p></section>
    <dialog class="guide-story" aria-labelledby="guide-title">
      <header class="guide-header">
        <h2 id="guide-title"></h2>
        <form method="dialog"><button aria-label="Close video">×</button></form>
      </header>
      <div class="guide-video" data-guide-video></div>
      <a class="text-link" data-open-reel target="_blank" rel="noopener noreferrer">Open in Instagram ↗</a>
    </dialog>
  </div>`;
  const recent = (localStorage.getItem('irex-recent-deals') ?? '').split(',')
    .map(id => offerings.find(offer => offer.id === id)).filter(offer => offer !== undefined);
  main.querySelector('[data-recent]')!.innerHTML = recent.length
    ? recent.map(offer => `<a href="#deal/${offer.id}"><img src="${asset(offer.image)}" alt="" loading="lazy"><span>${offer.name}</span></a>`).join('')
    : '<p>Properties you open will appear here.</p>';

  const story = main.querySelector<HTMLDialogElement>('.guide-story')!;
  const player = story.querySelector<HTMLElement>('[data-guide-video]')!;
  const instagramLink = story.querySelector<HTMLAnchorElement>('[data-open-reel]')!;
  function showReel(index: number) {
    const url = reelUrl(guideReels[index]);
    const frame = document.createElement('iframe');
    frame.title = `IGNIVA Instagram video ${index + 1}`;
    frame.src = url + 'embed/';
    frame.allow = 'fullscreen; encrypted-media; picture-in-picture';
    player.replaceChildren(frame);
    instagramLink.href = url;
  }

  main.querySelectorAll<HTMLButtonElement>('[data-guide]').forEach(button => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.guide);
      story.querySelector('#guide-title')!.textContent = guideTopics[index][0];
      showReel(index % guideReels.length);
      story.showModal();
    });
  });
  story.addEventListener('close', () => player.replaceChildren());
  disposeNews = mountNews();
}

function render() {
  disposeNews?.();
  disposeNews = undefined;
  window.clearInterval(onboardingTimer);
  const [page, id] = (location.hash.slice(1) || 'home').split('/');
  const entryScreen = page === 'home' && !account;
  const needsOnboarding = account && !localStorage.getItem(onboardingKey(account.uid));
  const showingOnboarding = Boolean(needsOnboarding && !['terms', 'privacy', 'iphone'].includes(page));
  document.body.classList.toggle('entry-screen', entryScreen || showingOnboarding);
  const state = gateway.read();
  document.querySelector<HTMLElement>('.environment')!.hidden = !state.active;
  document.querySelectorAll('nav a').forEach(a => {
    if (a.getAttribute('href') === '#' + page || (page === 'home' && a.getAttribute('href') === '#dashboard')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (showingOnboarding) onboarding();
  else if (page === 'terms' || page === 'privacy') {
    const policy = page === 'terms' ? terms : privacy;
    main.innerHTML = heading('I-REX', page === 'terms' ? 'Terms and Conditions' : 'Privacy Policy', 'Current preview and enquiry features') +
      `<section class="panel">${policy.map(([title, copy]) => `<h2>${title}</h2><p>${copy}</p>`).join('')}
        <a class="text-link" href="#home">Back to I-REX</a></section>`;
  }
  else if (page === 'iphone') {
    main.innerHTML = heading('I-REX', 'Add I-REX to your iPhone', 'Add the I-REX web app to your Home Screen in three steps.') +
      `<section class="panel"><ol>
        <li>Open <a href="https://www.ignivagroup.com/i-rex/">I-REX</a> in Safari on your iPhone.</li>
        <li>Tap <strong>Share</strong> (the square with an upward arrow), then scroll down and tap <strong>Add to Home Screen</strong>.</li>
        <li>If you see <strong>Open as Web App</strong>, turn it on. Tap <strong>Add</strong>, then tap the new I-REX icon on your Home Screen.</li>
      </ol><a class="text-link" href="#home">Back to I-REX</a></section>`;
  }
  else if (page === 'baskets') {
    main.innerHTML = id ? regionalBaskets(id) : heading('I-REX', 'Curated baskets', 'Explore properties by region.') +
      `<div class="regional-grid">${regionalBaskets()}</div>`;
  }
  else if (page === 'market') marketplace();
  else if (page === 'deal' && offerings.some(offer => offer.id === id)) {
    const recent = (localStorage.getItem('irex-recent-deals') ?? '').split(',');
    localStorage.setItem('irex-recent-deals', [id, ...recent.filter(item => item && item !== id)].slice(0, 4).join(','));
    deal(findOffering(id));
  }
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
    main.innerHTML = heading('DEMO RECEIPT', 'Allocation recorded', findOffering(receipt.offeringId).name) + risk +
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
  const identityChanged = account?.uid !== profile?.uid;
  account = profile;
  if (identityChanged || ['', '#home', '#account', '#admin'].includes(location.hash)) render();
});
watchInfrastructure(items => {
  catalogUnavailable = false;
  infrastructure = items;
  updateMarketplaceListings();
}, () => {
  catalogUnavailable = true;
  updateMarketplaceListings();
});
