"use strict";

const brandLogos = {
  larasmile: "lara-smile.png", larasmilepremium: "lara-smile-premium.svg", mtturkey: "mtturkey.webp",
  medworld: "medworld.svg", cosmosclinic: "cosmos-clinic.png", renuaclinic: "renua-clinic.svg", renuahair: "renua-hair.png",
  renuatr: "renua-clinic.svg"
};
function brandTitle(label, company = label, title = esc(label)) {
  const logo = brandLogos[companyKey(company)];
  return logo ? `<span class="brand-title"><img class="brand-logo" src="logos/${logo}" alt="">${title}</span>` : title;
}
function brandLogoOnly(company) {
  const logo = brandLogos[companyKey(company)];
  return logo ? `<img class="brand-logo-only" src="logos/${logo}" alt="${esc(company)}" title="${esc(company)}">` : `<span class="brand-name-fallback">${esc(company)}</span>`;
}
function adOwnerOf(company, account) {
  const index = adBrands.findIndex((brand) => channelKey(brand) === channelKey(company));
  return index >= 0 ? adOwners[account]?.[index] || "" : "";
}

function channelAction(label, page, area, entry, section, style = "secondary") {
  return button(label, {
    style,
    data: `data-view="${page}" data-area="${area}" data-entity="${entry.id}"${section ? ` data-section="${section}"` : ""}`
  });
}
const sectionEdit = (area, entry, key) => channelAction("Düzenle", "entry", area, entry, key, "plain");
function detailSection(area, entry, key, content, heading = groups[key].label) {
  const edit = state.page === "report" ? "" : sectionEdit(area, entry, key);
  return `<section class="section">${sectionHead(heading, "", edit)}${content}</section>`;
}
function externalLink(value, label) {
  const href = validLink(value);
  return href ? `<a class="report-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : "—";
}
function entityLink(area, entry) {
  return brandTitle(entry.label, entry.fixed.company, channelAction(entry.label, area, area, entry, "", "plain"));
}
function entityEdit(area, entry) {
  return `<span class="channel-edit">${channelAction("Veri gir", "entry", area, entry, channels[area].single, "plain")}</span>`;
}
function metricLine(items) {
  return `<dl class="channel-metrics">${items.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}
function rowNote(note) {
  return note ? `<p class="channel-note">${esc(note)}</p>` : "";
}

function advertisingRows(report) {
  return channels.advertising.entries.map((entry) => ({
    entry, ...adMetrics(channelRows(report, "accounts", entry), channelRows(report, "ads", entry))
  }));
}
const adSummaryHeaders = ["Kırılım", "Doğrulanan harcama", "Platform sonuçları", "Dönüşüm başı maliyet"];
function adPlatformResults(metrics) {
  const google = [
    [metrics.googleForms, "form"], [metrics.googleWhatsApp, "WhatsApp tıklaması"], [metrics.googleCalls, "arama"], [metrics.googleOffers, "teklif"]
  ];
  const meta = [
    [metrics.metaForms, "form"], [metrics.metaMessages, "mesajlaşma başlangıcı"], [metrics.metaWhatsApp, "WhatsApp"],
    [metrics.metaCalls, "arama"], [metrics.metaOffers, "teklif"], [metrics.metaApplications, "başvuru"]
  ];
  return [["Google Ads", metrics.googleConversions, google], ["Meta Ads", metrics.metaConversions, meta]].flatMap(([platform, conversions, values]) => {
    if (conversions === null) return [];
    const breakdown = values.filter(([value]) => value !== null).map(([value, label]) => `${numberFormat.format(value)} ${label}`);
    return [`${platform} · ${numberFormat.format(conversions)} dönüşüm${breakdown.length ? ` (${breakdown.join(" · ")})` : ""}`];
  });
}
const adPlatformText = (metrics) => adPlatformResults(metrics).join(" / ") || "—";
function advertisingSummary(rows) {
  const types = Object.keys(adOwners);
  const byMarket = adMarkets.map((market) => [market, rows.filter((row) => row.entry.fixed.market === market)]);
  const unknown = rows.filter((row) => !row.entry.fixed.market && row.recorded);
  if (unknown.length) byMarket.push([adMarketLabel(""), unknown]);
  const byPlatform = types.map((type) => [type, rows.filter((row) => row.entry.fixed.account === type)]);
  return [...byMarket, ["Tüm markalar", rows], ...byPlatform].map(([label, selected]) => {
    const n = adTotals(selected);
    return [label, amount(n.spend), adPlatformText(n), amount(costPerLead(n.conversionSpend, n.costedConversions))];
  });
}
function resultText(rows) {
  const results = [
    ...Object.entries(adResultFields).map(([key, label]) => [label, total(rows, key)]),
    ...adResultTypes.map((type) => [type.toLocaleLowerCase("tr-TR"), total(rows.filter((row) => row.resultType === type), "results")])
  ];
  return results.filter(([, value]) => value !== null).map(([type, value]) => `${numberFormat.format(value)} ${type}`).join(" · ") || "—";
}
const adGroupHeaders = ["Reklam", "Mecra", "Günlük bütçe", "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Toplam lead", "Lead başı maliyet", "Dağılım"];
const adPurposeLabel = (purpose) => purpose || "Amacı belirtilmedi";
function adOrder(first, second, order) {
  const position = (value) => order.includes(value) ? order.indexOf(value) : order.length;
  return position(first) - position(second) || first.localeCompare(second, "tr");
}
function groupedAds(campaigns) {
  const groupsByName = new Map();
  for (const row of campaigns) {
    const company = adBrands.find((brand) => channelKey(brand) === channelKey(row.company)) || row.company || "Şirket belirtilmedi";
    const dimensions = { company, market: row.market || "", group: adGroupOf(row), account: row.account || "", purpose: row.purpose || "" };
    const key = JSON.stringify(Object.values(dimensions).map(channelKey));
    if (!groupsByName.has(key)) groupsByName.set(key, { ...dimensions, campaigns: [] });
    groupsByName.get(key).campaigns.push(row);
  }
  return [...groupsByName.values()].sort((a, b) =>
    adOrder(a.company, b.company, adBrands) || adOrder(a.market, b.market, adMarkets) || adOrder(a.group, b.group, adGroupLabels)
    || adOrder(a.account, b.account, ["Google Ads", "Meta"]) || adOrder(a.purpose, b.purpose, adPurposes)
  );
}
function groupLeadCount(row, report) {
  const fromAds = total(row.campaigns, "leads");
  if (fromAds !== null) return fromAds;
  const list = report?.adGroupLeads || [];
  const match = list.find((item) =>
    channelKey(item.company) === channelKey(row.company)
    && channelKey(item.account) === channelKey(row.account)
    && channelKey(item.market || "Yurtdışı") === channelKey(row.market || "Yurtdışı")
    && channelKey(item.adGroup) === channelKey(row.group)
  );
  if (match) return Number(match.leads);
  const accountRows = (report?.accounts || []).filter((item) => adAccountKey(item) === adAccountKey(row));
  return accountRows.length === 1 && rowNumber(accountRows[0], "crm") === 0 ? 0 : null;
}
const displayGroupLeadCount = (leads) => leads === null ? "Grup kırılımı yok" : count(leads);
function groupedAdValues(row, report) {
  const n = adMetrics([], row.campaigns);
  const conv = sumConversions(row.campaigns);
  const leads = groupLeadCount(row, report);
  return [row.group, row.account || "—", amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), displayGroupLeadCount(leads), amount(costPerLead(n.spend, leads)), resultText(row.campaigns)];
}
const platformTableHeaders = () => ["Reklam", "Günlük bütçe", "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Toplam lead", "Lead başı maliyet", "Dağılım"];
function platformGroupValues(row, report) {
  const n = adMetrics([], row.campaigns);
  const conv = sumConversions(row.campaigns);
  const leads = groupLeadCount(row, report);
  return [row.group, amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), displayGroupLeadCount(leads), amount(costPerLead(n.spend, leads)), resultText(row.campaigns)];
}
function campaignTable(rows) {
  const headers = ["Kampanya", "Günlük bütçe", "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Dağılım"];
  const allCampaigns = rows.flatMap((group) => group.campaigns);
  const foot = allCampaigns.length > 1 ? (() => {
    const n = adMetrics([], allCampaigns);
    const conv = sumConversions(allCampaigns);
    return ["Toplam", amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), resultText(allCampaigns)].map(esc);
  })() : null;
  return table(headers, rows.flatMap((group) =>
    [...group.campaigns].sort((a, b) => (rowNumber(b, "spend") ?? -1) - (rowNumber(a, "spend") ?? -1)).map((row) => {
      const spend = rowNumber(row, "spend");
      const conv = rowConversions(row);
      const meta = [group.group, row.status, row.service, row.language, row.region].filter(Boolean).join(" · ");
      return [
        `<span class="ad-detail-name">${dash(row.ad)}</span>${meta ? `<small class="ad-detail-meta">${esc(meta)}</small>` : ""}${row.note ? `<small class="ad-detail-note">${esc(row.note)}</small>` : ""}`,
        amount(rowNumber(row, "budget")), amount(spend),
        stat(conv), amount(costPerLead(spend, conv)),
        esc(resultText([row]))
      ];
    })
  ), "", foot);
}
function detailsDrawer(rows) {
  const totalCount = rows.reduce((sum, group) => sum + group.campaigns.length, 0);
  return `<details class="ad-campaign-details"><summary><span class="ad-details-toggle">Kampanya detayları</span><span class="ad-details-count">${count(totalCount)}</span></summary><div class="ad-details-box">${campaignTable(rows)}</div></details>`;
}
function groupedAdvertising(campaigns, showBrand = true, report = null) {
  const rows = groupedAds(campaigns);
  if (!rows.length) return '<p class="empty">Bu gün için reklam veya kampanya kaydı yok.</p>';
  if (!showBrand) {
    return `<div class="ad-card-table">${table(platformTableHeaders(), rows.map((row) => platformGroupValues(row, report).map(esc)), "")}</div>${detailsDrawer(rows)}`;
  }
  const brands = new Set(rows.map((row) => row.company));
  return [...brands].map((company) => {
    const selected = rows.filter((row) => row.company === company);
    return `<div class="ad-market-group">${table(adGroupHeaders, selected.map((row) => groupedAdValues(row, report).map(esc)), "")}${detailsDrawer(selected)}</div>`;
  }).join("");
}
function turkeyFootnote(trAds, trAccounts) {
  const campaignPlatforms = new Set(trAds.map((row) => channelKey(row.account)));
  const accountOnlyRows = trAccounts.filter((row) => !campaignPlatforms.has(channelKey(row.account)) && rowNumber(row, "spend") !== null);
  const rows = [...trAds, ...accountOnlyRows];
  if (!rows.length) return "";
  const items = rows.map((row) => {
    const parts = [row.account, row.purpose, row.ad].filter(Boolean).map(esc);
    const spend = rowNumber(row, "spend");
    const res = resultText([row]);
    const metrics = [spend !== null ? `<strong>${esc(amount(spend))}</strong>` : "", res !== "—" ? esc(res) : ""].filter(Boolean).join(" · ");
    return `<span class="ad-tr-item">${parts.join(" · ")}${metrics ? ` · ${metrics}` : ""}</span>`;
  });
  return `<div class="ad-tr-note"><span class="ad-tr-label">Türkiye ek bilgi</span><div class="ad-tr-items">${items.join("")}</div></div>`;
}
function brandPlatformCard(company, platform, platformAds, platformAccounts, report) {
  if (!platformAds.length && !platformAccounts.length) return "";
  const isGoogle = channelKey(platform) === "googleads";
  const owner = adOwnerOf(company, platform);
  const title = isGoogle ? "Google Ads" : "Meta Reklamları";
  const dotClass = isGoogle ? "google" : "meta";
  const cardMetrics = adMetrics(platformAccounts, platformAds);
  const unattributedCrm = total(platformAccounts, "unattributedCrm") ?? 0;
  let body = "";
  if (platformAds.length) {
    const rows = groupedAds(platformAds);
    const campaignConversions = sumConversions(platformAds);
    const campaignLeads = rows.map((row) => groupLeadCount(row, report));
    const accountLeads = total(platformAccounts, "crm");
    const leadTotal = sumValues(campaignLeads);
    const hasAccountLeadTotal = accountLeads !== null && (campaignLeads.includes(null) || accountLeads !== leadTotal);
    const foot = rows.length > 1 || cardMetrics.conversions !== campaignConversions || hasAccountLeadTotal ? (() => {
      const conv = cardMetrics.conversions;
      const leads = accountLeads ?? leadTotal;
      const accountResults = resultText(platformAccounts);
      return ["Toplam", amount(cardMetrics.budget), amount(cardMetrics.spend), stat(conv), amount(costPerLead(cardMetrics.spend, conv)), count(leads), amount(costPerLead(cardMetrics.spend, (leads ?? 0) - unattributedCrm)), accountResults === "—" ? resultText(platformAds) : accountResults].map(esc);
    })() : null;
    body = `<div class="ad-card-table">${table(platformTableHeaders(), rows.map((row) => platformGroupValues(row, report).map(esc)), "", foot)}</div>${detailsDrawer(rows)}`;
  } else {
    const n = cardMetrics;
    const conv = n.conversions;
    const leads = total(platformAccounts, "crm") ?? total(platformAccounts, "leads");
    const breakdown = resultText(platformAccounts);
    const note = breakdown === "—" ? platformAccounts.map((row) => row.note).filter(Boolean).join(" · ") || "—" : breakdown;
    const summaryRow = ["Hesap özeti", amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), count(leads), amount(costPerLead(n.spend, (leads ?? 0) - unattributedCrm)), note].map(esc);
    body = `<div class="ad-card-table">${table(platformTableHeaders(), [summaryRow], "")}</div>`;
  }
  const metaPills = [
    cardMetrics.budget !== null ? `<span class="ad-budget-badge"><span class="ad-owner-kicker">Bütçe</span>${esc(amount(cardMetrics.budget))}</span>` : "",
    owner ? `<span class="ad-owner-badge"><span class="ad-owner-kicker">Yöneten</span>${esc(owner)}</span>` : ""
  ].filter(Boolean).join("");
  return `<div class="ad-platform-card">
    <div class="ad-card-head">
      <div class="ad-card-title"><span class="ad-platform-dot ${dotClass}" aria-hidden="true"></span><span>${esc(title)}</span></div>
      ${metaPills ? `<div class="ad-card-meta">${metaPills}</div>` : ""}
    </div>
    <div class="ad-card-body">${body}</div>
  </div>`;
}
function brandAdvertisingCards(report) {
  const allAds = groupRows(report, "ads");
  const allAccounts = groupRows(report, "accounts");
  const extraBrands = [...allAds, ...allAccounts]
    .map((row) => adBrands.find((brand) => channelKey(brand) === channelKey(row.company)) || row.company)
    .filter((company) => company && !adBrands.some((brand) => channelKey(brand) === channelKey(company)));
  const brands = [...new Set([...adBrands, ...extraBrands])];
  const blocks = brands.map((company) => {
    const matchBrand = (row) => channelKey(row.company) === channelKey(company);
    const brandAds = allAds.filter(matchBrand);
    const brandAccounts = allAccounts.filter(matchBrand);
    const mainAds = brandAds.filter((row) => channelKey(row.market) !== "turkiye");
    const mainAccounts = brandAccounts.filter((row) => channelKey(row.market) !== "turkiye");
    const trAds = brandAds.filter((row) => channelKey(row.market) === "turkiye");
    const trAccounts = brandAccounts.filter((row) => channelKey(row.market) === "turkiye");
    const cards = ["Google Ads", "Meta"].map((platform) => {
      const matchPlatform = (row) => channelKey(row.account) === channelKey(platform);
      return brandPlatformCard(company, platform, mainAds.filter(matchPlatform), mainAccounts.filter(matchPlatform), report);
    }).filter(Boolean);
    const trNote = turkeyFootnote(trAds, trAccounts);
    if (!cards.length && !trNote) return "";
    return `<article class="ad-brand-section">
      <div class="ad-brand-head">${brandLogoOnly(company)}</div>
      ${cards.length ? `<div class="ad-platform-cards">${cards.join("")}</div>` : ""}
      ${trNote}
    </article>`;
  }).filter(Boolean);
  return blocks.length ? `<div class="ad-brand-list">${blocks.join("")}</div>` : '<p class="empty">Bu gün için reklam veya kampanya kaydı yok.</p>';
}
function marketAccounts(rows, market) {
  const hasClassifiedAccount = new Set(rows.filter(({ entry, recorded }) => entry.fixed.market && (entry.known || recorded)).map(({ entry }) => `${entry.fixed.account}\0${entry.label}`));
  return rows.filter(({ entry, recorded }) => entry.fixed.market === market
    && (recorded || entry.known || (!market && !hasClassifiedAccount.has(`${entry.fixed.account}\0${entry.label}`))));
}
function advertisingInfographic(report, rows) {
  const googleRows = rows.filter((row) => channelKey(row.entry.fixed.account) === "googleads");
  const metaRows = rows.filter((row) => channelKey(row.entry.fixed.account) === "meta");
  const totalBudget = sumValues(rows.map((row) => row.budget ?? null));
  const googleBudget = sumValues(googleRows.map((row) => row.budget ?? null)) ?? 0;
  const metaBudget = sumValues(metaRows.map((row) => row.budget ?? null)) ?? 0;
  const budgetBase = googleBudget + metaBudget;
  const googleBudgetPct = budgetBase > 0 ? Math.round((googleBudget / budgetBase) * 100) : 0;
  const metaBudgetPct = budgetBase > 0 ? 100 - googleBudgetPct : 0;

  const totals = adTotals(rows);
  const google = adTotals(googleRows);
  const meta = adTotals(metaRows);
  const totalSpend = totals.spend;
  const googleSpend = google.spend ?? 0;
  const metaSpend = meta.spend ?? 0;
  const spendBase = googleSpend + metaSpend;
  const googleSpendPct = spendBase > 0 ? Math.round((googleSpend / spendBase) * 100) : 0;
  const metaSpendPct = spendBase > 0 ? 100 - googleSpendPct : 0;

  const googleConv = google.googleConversions;
  const metaConv = meta.metaConversions;
  const totalConv = totals.conversions;
  const convBase = (googleConv ?? 0) + (metaConv ?? 0);
  const googleConvPct = convBase > 0 ? Math.round(((googleConv ?? 0) / convBase) * 100) : 0;
  const metaConvPct = convBase > 0 ? 100 - googleConvPct : 0;

  const kommoLeads = sumValues(rows.map((row) => {
    const crm = total(channelRows(report, "accounts", row.entry), "crm");
    if (crm !== null) return crm;
    const leadAds = channelRows(report, "ads", row.entry).filter((item) => item.purpose !== "İş ilanı");
    return total(leadAds, "leads");
  }));
  const convRatio = totalConv > 0 && kommoLeads !== null ? Math.min(100, Math.round((kommoLeads / totalConv) * 100)) : 0;

  return `<section class="ad-infographic" aria-label="Günlük reklam özeti">
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("calendar")}</span>
        <span class="ad-info-kicker">Belirlenen Bütçe</span>
      </div>
      <div class="ad-info-value">${esc(amount(totalBudget))}</div>
      <p class="ad-info-phrase">Günlük toplam reklam bütçesi</p>
      ${budgetBase > 0 ? `<div class="ad-info-bar" aria-hidden="true"><span class="bar-google" style="width:${googleBudgetPct}%"></span><span class="bar-meta" style="width:${metaBudgetPct}%"></span></div>
      <div class="ad-info-legend"><span><i class="dot-google"></i>Google %${googleBudgetPct}</span><span><i class="dot-meta"></i>Meta %${metaBudgetPct}</span></div>` : ""}
    </div>
    <div class="ad-info-arrow" aria-hidden="true">${icon("right")}</div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("wallet")}</span>
        <span class="ad-info-kicker">Reklam Harcaması</span>
      </div>
      <div class="ad-info-value">${esc(amount(totalSpend))}</div>
      <p class="ad-info-phrase">Bugün reklamlarımız harcadı</p>
      ${spendBase > 0 ? `<div class="ad-info-bar" aria-hidden="true"><span class="bar-google" style="width:${googleSpendPct}%"></span><span class="bar-meta" style="width:${metaSpendPct}%"></span></div>
      <div class="ad-info-legend"><span><i class="dot-google"></i>Google %${googleSpendPct}</span><span><i class="dot-meta"></i>Meta %${metaSpendPct}</span></div>` : ""}
    </div>
    <div class="ad-info-arrow" aria-hidden="true">${icon("right")}</div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("signal")}</span>
        <span class="ad-info-kicker">Toplam Dönüşüm</span>
      </div>
      <div class="ad-info-value">${esc(stat(totalConv))}</div>
      <p class="ad-info-phrase">Dönüşüm aldı</p>
      ${convBase > 0 ? `<div class="ad-info-bar" aria-hidden="true"><span class="bar-google" style="width:${googleConvPct}%"></span><span class="bar-meta" style="width:${metaConvPct}%"></span></div>
      <div class="ad-info-legend"><span><i class="dot-google"></i>Google ${esc(stat(googleConv ?? 0))}</span><span><i class="dot-meta"></i>Meta ${esc(stat(metaConv ?? 0))}</span></div>` : ""}
    </div>
    <div class="ad-info-arrow" aria-hidden="true">${icon("right")}</div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("users")}</span>
        <span class="ad-info-kicker">Toplam Lead</span>
      </div>
      <div class="ad-info-value">${esc(count(kommoLeads))}</div>
      <p class="ad-info-phrase">Lead getirdi</p>
      <div class="ad-info-bar" aria-hidden="true"><span class="bar-lead" style="width:${convRatio}%"></span></div>
      <div class="ad-info-legend"><span><i class="dot-lead"></i>Kommo kaynak filtresi</span></div>
    </div>
  </section>`;
}
function advertisingOverview(report) {
  const rows = advertisingRows(report);
  const infographic = advertisingInfographic(report, rows);
  const summary = `<section class="section">${sectionHead("Günlük reklam özeti", "Parantez içindeki sayılar, platform toplamının kayda geçen kırılımını gösterir.")}${table(adSummaryHeaders, advertisingSummary(rows), "")}</section>`;
  const campaignGroups = `<section class="ad-showcase">${brandAdvertisingCards(report)}</section>`;
  return infographic + campaignGroups + summary + weekTable(report);
}
function advertisingDetail(report, entry) {
  const area = "advertising";
  const accounts = channelRows(report, "accounts", entry);
  const ads = channelRows(report, "ads", entry);
  const n = adMetrics(accounts, ads);
  const leads = total(accounts, "crm") ?? n.leads;
  const main = metricLine([["Güncel bütçe", amount(n.budget)], ["Günlük harcama", amount(n.spend)], ["Toplam dönüşüm", stat(n.conversions)], ["Dönüşüm başı maliyet", amount(costPerLead(n.conversionSpend, n.costedConversions))], ["Kommo reklam lead’i", count(leads)]]);
  const results = n.conversions === null ? "" : rowNote(adPlatformText(n));
  return detailSection(area, entry, "accounts", main + results + rowNote(accounts[0]?.note)) + detailSection(area, entry, "ads", groupedAdvertising(ads, false, report), n.active === null ? "Kampanyalar" : `Kampanyalar · ${n.active} kampanya yayında`);
}
function adMarketSwitch(entry) {
  const peers = adEntries.filter(({ fixed }) => fixed.account === entry.fixed.account && fixed.company === entry.fixed.company);
  return `<div class="ad-market-switch" aria-label="Hesap pazarı"><strong>Hesap pazarı</strong>${[...adMarkets, ""].map((market) => {
    const option = peers.find(({ fixed }) => fixed.market === market);
    return option === entry ? tag(adMarketLabel(market), "green") : channelAction(adMarketLabel(market), "advertising", "advertising", option, "", "plain");
  }).join("")}</div>`;
}
function socialRows(report, date) {
  return channels.socialReport.entries.map((entry) => {
    const sums = channelRows(report, "social", entry);
    const posts = channelRows(report, "posts", entry);
    return { entry, reach: total(sums, "reach"), viewers: total(sums, "viewers"), engagement: total(sums, "engagement"), published: publishedCount(report, entry, date), planned: posts.length ? posts.filter((row) => row.plannedDate === date && row.publishedDate !== date).length : null, recorded: sums.length + posts.length > 0 };
  });
}
function socialOverview(report, date) {
  const rows = socialRows(report, date).map((row) => [
    entityLink("socialReport", row.entry), count(row.reach), count(row.viewers), count(row.engagement), count(row.published), count(row.planned), entityEdit("socialReport", row.entry)
  ]);
  return `<section class="section">${sectionHead("Sosyal medya hesapları")}${table(["Hesap", "Erişim", "Görüntüleyen", "Etkileşim", "O gün yayınlanan", "Planlı, o gün çıkmayan", "Giriş"], rows, "")}</section>`;
}
function postTiming(row, date) {
  if (row.plannedDate && row.publishedDate) return row.plannedDate === row.publishedDate ? tag("Plan gününde", "green") : tag("Farklı günde", "amber");
  if (row.publishedDate) return tag("Tarih planlanmamış");
  if (!row.plannedDate) return "—";
  return row.plannedDate < date ? tag("Gecikti", "red") : tag("Bekliyor", "amber");
}
function postCard(row, date) {
  const image = validLink(row.thumbnail);
  const preview = image ? `<img class="post-image" src="${esc(image)}" alt="${esc(`${row.title} önizlemesi`)}" width="144" height="100" loading="lazy" referrerpolicy="no-referrer">` : "";
  const dateValue = (key) => row[key] ? esc(valueDate(row[key])) : "—";
  const networks = Object.entries(postNetworks).map(([key, label]) => `<div><dt>${label}</dt><dd>${statTag(row[key])}${row[`${key}Url`] ? ` ${externalLink(row[`${key}Url`], "Gönderiyi aç")}` : ""}</dd></div>`).join("");
  return `<article class="post-record">${preview}<div class="post-body"><h3>${dash(row.title)}</h3><p class="post-type">${dash(row.type)}${row.url ? ` · ${externalLink(row.url, "Paylaşımı aç")}` : ""}</p><dl class="post-facts"><div><dt>Planlanan tarih</dt><dd>${dateValue("plannedDate")}</dd></div><div><dt>Yayın tarihi</dt><dd>${dateValue("publishedDate")} ${postTiming(row, date)}</dd></div><div><dt>Planlanan konsept</dt><dd>${dash(row.concept)} ${statTag(row.alignment)}</dd></div>${networks}</dl>${rowNote(row.note)}</div></article>`;
}
function socialDetail(report, entry, date) {
  const area = "socialReport";
  const totals = channelRows(report, "social", entry);
  const posts = channelRows(report, "posts", entry);
  const head = metricLine([["Erişim", count(total(totals, "reach"))], ["Etkileşim", count(total(totals, "engagement"))], ["O gün yayınlanan", count(publishedCount(report, entry, date))], ["Yanıt bekleyen", count(total(totals, "pending"))]]);
  const platformStats = table(["Platform", "Erişim", "Görüntüleyen", "Etkileşim", "Not"], totals.map((row) => [dash(row.platform), stat(row.reach), stat(row.viewers), stat(row.engagement), dash(row.note)]), "Bu gün için platform istatistiği yok.");
  return detailSection(area, entry, "social", head + platformStats) + detailSection(area, entry, "posts", posts.length
    ? `<div class="post-list">${posts.map((row) => postCard(row, date)).join("")}</div>` : '<p class="empty">Bu gün için içerik veya yayın planı kaydı yok.</p>');
}

function webRows(report) {
  return channels.webReport.entries.map((entry) => {
    const [site = {}] = channelRows(report, "sites", entry);
    const sources = channelRows(report, "traffic", entry);
    const work = channelRows(report, "siteWork", entry);
    const keywords = channelRows(report, "seo", entry);
    return { entry, site, sources, work, keywords, visits: rowNumber(site, "visits") ?? total(sources, "visits"), recorded: hasText(site) || sources.length + work.length + keywords.length > 0 };
  });
}
function webInfographic(report, rows) {
  const totalVisits = sumValues(rows.map((row) => row.visits));
  const totalImpr = sumValues(rows.map((row) => rowNumber(row.site, "impressions")));
  const totalClicks = sumValues(rows.map((row) => rowNumber(row.site, "clicks")));
  const totalAiImpr = sumValues(rows.map((row) => rowNumber(row.site, "aiImpressions")));
  const totalAiClicks = sumValues(rows.map((row) => rowNumber(row.site, "aiClicks")));
  const topSite = [...rows].filter((row) => row.visits !== null).sort((a, b) => b.visits - a.visits)[0];

  const monthPrefix = (state.date || "").slice(0, 7);
  const allMonthReports = typeof reports === "object" && reports && monthPrefix
    ? Object.entries(reports).filter(([date]) => date.startsWith(monthPrefix)).map(([, item]) => item)
    : [];
  const seoPool = (allMonthReports.length ? allMonthReports : [report]).flatMap((item) => groupRows(item, "seo"));
  const byTerm = new Map();
  for (const row of seoPool) {
    const label = normalize(row.keyword);
    if (!label) continue;
    const key = label.toLocaleLowerCase("tr-TR");
    if (!byTerm.has(key)) byTerm.set(key, { label, clicks: 0, impressions: 0 });
    const entry = byTerm.get(key);
    entry.clicks += rowNumber(row, "clicks") ?? 0;
    entry.impressions += rowNumber(row, "impressions") ?? 0;
  }
  const topTerm = [...byTerm.values()].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)[0];

  return `<section class="ad-infographic web-infographic" aria-label="Web siteleri özeti">
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("users")}</span>
        <span class="ad-info-kicker">Toplam Ziyaretçi</span>
      </div>
      <div class="ad-info-value">${esc(count(totalVisits))}</div>
      <p class="ad-info-phrase">Tüm siteler toplam oturum</p>
      <div class="ad-info-legend"><span><i class="dot-google"></i>${topSite ? `En yüksek: ${esc(topSite.entry.label)} (${esc(count(topSite.visits))})` : `${rows.length} site`}</span></div>
    </div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("globe")}</span>
        <span class="ad-info-kicker">Arama Görünürlüğü</span>
      </div>
      <div class="ad-info-value">${esc(count(totalImpr))}</div>
      <p class="ad-info-phrase">Toplam aramada göründü</p>
      <div class="ad-info-legend"><span><i class="dot-google"></i>${esc(count(totalClicks))} tıklama</span>${totalAiImpr !== null ? `<span><i class="dot-meta"></i>Yapay zeka ${esc(count(totalAiImpr))} / ${esc(count(totalAiClicks ?? 0))}</span>` : ""}</div>
    </div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("search")}</span>
        <span class="ad-info-kicker">Ayın En Çok Tıklanan Terimi</span>
      </div>
      <div class="ad-info-value web-info-term">${topTerm ? esc(topTerm.label) : "—"}</div>
      <p class="ad-info-phrase">Tüm siteler içinde lider sorgu</p>
      ${topTerm ? `<div class="ad-info-legend"><span><i class="dot-lead"></i>${esc(count(topTerm.clicks))} tıklama · ${esc(count(topTerm.impressions))} gösterim</span></div>` : ""}
    </div>
  </section>`;
}
function webOverview(report) {
  const list = webRows(report);
  const rows = list.map((row) => [
    entityLink("webReport", row.entry), statTag(row.site.publish), statTag(row.site.status), count(row.visits), `${stat(row.site.impressions)} / ${stat(row.site.clicks)}`, isSet(row.site.aiImpressions) || isSet(row.site.aiClicks) ? `${stat(row.site.aiImpressions)} / ${stat(row.site.aiClicks)}` : "—", row.work.length ? count(row.work.length) : "—", entityEdit("webReport", row.entry)
  ]);
  const totalVisits = sumValues(list.map((row) => row.visits));
  const totalImpr = sumValues(list.map((row) => rowNumber(row.site, "impressions")));
  const totalClicks = sumValues(list.map((row) => rowNumber(row.site, "clicks")));
  const totalAiImpr = sumValues(list.map((row) => rowNumber(row.site, "aiImpressions")));
  const totalAiClicks = sumValues(list.map((row) => rowNumber(row.site, "aiClicks")));
  const totalWork = list.reduce((sum, row) => sum + row.work.length, 0);
  const foot = ["Toplam", "", "", count(totalVisits), `${count(totalImpr)} / ${count(totalClicks)}`, totalAiImpr !== null || totalAiClicks !== null ? `${count(totalAiImpr ?? 0)} / ${count(totalAiClicks ?? 0)}` : "—", totalWork ? count(totalWork) : "—", ""].map(esc);
  return webInfographic(report, list) + `<section class="ad-showcase"><div class="ad-platform-card">
    <div class="ad-card-head">
      <div class="ad-card-title"><span class="ad-platform-dot google" aria-hidden="true"></span><span>Site listesi</span></div>
      <div class="ad-card-meta"><span class="ad-owner-badge"><span class="ad-owner-kicker">Takip</span>${count(list.length)} site</span></div>
    </div>
    <div class="ad-card-body"><div class="ad-card-table web-list-table">${table(["Site", "Yayın durumu", "Site sağlığı", "Oturum", "Gösterim / Tıklama", "Yapay zeka", "Yapılan işlem", "Giriş"], rows, "", foot)}</div></div>
  </div></section>`;
}
function webDetail(report, entry) {
  const area = "webReport";
  const { site, sources, work, keywords, visits } = webRows(report).find((row) => row.entry === entry);
  const health = metricLine([
    ["Yayın", statTag(site.publish)], ["Site sağlığı", statTag(site.status)], ["Formdan CRM’e test", statTag(site.form)],
    ["Günlük oturum", count(visits)], ["Arama gösterimi", stat(site.impressions)], ["Arama tıklaması", stat(site.clicks)],
    ...(isSet(site.aiImpressions) || isSet(site.aiClicks) ? [["Yapay zeka gösterimi", stat(site.aiImpressions)], ["Yapay zeka tıklaması", stat(site.aiClicks)]] : [])
  ]);
  const cardWrap = (content, cls = "") => `<div class="ad-platform-card"><div class="ad-card-body"><div class="ad-card-table ${cls}">${content}</div></div></div>`;
  const workTable = cardWrap(table(["İşlem", "Tür", "Sorumlu", "Sonuç"], work.map((row) => [row.url ? externalLink(row.url, row.work) || dash(row.work) : dash(row.work), dash(row.type), dash(row.owner), dash(row.note)]), "Bu gün için işlem kaydı yok."), "web-text-table");
  const sourceTable = cardWrap(table(["Kaynak", "Oturum", "Ayrıntı"], sources.map((row) => [dash(row.source), stat(row.visits), dash(row.detail)]), "Bu gün için trafik kaynağı kaydı yok."), "web-source-table");
  const seoTable = cardWrap(table(["Anahtar kelime", "Dönem", "Gösterim", "Tıklama", "Ort. konum", "Not"], keywords.map((row) => [dash(row.keyword), dash(row.window || "Son 7 gün"), stat(row.impressions), stat(row.clicks), stat(row.position), dash(row.note)]), "Bu gün için anahtar kelime kaydı yok."), "web-seo-table");
  return detailSection(area, entry, "sites", health + rowNote(site.note)) + detailSection(area, entry, "siteWork", workTable) + detailSection(area, entry, "traffic", sourceTable) + detailSection(area, entry, "seo", seoTable);
}

function crmRows(report) {
  return channels.crmReport.entries.map((entry) => {
    const base = channelRows(report, "kommo", entry);
    const findings = channelRows(report, "crmFindings", entry);
    const stages = channelRows(report, "stages", entry);
    const open = findings.filter((row) => row.status !== "Tamamlandı").length;
    return { entry, base, findings, stages, open, metrics: crmMetrics(base), recorded: base.length + findings.length + stages.length > 0 };
  });
}
function crmOverview(report) {
  const rows = crmRows(report).map((row) => {
    const n = row.metrics;
    return [entityLink("crmReport", row.entry), count(n.leads), count(n.meta), count(n.google), count(n.organic), count(n.unknown), count(n.offers), count(n.sales), row.recorded ? count(row.open) : "—", entityEdit("crmReport", row.entry)];
  });
  return `<section class="section">${sectionHead("Kommo hesapları")}${table(["Hesap", "Yeni lead", "Meta", "Google Ads", "Organik", "Belirsiz", "Günün teklifi", "Günün satışı", "Açık bulgu", "Giriş"], rows, "")}</section>`;
}
function crmDetail(report, entry) {
  const area = "crmReport";
  const { base, findings, stages, metrics: n } = crmRows(report).find((row) => row.entry === entry);
  const summary = metricLine([["Yeni lead", count(n.leads)], ["Meta", count(n.meta)], ["Google Ads", count(n.google)], ["Organik", count(n.organic)], ["Kaynağı belirsiz", count(n.unknown)], ["Bugün gelenlerden satış", count(n.converted)], ["Günün teklifleri", count(n.offers)], ["Günün satışları", count(n.sales)]]);
  const stageList = table(["Kommo aşaması", "Bugün gelen lead"], stages.map((row) => [dash(row.stage), stat(row.leads)]), "Bu gün için aşama dağılımı girilmedi.");
  const issueCounts = crmIssueTypes.map((type) => [type, base[0]?.audit === "Kontrol edildi" || findings.some((row) => row.issue === type) ? count(findings.filter((row) => row.issue === type && row.status !== "Tamamlandı").length) : "—"]);
  const findingTable = table(["Bulgu", "Kommo kaydı", "Sorumlu", "Öncelik", "Durum", "Not"], findings.map((row) => [
    dash(row.issue), row.url ? externalLink(row.url, row.record || "Kaydı aç") : dash(row.record), dash(row.owner), statTag(row.priority), statTag(row.status), dash(row.note)
  ]), "Bu gün için hata veya takip notu girilmedi.");
  const check = base[0]?.audit ? `<p class="channel-note">Kayıt kontrolü · ${esc(base[0].audit)}</p>` : "";
  return detailSection(area, entry, "kommo", summary + rowNote(base[0]?.note)) + detailSection(area, entry, "stages", stageList)
    + detailSection(area, entry, "crmFindings", check + table(["Kontrol konusu", "Açık bulgu"], issueCounts, "") + `<div class="finding-list">${findingTable}</div>`);
}

const channelViews = {
  advertising: { overview: advertisingOverview, detail: advertisingDetail },
  socialReport: { overview: socialOverview, detail: socialDetail },
  webReport: { overview: webOverview, detail: webDetail },
  crmReport: { overview: crmOverview, detail: crmDetail }
};
function channelPage(area) {
  const channel = channels[area];
  const view = channelViews[area];
  const report = currentReport();
  const date = measurementDate(report, state.date);
  const entry = state.scope?.area === area ? channelEntry(area, state.scope.id) : undefined;
  const actions = entry
    ? button("Listeye Dön", { data: `data-view="${area}"` }) + channelAction("Veri Gir", "entry", area, entry, channel.single, "primary")
    : (area === "socialReport" ? button("İçerik Takvimi", { i: "calendar", style: "primary", data: 'data-view="socialPlan"' }) : "") + button("Yönetim Raporu", { i: "document", data: 'data-view="report"' });
  const subtitle = entry ? area === "advertising" ? `${entry.fixed.account} · ${adMarketLabel(entry.fixed.market)} · ${entry.owner}` : channel.entity : "";
  const marketLinks = entry && area === "advertising" ? adMarketSwitch(entry) : "";
  return head(entry?.label || channel.title, subtitle, actions, entry?.fixed.company) + dateStrip() + demoStrip() + marketLinks + (entry ? view.detail(report, entry, date) : view.overview(report, date));
}
function homeChannels(report) {
  const date = measurementDate(report, state.date);
  const n = numbers(report);
  const media = socialRows(report, date);
  const web = webRows(report);
  const crm = crmRows(report);
  const inspected = web.filter((row) => row.site.status === "Normal" || row.site.status === "Sorun var" || row.site.publish === "Çevrimdışı");
  const problems = inspected.filter((row) => row.site.status === "Sorun var" || row.site.publish === "Çevrimdışı").length;
  const rows = [
    ["advertising", `Harcama ${amount(n.spend)}${adPlatformResults(n).length ? ` · ${adPlatformText(n)}` : ""}`],
    ["socialReport", `Erişim ${count(n.reach)} · Etkileşim ${count(n.engagement)} · ${media.filter((row) => row.recorded).length}/${media.length} hesapta veri`],
    ["webReport", `Arama tıklaması ${count(n.searchClicks)} · Oturum ${count(n.visits)} · ${inspected.length ? `${count(problems)} sorunlu site` : "Sağlık kontrolü bekliyor"}`],
    ["crmReport", `Yeni lead ${count(sumValues(crm.map((row) => row.metrics.leads)))} · Satış ${count(sumValues(crm.map((row) => row.metrics.sales)))}`]
  ];
  return `<section class="section">${sectionHead("Günlük rapor bölümleri")}<div class="channel-index">${rows.map(([key, text]) => `<div>${button(channels[key].title, { style: "plain", data: `data-view="${key}"` })}<p>${esc(text)}</p></div>`).join("")}</div></section>`;
}
function channelSummaries(report, date) {
  const ad = advertisingRows(report);
  const media = socialRows(report, date).filter((row) => row.recorded);
  const web = webRows(report).filter((row) => row.recorded);
  const crm = crmRows(report).filter((row) => row.recorded);
  const sections = [];
  const breakdown = groupedAds(groupRows(report, "ads"));
  if (breakdown.length) sections.push(["Reklamlar · Marka dağılımı", ["Marka", "Hesap pazarı", ...adGroupHeaders], breakdown.map((row) => [row.company, adMarketLabel(row.market), ...groupedAdValues(row, report)])]);
  if (ad.some((row) => row.recorded)) sections.push(["Günlük reklam özeti", adSummaryHeaders, advertisingSummary(ad)]);
  if (media.length) sections.push(["Sosyal Medya", ["Hesap", "Erişim", "Görüntüleyen", "Etkileşim", "Yayınlanan", "Planlı, o gün çıkmayan"], media.map((row) => [row.entry.label, count(row.reach), count(row.viewers), count(row.engagement), count(row.published), count(row.planned)])]);
  if (web.length) sections.push(["Web Siteleri", ["Site", "Yayın / Sağlık", "Oturum", "Gösterim / Tıklama", "İşlem"], web.map((row) => [row.entry.label, `${row.site.publish || "—"} / ${row.site.status || "—"}`, count(row.visits), `${stat(row.site.impressions)} / ${stat(row.site.clicks)}`, count(row.work.length)])]);
  if (crm.length) sections.push(["CRM Raporu", ["Hesap", "Yeni lead", "Meta", "Google Ads", "Organik", "Belirsiz", "Teklif", "Satış", "Açık bulgu"], crm.map(({ entry, metrics: n, open }) => [entry.label, count(n.leads), count(n.meta), count(n.google), count(n.organic), count(n.unknown), count(n.offers), count(n.sales), count(open)])]);
  return sections;
}
