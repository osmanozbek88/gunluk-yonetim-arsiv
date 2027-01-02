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
  return index >= 0 && (isPeriod() || isDemo() || !beforeOwner({ company, account }, state.date)) ? adOwners[account]?.[index] || "" : "";
}
function beforeOwner(row, date) {
  const platform = Object.keys(adOwnerStart).find((key) => channelKey(key) === channelKey(row.account));
  return date < (adOwnerStart[platform]?.[adBrands.findIndex((brand) => channelKey(brand) === channelKey(row.company))] || "");
}

function channelAction(label, page, area, entry, section, style = "secondary") {
  return button(label, {
    style,
    data: `data-view="${page}" data-area="${area}" data-entity="${entry.id}"${section ? ` data-section="${section}"` : ""}`
  });
}
const sectionEdit = (area, entry, key) => channelAction("Düzenle", "entry", area, entry, key, "plain");
function detailSection(area, entry, key, content, heading = groups[key].label) {
  const edit = state.page === "report" || isPeriod() ? "" : sectionEdit(area, entry, key);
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
const untypedLabel = "türü belirtilmeyen";
function adPlatformResults(metrics) {
  const google = [
    [metrics.googleForms, "form"], [metrics.googleWhatsApp, "WhatsApp tıklaması"], [metrics.googleCalls, "arama"], [metrics.googleOffers, "teklif"], [metrics.googleUntyped, untypedLabel]
  ];
  const meta = [
    [metrics.metaForms, "form"], [metrics.metaMessages, "mesajlaşma başlangıcı"], [metrics.metaWhatsApp, "WhatsApp"],
    [metrics.metaCalls, "arama"], [metrics.metaOffers, "teklif"], [metrics.metaApplications, "başvuru"], [metrics.metaUntyped, untypedLabel]
  ];
  return [["Google Ads", metrics.googleConversions, google], ["Meta Ads", metrics.metaConversions, meta]].flatMap(([platform, conversions, values]) => {
    if (conversions === null) return [];
    const typed = values.some(([value, label]) => value > 0 && label !== untypedLabel);
    const breakdown = values.filter(([value, label]) => value !== null && (typed ? value > 0 || !isPeriod() : label !== untypedLabel)).map(([value, label]) => `${numberFormat.format(value)} ${label}`);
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
  // Bazı günlerin dosyasında dönüşüm türü yoktur; dönemde kalan sayı ayrıca yazılır.
  const untyped = total(rows, "untyped");
  const typed = results.some(([, value]) => value > 0);
  if (untyped && typed) results.push([untypedLabel, untyped]);
  return results.filter(([, value]) => value !== null && (value > 0 || !typed || !isPeriod())).map(([type, value]) => `${numberFormat.format(value)} ${type}`).join(" · ") || "—";
}
const budgetHeader = () => forPeriod("Günlük bütçe", "Toplam bütçe");
const adGroupHeaders = () => ["Reklam", "Mecra", budgetHeader(), "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Toplam lead", "Lead başı maliyet", "Dağılım"];
const adPurposeLabel = (purpose) => purpose || "Amacı belirtilmedi";
function adOrder(first, second, order) {
  const position = (value) => order.includes(value) ? order.indexOf(value) : order.length;
  return position(first) - position(second) || first.localeCompare(second, "tr");
}
const adGroupKey = ({ company, market, group, account, purpose }) => JSON.stringify([company, market, group, account, purpose].map(channelKey));
function groupedAds(campaigns) {
  const groupsByName = new Map();
  for (const row of campaigns) {
    const company = adBrands.find((brand) => channelKey(brand) === channelKey(row.company)) || row.company || "Şirket belirtilmedi";
    const dimensions = { company, market: row.market || "", group: adGroupOf(row), account: row.account || "", purpose: row.purpose || "Lead toplama" };
    const key = adGroupKey(dimensions);
    if (!groupsByName.has(key)) groupsByName.set(key, { ...dimensions, campaigns: [] });
    groupsByName.get(key).campaigns.push(row);
  }
  return [...groupsByName.values()].sort((a, b) =>
    adOrder(a.company, b.company, adBrands) || adOrder(a.market, b.market, adMarkets) || adOrder(a.group, b.group, adGroupLabels)
    || adOrder(a.account, b.account, ["Google Ads", "Meta"]) || adOrder(a.purpose, b.purpose, adPurposes)
  );
}
// Reklamların hepsi formla eşleşmişse eşleşen lead, değilse hesabın Kommo kaynak filtresi sayılır.
// Facebook ve Instagram mesaj ve yorumları da (TRASH hariç) Meta lead'idir; hangi kampanyadan geldikleri bilinmediği için ayrı satırda gösterilir.
function paidMessages(accounts, ads, report) {
  const { company, account, market } = accounts[0] || ads[0] || {};
  // Meta reklamının harcama yapmadığı günün mesajı reklama yazılmaz.
  if (channelKey(account) !== "meta" || channelKey(market) === "turkiye" || !(adMetrics(accounts, ads).spend > 0)) return null;
  return total(groupRows(report, "kommo").filter((row) => channelKey(row.company) === channelKey(company)), "metaMessages");
}
function accountLeads(accounts, ads, report) {
  if (accounts.some((row) => row.periodDays)) return { complete: accounts.every((row) => row.complete), leads: total(accounts, "leadTotal"), costed: total(accounts, "costedLeads"), messages: total(accounts, "messageTotal") };
  const complete = ads.length > 0 && ads.every((row) => isSet(row.matchedLeads));
  const messages = paidMessages(accounts, ads, report);
  const leads = sumValues([complete ? total(ads, "matchedLeads") : total(accounts, "crm") ?? total(ads, "leads"), messages]);
  return { complete, leads, costed: leads, messages };
}
// Dönemde harcaması girilmemiş günlerin lead'leri maliyete katılmaz; yoksa lead maliyeti olduğundan düşük görünür.
const uncostedNote = (leads, costed) => leads > (costed ?? 0) ? `Harcaması girilmeyen günlerdeki ${count(leads - (costed ?? 0))} lead hariç` : "";
function groupLeadCount(row, report) {
  if (report?.period) return report.period.groupLeads.get(adGroupKey(row)) ?? null;
  if (row.campaigns.every((item) => isSet(item.matchedLeads))) return total(row.campaigns, "matchedLeads");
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
  const sameAccount = (item) => adAccountKey(item) === adAccountKey(row);
  const accountRows = (report?.accounts || []).filter(sameAccount);
  const crm = accountRows.length === 1 ? rowNumber(accountRows[0], "crm") : null;
  // Tek reklam grubu varsa hesabın bütün lead'leri o grubundur.
  return crm === 0 || groupedAds((report?.ads || []).filter(sameAccount)).length === 1 ? crm : null;
}
function groupedAdValues(row, report) {
  const n = adMetrics([], row.campaigns);
  const conv = sumConversions(row.campaigns);
  const leads = groupLeadCount(row, report);
  return [row.group, row.account || "—", amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), count(leads), amount(costPerLead(n.spend, leads)), resultText(row.campaigns)];
}
const platformTableHeaders = () => ["Reklam", budgetHeader(), "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Toplam lead", "Lead başı maliyet", "Dağılım"];
function platformGroupValues(row, report) {
  const n = adMetrics([], row.campaigns);
  const conv = sumConversions(row.campaigns);
  const leads = groupLeadCount(row, report);
  return [row.group, amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), count(leads), amount(costPerLead(n.spend, leads)), resultText(row.campaigns)];
}
function campaignTable(rows) {
  const headers = ["Kampanya", budgetHeader(), "Harcama", "Toplam dönüşüm", "Dönüşüm başı maliyet", "Dağılım"];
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
  if (!rows.length) return `<p class="empty">${forPeriod("Bu gün", "Bu dönem")} için reklam veya kampanya kaydı yok.</p>`;
  if (!showBrand) {
    return `<div class="ad-card-table">${table(platformTableHeaders(), rows.map((row) => platformGroupValues(row, report).map(esc)), "")}</div>${detailsDrawer(rows)}`;
  }
  const brands = new Set(rows.map((row) => row.company));
  return [...brands].map((company) => {
    const selected = rows.filter((row) => row.company === company);
    return `<div class="ad-market-group">${table(adGroupHeaders(), selected.map((row) => groupedAdValues(row, report).map(esc)), "")}${detailsDrawer(selected)}</div>`;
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
  const { complete, leads: accountLeadTotal, costed: costedLeadTotal, messages } = accountLeads(platformAccounts, platformAds, report);
  const unattributedCrm = complete ? 0 : total(platformAccounts, "unattributedCrm") ?? 0;
  let body = "";
  if (platformAds.length) {
    const rows = groupedAds(platformAds);
    const campaignConversions = sumConversions(platformAds);
    const campaignLeads = rows.map((row) => groupLeadCount(row, report));
    const leadTotal = sumValues(campaignLeads);
    const hasAccountLeadTotal = accountLeadTotal !== null && (campaignLeads.includes(null) || accountLeadTotal !== leadTotal);
    const unsplit = leadTotal === null ? 0 : (accountLeadTotal ?? 0) - (messages ?? 0) - leadTotal;
    const tableRows = rows.map((row) => platformGroupValues(row, report));
    // Ortak bütçe birden çok kampanyada yazabilir; tek grupta hesabın bütçesi geçerlidir.
    if (tableRows.length === 1) tableRows[0][1] = amount(cardMetrics.budget);
    const splitRow = tableRows.find(([name]) => name === ungrouped);
    if (unsplit > 0 && splitRow) splitRow[5] = count(unsplit);
    else if (unsplit > 0) tableRows.push([ungrouped, "—", "—", "—", "—", count(unsplit), "—", "—"]);
    if (messages > 0) tableRows.push(["Mesaj ve yorum", "—", "—", "—", "—", count(messages), "—", "—"]);
    const foot = rows.length > 1 || cardMetrics.conversions !== campaignConversions || hasAccountLeadTotal ? (() => {
      const conv = cardMetrics.conversions;
      const leads = accountLeadTotal ?? leadTotal;
      const accountResults = resultText(platformAccounts);
      return ["Toplam", amount(cardMetrics.budget), amount(cardMetrics.spend), stat(conv), amount(costPerLead(cardMetrics.spend, conv)), count(leads), amount(costPerLead(cardMetrics.spend, (isPeriod() ? costedLeadTotal : leads) - unattributedCrm)), accountResults === "—" ? resultText(platformAds) : accountResults].map(esc);
    })() : null;
    const gapNote = platformAccounts.some((row) => row.budgetGap) ? '<p class="ad-card-note">Bazı günlerin bütçesi girilmediği için toplam bütçe harcamadan düşük görünebilir.</p>' : "";
    const extraBudget = isPeriod() ? (adMetrics([], platformAds).budget ?? 0) - (cardMetrics.budget ?? 0) : 0;
    const budgetNote = extraBudget > 1 ? `<p class="ad-card-note">Satırlardaki bütçelerin ${esc(amount(extraBudget))} kadarı sonradan kapatılan kampanyalara ait, toplama katılmaz.</p>` : "";
    const uncosted = isPeriod() ? uncostedNote(accountLeadTotal, costedLeadTotal) : "";
    const leadNote = uncosted ? `<p class="ad-card-note">Lead başı maliyet · ${esc(uncosted)}.</p>` : "";
    body = `<div class="ad-card-table">${table(platformTableHeaders(), tableRows.map((row) => row.map(esc)), "", foot)}</div>${gapNote}${budgetNote}${leadNote}${detailsDrawer(rows)}`;
  } else {
    const n = cardMetrics;
    const conv = n.conversions;
    const leads = sumValues([total(platformAccounts, "crm") ?? total(platformAccounts, "leads"), messages]);
    const breakdown = resultText(platformAccounts);
    const note = breakdown === "—" ? platformAccounts.map((row) => row.note).filter(Boolean).join(" · ") || "—" : breakdown;
    const summaryRow = ["Hesap özeti", amount(n.budget), amount(n.spend), stat(conv), amount(costPerLead(n.spend, conv)), count(leads), amount(costPerLead(n.spend, (leads ?? 0) - unattributedCrm)), note].map(esc);
    body = `<div class="ad-card-table">${table(platformTableHeaders(), [summaryRow], "")}</div>`;
  }
  const metaPills = [
    cardMetrics.budget !== null ? `<span class="ad-budget-badge"><span class="ad-owner-kicker">${forPeriod("Bütçe", "Toplam bütçe")}</span>${esc(amount(cardMetrics.budget))}</span>` : "",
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
  return blocks.length ? `<div class="ad-brand-list">${blocks.join("")}</div><p class="agency-note agency-legend">Google lead’leri, lead’in ülkesine göre reklam gruplarına ayrılır. Ülkesi tek bir gruba uymayan lead’ler ayrı satırda gösterilir. Meta lead’leri form etiketiyle reklama eşlenir, etkinlik kayıtları da sayılır. Facebook ve Instagram mesaj ve yorumları da Meta lead’idir (TRASH hariç) ve ayrı satırda gösterilir. Formu da olan kişinin mesajı ayrıca sayılmaz.</p>` : `<p class="empty">${forPeriod("Bu gün", "Bu dönem")} için reklam veya kampanya kaydı yok.</p>`;
}
const adServiceNames = [
  [/rakip|competitor/i, "Rakip marka aramaları"], [/brand/i, "Kendi marka araması"],
  [/sat[ıi]ş formu/i, "Diş tedavisi satış formu"], [/zirconia/i, "Zirkonyum kaplama"], [/veneer/i, "Kaplama (veneer)"],
  [/turkey teeth/i, "Turkey Teeth (diş estetiği)"], [/hollywood/i, "Hollywood gülüşü"], [/smile makeover/i, "Gülüş tasarımı"],
  [/esthetic dentistry/i, "Estetik diş hekimliği"], [/implant/i, "İmplant"], [/treatment|dental/i, "Genel diş tedavisi"],
  [/hair transplant|\bsac\b/i, "Saç ekimi"], [/\bbbl\b/i, "BBL ve liposuction"], [/mommy makeover/i, "Mommy makeover"], [/facelift/i, "Yüz germe"], [/rhinoplasty/i, "Rinoplasti"], [/check-?up/i, "Check-up"], [/physiotherapy|fizik tedavi/i, "Fizyoterapi"], [/healthprograms/i, "Sağlık programları"],
  [/gdn/i, "Görüntülü reklam"], [/pmax/i, "Performans Max"]
];
function adServiceOf(row) {
  const name = normalize(row.ad);
  const event = /([a-zçğıöşü]+?)\s*event/i.exec(name)?.[1];
  if (event) return `${event} etkinliği kaydı`;
  return adServiceNames.find(([pattern]) => pattern.test(name))?.[1] || row.service || name || "Reklam";
}
const adPlaceNames = { uk: "İngiltere", germany: "Almanya", ireland: "İrlanda", switzerland: "İsviçre", poland: "Polonya", pl: "Polonya", netherlands: "Hollanda", eu: "Avrupa" };
function adPlaceOf(row) {
  const words = normalize(row.ad).toLowerCase().split(/[^a-z0-9]+/);
  const place = adPlaceNames[words.find((word) => adPlaceNames[word])];
  if (place) return place === "Avrupa" && words.includes("ru") ? "Avrupa · Rusça" : place;
  const group = adGroupOf(row);
  return words.includes("ru") ? "Rusça" : words.includes("de") ? "Almanca" : group === "UK İngilizce" ? "İngiltere" : group;
}
const wholeAmount = (value) => value === null ? "—" : `${count(value)} ₺`;
function agencyAccount(report, company, platform) {
  // Türkiye reklamlarına ajans bakmaz; bu sayfaya hiç girmez.
  const mine = (row) => channelKey(row.company) === channelKey(company) && channelKey(row.account) === channelKey(platform) && channelKey(row.market) !== "turkiye";
  const mainAds = groupRows(report, "ads").filter(mine), mainAccounts = groupRows(report, "accounts").filter(mine);
  const metrics = adMetrics(mainAccounts, mainAds);
  if (!mainAds.length && !(metrics.spend > 0)) return null;
  const matched = total(mainAds, "matchedLeads");
  const { complete, leads, costed, messages } = accountLeads(mainAccounts, mainAds, report);
  const services = new Map();
  for (const row of mainAds) {
    const service = adServiceOf(row), place = adPlaceOf(row), key = `${service}\0${place}`;
    if (!services.has(key)) services.set(key, { service, place, rows: [] });
    services.get(key).rows.push(row);
  }
  const cards = [...services.values()].map((item) => ({
    ...item, budget: total(item.rows, "budget"), spend: total(item.rows, "spend"), conversions: sumConversions(item.rows), leads: total(item.rows, "matchedLeads")
  })).sort((a, b) => (b.spend ?? 0) - (a.spend ?? 0) || (b.budget ?? 0) - (a.budget ?? 0));
  const listed = total(mainAds, "spend");
  if (cards.length === 1 && cards[0].leads === null) cards[0].leads = leads === null ? null : leads - (messages ?? 0);
  return {
    company, platform, cards, messages, matched, complete, budget: metrics.budget, spend: metrics.spend, conversions: metrics.conversions, leads, costed,
    unknownBudgets: mainAds.filter((row) => row.periodDays ? row.budgetGap : !isSet(row.budget)).length,
    unlisted: metrics.spend !== null && listed !== null && metrics.spend - listed > 1 ? metrics.spend - listed : null
  };
}
function agencyRows(report) {
  return agencyNames.map((name) => {
    const accounts = Object.entries(adOwners).flatMap(([platform, owners]) => owners.map((owner, index) => owner === name ? agencyAccount(report, adBrands[index], platform) : null)).filter(Boolean);
    const sum = (key) => sumValues(accounts.map((item) => item[key]));
    // Harcaması olup lead sayısı bilinmeyen hesap varsa lead maliyeti hesaplanmaz.
    const leadsKnown = accounts.every((item) => !(item.spend > 0) || item.leads !== null);
    return { name, id: `agency-${channelKey(name)}`, accounts, budget: sum("budget"), spend: sum("spend"), conversions: sum("conversions"), leads: sum("leads"), leadCost: leadsKnown ? costPerLead(sum("spend"), sum("costed")) : null, uncosted: uncostedNote(sum("leads"), sum("costed")), unknownBudgets: accounts.reduce((all, item) => all + item.unknownBudgets, 0) };
  }).filter((agency) => agency.accounts.length);
}
// Ajans hesabı devralmadan önceki günlerin reklamlarını çıkarır; dönem toplamı kalan günlerden kurulur.
function agencyReport() {
  const report = currentReport();
  if (isDemo()) return { report, trimmed: false };
  let trimmed = false;
  const own = (date, day) => {
    const kept = Object.fromEntries(["accounts", "ads"].map((key) => [key, groupRows(day, key).filter((row) => {
      const early = beforeOwner(row, date);
      if (early && channelKey(row.market) !== "turkiye" && rowNumber(row, "spend") > 0) trimmed = true;
      return !early;
    })]));
    return { ...day, ...kept };
  };
  if (!isPeriod()) return { report: own(state.date, report), trimmed };
  const days = periodDays().map((date) => [date, own(date, reports[date])]);
  return trimmed ? { report: { ...report, ...periodAdvertising(days) }, trimmed } : { report, trimmed };
}
const agencyStartNote = () => Object.entries(adOwnerStart).flatMap(([platform, starts]) => [...new Set(starts.map((_, index) => adOwners[platform][index]))].map((name) => ` ${name} işe başlamadan önceki ${platformName(platform)} reklamları bu sayfada sayılmaz (${starts.map((date, index) => adOwners[platform][index] === name ? `${adBrands[index]} ${dateLabel(date, { day: "numeric", month: "long" })}` : "").filter(Boolean).join(", ")}).`)).join("");
const platformName = (platform) => channelKey(platform) === "googleads" ? "Google Ads" : "Meta";
const platformDot = (platform) => `<span class="ad-platform-dot ${channelKey(platform) === "googleads" ? "google" : "meta"}" aria-hidden="true"></span>`;
function agencyCard(card) {
  const gap = card.rows.some((row) => row.budgetGap);
  const used = !gap && card.budget > 0 && card.spend !== null ? Math.round((card.spend / card.budget) * 100) : null;
  const detail = [card.place, card.rows.length > 1 ? `${card.rows.length} kampanya` : ""].filter(Boolean).join(" · ");
  return `<article class="agency-card${card.spend > 0 ? "" : " is-idle"}">
    <h4>${esc(card.service)}</h4><p class="agency-card-place">${esc(detail)}</p>
    <p class="agency-card-spend"><strong>${esc(wholeAmount(card.spend))}</strong> harcandı</p>
    <div class="agency-bar${used > 120 ? " is-over" : ""}" aria-hidden="true"><span style="width:${Math.min(100, used ?? 0)}%"></span></div>
    <p class="agency-card-budget">${card.budget === null ? "Bütçe bilgisi yok" : `Bütçe ${esc(wholeAmount(card.budget))}${gap ? " · bazı günlerin bütçesi yok" : used === null ? "" : ` · %${used} kullanıldı`}`}</p>
    <dl${card.leads === null ? "" : ' class="has-cost"'}><div><dt>Dönüşüm</dt><dd>${esc(stat(card.conversions))}</dd></div>${card.leads === null ? "" : `<div><dt>Lead</dt><dd>${esc(count(card.leads))}</dd></div><div><dt>Lead başı maliyet</dt><dd>${esc(wholeAmount(costPerLead(card.spend, card.leads)))}</dd></div>`}</dl>
  </article>`;
}
const agencyDate = () => isPeriod() ? `<span class="agency-date">${esc(periodLabel(currentBounds()))}</span>` : `<time class="agency-date" datetime="${esc(state.date)}">${esc(longDate(state.date))}</time>`;
function agencySection(agency) {
  const kpis = [
    ["Toplam bütçe", wholeAmount(agency.budget), agency.unknownBudgets ? forPeriod(`${agency.unknownBudgets} reklamın bütçesi hariç`, "Bazı günlerin bütçesi hariç") : ""], ["Toplam harcama", wholeAmount(agency.spend)], ["Toplam dönüşüm", stat(agency.conversions)],
    ["Toplam lead", count(agency.leads)], ["Lead başı maliyet", wholeAmount(agency.leadCost), agency.uncosted]
  ];
  const accounts = agency.accounts.map((item) => `<section class="agency-account">
    <div class="agency-account-side">${brandLogoOnly(item.company)}<span class="agency-platform">${platformDot(item.platform)}${platformName(item.platform)}</span>
      <dl>${[["Harcama", wholeAmount(item.spend)], ["Dönüşüm", stat(item.conversions)], ["Lead", count(item.leads)], ...(item.messages > 0 ? [["Form", count(item.leads - item.messages), "is-part"], ["Mesaj ve yorum", count(item.messages), "is-part"]] : [])].map(([label, value, cls]) => `<div${cls ? ` class="${cls}"` : ""}><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></div>
    <div class="agency-account-body"><div class="agency-cards${item.cards.length === 4 || item.cards.length > 6 ? " is-many" : ""}">${item.cards.map(agencyCard).join("")}</div>${item.cards.length ? "" : '<p class="agency-note">Bu gün yalnızca hesap toplamı kaydedildi, reklam ayrıntısı yok.</p>'}
    ${item.unlisted !== null ? `<p class="agency-note">Duraklatılmış kampanyalar ${esc(wholeAmount(item.unlisted))} harcadı, toplama dahil.</p>` : ""}
    ${!item.complete && item.leads > 0 && item.cards.length > 1 ? `<p class="agency-note">${item.matched ? `${esc(count(item.leads))} lead içinden ${esc(count(item.matched))} tanesinin kampanyası belli.` : "Lead’lerin hangi kampanyadan geldiği belli değil."}</p>` : ""}
  </div></section>`).join("");
  return `<article class="agency" id="${agency.id}"><header class="agency-head"><div><h2>${esc(agency.name)}</h2>${agencyDate()}</div>
    <dl>${kpis.map(([label, value, extra]) => `<div><dt>${label}</dt><dd>${esc(value)}${extra ? `<small>${esc(extra)}</small>` : ""}</dd></div>`).join("")}</dl></header>${accounts}</article>`;
}
function agencyPage() {
  const { report, trimmed } = agencyReport();
  const agencies = agencyRows(report);
  const summary = agencies.map((agency) => `<a class="ad-info-step agency-jump" href="#${agency.id}">
    <div class="ad-info-top"><span class="ad-info-icon">${icon("megaphone")}</span><span class="agency-jump-name">${esc(agency.name)}${agencyDate()}</span></div>
    <div class="ad-info-value">${esc(wholeAmount(agency.spend))}</div>
    <p class="ad-info-phrase">harcadı · ${esc(Object.keys(adOwners).map((platform) => [agency.accounts.filter((item) => item.platform === platform).map((item) => item.company).join(", "), platformName(platform)]).filter(([names]) => names).map((parts) => parts.join(" ")).join(" · "))}</p>
    <div class="ad-info-legend"><span>${esc(stat(agency.conversions))} dönüşüm</span><span>${esc(count(agency.leads))} lead</span><span>Lead başı ${esc(wholeAmount(agency.leadCost))}</span></div></a>`).join("");
  const exact = agencies.some((agency) => agency.accounts.some((item) => item.complete));
  return head("Ajanslar", "Hangi ajans, hangi hesapta, hangi reklamı yaptı", button("Reklamlar", { i: "megaphone", data: 'data-view="advertising"' })) + dateStrip() + demoStrip()
    + (agencies.length ? `<section class="ad-infographic web-infographic" aria-label="Ajans karşılaştırması">${summary}</section><div class="agency-list">${agencies.map(agencySection).join("")}</div>
      <p class="agency-note agency-legend">Hizmet adları kampanya adlarından çıkarılır. Google lead’leri Kommo kaynak filtresine göredir.${exact ? " Meta lead’leri form etiketiyle reklama eşlenir, etkinlik kayıtları da sayılır." : ""}${agencies.some((agency) => agency.accounts.some((item) => item.messages > 0)) ? " Facebook ve Instagram mesaj ve yorumları da Meta lead’idir (TRASH hariç); hangi kampanyadan geldikleri bilinmediği için kampanya kartlarına yazılmaz. Formu da olan kişinin mesajı ayrıca sayılmaz." : ""}${trimmed ? esc(agencyStartNote()) : ""}</p>`
      : `<p class="empty">${forPeriod("Bu gün", "Bu dönem")} için ajansların reklam kaydı yok.</p>`);
}
function marketAccounts(rows, market) {
  const hasClassifiedAccount = new Set(rows.filter(({ entry, recorded }) => entry.fixed.market && (entry.known || recorded)).map(({ entry }) => `${entry.fixed.account}\0${entry.label}`));
  return rows.filter(({ entry, recorded }) => entry.fixed.market === market
    && (recorded || entry.known || (!market && !hasClassifiedAccount.has(`${entry.fixed.account}\0${entry.label}`))));
}
function adLeadTotal(report) {
  return sumValues(advertisingRows(report).map((row) => {
    const leadAds = channelRows(report, "ads", row.entry).filter((item) => item.purpose !== "İş ilanı");
    return accountLeads(channelRows(report, "accounts", row.entry), leadAds, report).leads;
  }));
}
// Bütün sayfalardaki lead toplamı buradan gelir. Etkinlik formundan gelenler Kommo'da markalara değil Event hunisine düştüğü için ayrıca eklenir.
function leadTotals(report) {
  if (report.period) return report.period.leads;
  const crm = sumValues(crmRows(report).map((row) => row.metrics.leads));
  const event = total(groupRows(report, "ads").filter((row) => /event/i.test(row.ad || "")), "matchedLeads");
  const all = crm === null ? null : crm + (event ?? 0);
  const ads = adLeadTotal(report);
  return { event, all, ads, other: all === null || ads === null ? null : Math.max(0, all - ads) };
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

  const leads = leadTotals(report);
  const leadShare = leads.all > 0 && leads.ads !== null ? Math.min(100, Math.round((leads.ads / leads.all) * 100)) : 0;

  return `<section class="ad-infographic" aria-label="Reklam özeti">
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("calendar")}</span>
        <span class="ad-info-kicker">Belirlenen Bütçe</span>
      </div>
      <div class="ad-info-value">${esc(amount(totalBudget))}</div>
      <p class="ad-info-phrase">${forPeriod("Günlük toplam reklam bütçesi", report.accounts.some((row) => row.budgetGap) ? "Bütçesi bilinen günlerin toplamı" : "Günlük bütçelerin dönem toplamı")}</p>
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
      <p class="ad-info-phrase">${forPeriod("Bugün reklamlarımız harcadı", "Bu dönemde reklamlarımız harcadı")}</p>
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
        <span class="ad-info-kicker">Reklamdan Gelen Lead</span>
      </div>
      <div class="ad-info-value">${esc(count(leads.ads))}</div>
      <p class="ad-info-phrase">Lead getirdi</p>
      <div class="ad-info-bar" aria-hidden="true"><span class="bar-lead" style="width:${leadShare}%"></span></div>
      <div class="ad-info-legend"><span><i class="dot-lead"></i>${leads.all === null ? "Kommo kaydı ve form eşleşmesi" : `${forPeriod("Günün", "Dönemin")} toplamı ${esc(count(leads.all))} lead`}</span></div>
    </div>
  </section>`;
}
function advertisingOverview(report) {
  const rows = advertisingRows(report);
  const infographic = advertisingInfographic(report, rows);
  const summary = `<section class="section">${sectionHead(forPeriod("Günlük reklam özeti", "Dönemin reklam özeti"), "Parantez içindeki sayılar, platform toplamının kayda geçen kırılımını gösterir.")}${table(adSummaryHeaders, advertisingSummary(rows), "")}</section>`;
  const campaignGroups = `<section class="ad-showcase">${brandAdvertisingCards(report)}</section>`;
  return infographic + campaignGroups + summary + weekTable(report);
}
function advertisingDetail(report, entry) {
  const area = "advertising";
  const accounts = channelRows(report, "accounts", entry);
  const ads = channelRows(report, "ads", entry);
  const n = adMetrics(accounts, ads);
  const leads = accountLeads(accounts, ads, report).leads ?? n.leads;
  const main = metricLine([[forPeriod("Güncel bütçe", "Toplam bütçe"), amount(n.budget)], [forPeriod("Günlük harcama", "Harcama"), amount(n.spend)], ["Toplam dönüşüm", stat(n.conversions)], ["Dönüşüm başı maliyet", amount(costPerLead(n.conversionSpend, n.costedConversions))], ["Kommo reklam lead’i", count(leads)]]);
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
const publishHeaders = () => isPeriod() ? ["Yayınlanan", "Planlandığı gün çıkmayan"] : ["O gün yayınlanan", "Planlı, o gün çıkmayan"];
// Veri girişi gün gün yapılır; dönem görünümünde giriş düğmesi gösterilmez.
const editHeader = () => isPeriod() ? [] : ["Giriş"];
const editCell = (area, entry) => isPeriod() ? [] : [entityEdit(area, entry)];
const noDayRecord = (text) => `${forPeriod("Bu gün", "Bu dönem")} için ${text}`;
function socialRows(report, date) {
  return channels.socialReport.entries.map((entry) => {
    const sums = channelRows(report, "social", entry);
    const posts = channelRows(report, "posts", entry);
    return { entry, reach: total(sums, "reach"), viewers: total(sums, "viewers"), engagement: total(sums, "engagement"), published: publishedCount(report, entry, date), planned: posts.length ? posts.filter((row) => inReport(report, row.plannedDate, date) && row.publishedDate !== row.plannedDate).length : null, recorded: sums.length + posts.length > 0 };
  });
}
function socialOverview(report, date) {
  const rows = socialRows(report, date).map((row) => [
    entityLink("socialReport", row.entry), count(row.reach), count(row.viewers), count(row.engagement), count(row.published), count(row.planned), ...editCell("socialReport", row.entry)
  ]);
  const note = report.period?.socialDays ? `Rakamlar, sosyal medya kaydı olan ${report.period.socialDays} günün toplamıdır. Aynı kişi farklı günlerde yeniden sayılır.` : "";
  return `<section class="section">${sectionHead("Sosyal medya hesapları", note)}${table(["Hesap", "Erişim", "Görüntüleyen", "Etkileşim", ...publishHeaders(), ...editHeader()], rows, "")}</section>`;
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
  const head = metricLine([["Erişim", count(total(totals, "reach"))], ["Etkileşim", count(total(totals, "engagement"))], [publishHeaders()[0], count(publishedCount(report, entry, date))], ["Yanıt bekleyen", count(total(totals, "pending"))]]);
  const platformStats = table(["Platform", "Erişim", "Görüntüleyen", "Etkileşim", "Not"], totals.map((row) => [dash(row.platform), stat(row.reach), stat(row.viewers), stat(row.engagement), dash(row.note)]), noDayRecord("platform istatistiği yok."));
  return detailSection(area, entry, "social", head + platformStats) + detailSection(area, entry, "posts", posts.length
    ? `<div class="post-list">${posts.map((row) => postCard(row, date)).join("")}</div>` : `<p class="empty">${noDayRecord("içerik veya yayın planı kaydı yok.")}</p>`);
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
  const seoPool = (allMonthReports.length && !report.period ? allMonthReports : [report]).flatMap((item) => groupRows(item, "seo"));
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
        <span class="ad-info-kicker">${report.period ? "En Çok Tıklanan Terim" : "Ayın En Çok Tıklanan Terimi"}</span>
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
    entityLink("webReport", row.entry), statTag(row.site.publish), statTag(row.site.status), count(row.visits), `${stat(row.site.impressions)} / ${stat(row.site.clicks)}`, isSet(row.site.aiImpressions) || isSet(row.site.aiClicks) ? `${stat(row.site.aiImpressions)} / ${stat(row.site.aiClicks)}` : "—", row.work.length ? count(row.work.length) : "—", ...editCell("webReport", row.entry)
  ]);
  const totalVisits = sumValues(list.map((row) => row.visits));
  const totalImpr = sumValues(list.map((row) => rowNumber(row.site, "impressions")));
  const totalClicks = sumValues(list.map((row) => rowNumber(row.site, "clicks")));
  const totalAiImpr = sumValues(list.map((row) => rowNumber(row.site, "aiImpressions")));
  const totalAiClicks = sumValues(list.map((row) => rowNumber(row.site, "aiClicks")));
  const totalWork = list.reduce((sum, row) => sum + row.work.length, 0);
  const foot = ["Toplam", "", "", count(totalVisits), `${count(totalImpr)} / ${count(totalClicks)}`, totalAiImpr !== null || totalAiClicks !== null ? `${count(totalAiImpr ?? 0)} / ${count(totalAiClicks ?? 0)}` : "—", totalWork ? count(totalWork) : "—", ...editHeader().map(() => "")].map(esc);
  return webInfographic(report, list) + `<section class="ad-showcase"><div class="ad-platform-card">
    <div class="ad-card-head">
      <div class="ad-card-title"><span class="ad-platform-dot google" aria-hidden="true"></span><span>Site listesi</span></div>
      <div class="ad-card-meta"><span class="ad-owner-badge"><span class="ad-owner-kicker">Takip</span>${count(list.length)} site</span></div>
    </div>
    <div class="ad-card-body"><div class="ad-card-table web-list-table">${table(["Site", "Yayın durumu", "Site sağlığı", "Oturum", "Gösterim / Tıklama", "Yapay zeka", "Yapılan işlem", ...editHeader()], rows, "", foot)}</div></div>
  </div></section>`;
}
function webDetail(report, entry) {
  const area = "webReport";
  const { site, sources, work, keywords, visits } = webRows(report).find((row) => row.entry === entry);
  const health = metricLine([
    ["Yayın", statTag(site.publish)], ["Site sağlığı", statTag(site.status)], ["Formdan CRM’e test", statTag(site.form)],
    [forPeriod("Günlük oturum", "Oturum"), count(visits)], ["Arama gösterimi", stat(site.impressions)], ["Arama tıklaması", stat(site.clicks)],
    ...(isSet(site.aiImpressions) || isSet(site.aiClicks) ? [["Yapay zeka gösterimi", stat(site.aiImpressions)], ["Yapay zeka tıklaması", stat(site.aiClicks)]] : [])
  ]);
  const cardWrap = (content, cls = "") => `<div class="ad-platform-card"><div class="ad-card-body"><div class="ad-card-table ${cls}">${content}</div></div></div>`;
  const workTable = cardWrap(table(["İşlem", "Tür", "Sorumlu", "Sonuç", ...(report.period ? ["Tarih"] : [])], work.map((row) => [row.url ? externalLink(row.url, row.work) || dash(row.work) : dash(row.work), dash(row.type), dash(row.owner), dash(row.note), ...(report.period ? [esc(shortDate(row.date))] : [])]), noDayRecord("işlem kaydı yok.")), "web-text-table");
  const sourceTable = cardWrap(table(["Kaynak", "Oturum", ...(report.period ? [] : ["Ayrıntı"])], sources.map((row) => [dash(row.source), stat(row.visits), ...(report.period ? [] : [dash(row.detail)])]), noDayRecord("trafik kaynağı kaydı yok.")), "web-source-table");
  const seoTable = cardWrap(table(["Anahtar kelime", ...(report.period ? [] : ["Dönem"]), "Gösterim", "Tıklama", "Ort. konum", "Not"], (report.period ? keywords.slice(0, 25) : keywords).map((row) => [dash(row.keyword), ...(report.period ? [] : [dash(row.window || "Son 7 gün")]), stat(row.impressions), stat(row.clicks), stat(row.position), dash(row.note)]), noDayRecord("anahtar kelime kaydı yok.")), "web-seo-table");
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
// Etkinlik satırı ve toplam: [ad, lead, Meta, Google, organik, belirsiz, teklif, satış]
function crmTotals(report) {
  const list = crmRows(report).map((row) => row.metrics);
  const { event } = leadTotals(report);
  const eventSales = total(groupRows(report, "eventSales"), "sales");
  const sum = (key, extra = null) => sumValues([...list.map((row) => row[key]), extra]);
  return {
    event: event || eventSales ? ["Etkinlik", event, event, null, null, null, null, eventSales] : null,
    all: ["Toplam", sum("leads", event), sum("meta", event), sum("google"), sum("organic"), sum("unknown"), sum("offers"), sum("sales", eventSales)]
  };
}
// Lead'in nereden geldiği: Meta, mesajlar ve Meta dışı. Satırları kommo-cek.cjs hazırlar.
function leadSourceSection(report, { entry, metrics }) {
  const own = (report.leadSources || []).filter((row) => channelKey(row.company) === channelKey(entry.fixed.company));
  if (!own.length) return "";
  const counted = total(own, "leads");
  const all = metrics.leads ?? counted;
  const share = (value) => all > 0 ? `%${numberFormat.format(Math.round((value / all) * 1000) / 10)}` : "—";
  const line = (name, value, cls) => [`<span class="${cls}">${esc(name)}</span>`, `<span class="${cls}">${esc(count(value))}</span>`, `<span class="${cls}">${esc(share(value))}</span>`];
  const rows = Object.entries(leadSourceGroups).flatMap(([group, title]) => {
    const list = own.filter((row) => row.group === group).sort((a, b) => Number(b.leads) - Number(a.leads));
    return list.length ? [line(title, total(list, "leads"), "source-group"), ...list.map((row) => line(row.source, Number(row.leads), "source-item"))] : [];
  });
  // Rapor yazıldıktan sonra Kommo'da değişen kayıtlar ayrı satırda durur; toplam, "Yeni lead" sayısıyla aynı kalır.
  const changed = all - counted;
  if (changed) rows.push(line("Sonradan değişen kayıt", changed, "source-group"));
  const note = `TRASH hariç. Meta; form etiketi, kayıt numarası ve reklam iziyle ayrılır, bu yüzden kaynak alanına göre sayılan “Meta” sütunundan farklı olabilir.${changed ? " Sonradan değişen kayıt, rapor yazıldıktan sonra Kommo’da silinen, taşınan veya eklenen lead’lerin farkıdır." : ""}`;
  return `<section class="section lead-sources">${sectionHead(`${entry.label} · Lead kaynakları`, note)}${table(["Kaynak", "Lead", "Pay"], rows, "", ["Toplam", esc(count(all)), esc(share(all))])}</section>`;
}
function crmOverview(report) {
  const totals = crmTotals(report);
  const line = ([name, ...values]) => [name, ...values.map(count)];
  const rows = crmRows(report).map((row) => {
    const n = row.metrics;
    return [entityLink("crmReport", row.entry), count(n.leads), count(n.meta), count(n.google), count(n.organic), count(n.unknown), count(n.offers), count(n.sales), row.recorded ? count(row.open) : "—", ...editCell("crmReport", row.entry)];
  });
  return `<section class="section">${sectionHead("Kommo hesapları")}${table(["Hesap", "Yeni lead", "Meta", "Google Ads", "Organik", "Belirsiz", forPeriod("Günün teklifi", "Teklif"), forPeriod("Günün satışı", "Satış"), "Açık bulgu", ...editHeader()], totals.event ? [...rows, [...line(totals.event), "—", ...editHeader().map(() => "")]] : rows, "", [...line(totals.all), count(sumValues(crmRows(report).filter((row) => row.recorded).map((row) => row.open))), ...editHeader().map(() => "")])}</section>${crmRows(report).map((row) => leadSourceSection(report, row)).join("")}`;
}
function crmDetail(report, entry) {
  const area = "crmReport";
  const { base, findings, stages, metrics: n } = crmRows(report).find((row) => row.entry === entry);
  const summary = metricLine([["Yeni lead", count(n.leads)], ["Meta", count(n.meta)], ["Google Ads", count(n.google)], ["Organik", count(n.organic)], ["Kaynağı belirsiz", count(n.unknown)], [forPeriod("Bugün gelenlerden satış", "Geldiği gün satışa dönen"), count(n.converted)], [forPeriod("Günün teklifleri", "Teklifler"), count(n.offers)], [forPeriod("Günün satışları", "Satışlar"), count(n.sales)]]);
  const stageList = table(["Kommo aşaması", forPeriod("Bugün gelen lead", "Gelen lead")], stages.map((row) => [dash(row.stage), stat(row.leads)]), noDayRecord("aşama dağılımı girilmedi."));
  const issueCounts = crmIssueTypes.map((type) => [type, base[0]?.audit === "Kontrol edildi" || findings.some((row) => row.issue === type) ? count(findings.filter((row) => row.issue === type && row.status !== "Tamamlandı").length) : "—"]);
  const findingTable = table(["Bulgu", "Kommo kaydı", "Sorumlu", "Öncelik", "Durum", "Not"], findings.map((row) => [
    dash(row.issue), row.url ? externalLink(row.url, row.record || "Kaydı aç") : dash(row.record), dash(row.owner), statTag(row.priority), statTag(row.status), dash(row.note)
  ]), noDayRecord("hata veya takip notu girilmedi."));
  const check = base[0]?.audit ? `<p class="channel-note">Kayıt kontrolü · ${esc(base[0].audit)}</p>` : "";
  return detailSection(area, entry, "kommo", summary + rowNote(base[0]?.note)) + leadSourceSection(report, { entry, metrics: n }) + detailSection(area, entry, "stages", stageList)
    + detailSection(area, entry, "crmFindings", check + table(["Kontrol konusu", "Açık bulgu"], issueCounts, "") + `<div class="finding-list">${findingTable}</div>`);
}

// Dönem raporu: seçilen günleri tek rapora toplar. Önce her günün kendi hesabı yapılır, sonra toplanır; böylece dönem toplamı günlerin toplamına eşit olur.
const ungrouped = "Gruba ayrılamayan";
const lastSet = (rows, key) => rows.map((row) => row[key]).filter(isSet).at(-1);
const lastFields = (rows, keys) => Object.fromEntries(keys.map((key) => [key, lastSet(rows, key)]).filter(([, value]) => isSet(value)));
const sumFields = (rows, keys) => Object.fromEntries(keys.map((key) => [key, total(rows, key)]).filter(([, value]) => value !== null));
function addTo(map, key, value) {
  if (map.has(key)) map.get(key).push(value);
  else map.set(key, [value]);
}
// Dönüşümün form, WhatsApp, arama, teklif veya mesaj olarak ayrılmamış kısmı.
function untypedOf(row) {
  const conversions = rowConversions(row);
  if (conversions === null) return undefined;
  const typed = sumValues([...Object.keys(adResultFields), "results"].map((key) => rowNumber(row, key))) ?? 0;
  return conversions - typed > 0.005 ? conversions - typed : undefined;
}
function periodAdvertising(days) {
  const accounts = new Map();
  const ads = new Map();
  const groupLeads = new Map();
  for (const [, report] of days) {
    const daily = new Map();
    for (const kind of ["accounts", "ads"]) {
      for (const row of groupRows(report, kind)) {
        const id = adAccountKey(row);
        if (!daily.has(id)) daily.set(id, { accounts: [], ads: [] });
        daily.get(id)[kind].push(row);
      }
    }
    for (const [id, item] of daily) {
      const { company, account, market = "" } = item.accounts[0] || item.ads[0];
      const n = adMetrics(item.accounts, item.ads);
      const { complete, leads, messages } = accountLeads(item.accounts, item.ads, report);
      const results = { forms: n.googleForms ?? n.metaForms, whatsapp: n.googleWhatsApp ?? n.metaWhatsApp, calls: n.googleCalls ?? n.metaCalls, offers: n.googleOffers ?? n.metaOffers };
      addTo(accounts, id, {
        company, account, market, budget: n.budget, spend: n.spend, leads: n.leads, conversions: n.conversions, ...results, crm: total(item.accounts, "crm"),
        costedSpend: n.conversionSpend ?? 0, costedConversions: n.costedConversions ?? 0, leadTotal: leads, messageTotal: messages, costedLeads: n.spend === null ? null : leads,
        untyped: untypedOf({ conversions: n.conversions, ...results, results: sumValues([n.metaMessages, n.metaApplications]) }),
        complete: complete || (!item.ads.length && !leads), unattributedCrm: complete ? null : total(item.accounts, "unattributedCrm")
      });
      for (const group of groupedAds(item.ads)) {
        const value = groupLeadCount(group, report);
        if (value !== null) groupLeads.set(adGroupKey(group), (groupLeads.get(adGroupKey(group)) ?? 0) + value);
      }
      const addAd = (row) => addTo(ads, JSON.stringify([id, normalize(row.ad), adGroupOf(row), row.purpose || "Lead toplama"]), { ...row, untyped: untypedOf(row) });
      item.ads.forEach(addAd);
      // Kampanyalara dağılmayan harcama ve dönüşüm ayrı satır olur; yoksa satırlar toplamı tutmaz.
      const rest = { company, account, market, adGroup: ungrouped };
      if (!item.ads.length) {
        if (n.budget > 0 || n.spend > 0 || n.conversions > 0) addAd({ ...rest, ad: "Kampanya ayrıntısı olmayan günler", budget: n.budget, spend: n.spend, conversions: n.conversions, ...results });
      } else {
        const spend = (n.spend ?? 0) - (total(item.ads, "spend") ?? 0);
        const conversions = (n.conversions ?? 0) - (sumConversions(item.ads) ?? 0);
        const budget = (n.budget ?? 0) - (total(item.ads.filter((row) => row.status !== "Durduruldu"), "budget") ?? 0);
        if (spend > 1 || conversions > 0.005 || budget > 1) {
          addAd({ ...rest, ad: spend > 1 || budget > 1 ? "Listelenmeyen kampanyalar" : "Kampanyaya bağlanmayan dönüşümler", spend: Math.max(0, spend), conversions: Math.max(0, conversions), ...(budget > 1 ? { budget } : {}) });
        }
      }
    }
  }
  const sums = ["budget", "spend", "leads", "conversions", ...Object.keys(adResultFields)];
  return {
    groupLeads,
    accounts: [...accounts.values()].map((rows) => ({
      ...rows[0], ...Object.fromEntries([...sums, "untyped", "crm", "leadTotal", "messageTotal", "costedLeads", "unattributedCrm", "costedSpend", "costedConversions"].map((key) => [key, total(rows, key) ?? undefined])),
      complete: rows.every((row) => row.complete), periodDays: rows.length, budgetGap: rows.some((row) => row.spend > 0 && row.budget === null)
    })),
    ads: [...ads.values()].map((rows) => {
      const resultType = lastSet(rows, "resultType");
      const spent = rows.filter((row) => rowNumber(row, "spend") > 0);
      const conversions = sumConversions(rows);
      return {
        ...lastFields(rows, ["company", "account", "market", "ad", "adGroup", "purpose", "service", "language", "region"]),
        ...(rows.at(-1).status === "Durduruldu" ? {} : lastFields(rows, ["status"])),
        ...sumFields(rows, ["spend", "leads", "matchedLeads", "untyped", ...Object.keys(adResultFields)]),
        ...sumFields(rows.filter((row) => row.status !== "Durduruldu"), ["budget"]),
        ...(conversions === null ? {} : { conversions }),
        ...(resultType ? { resultType, ...sumFields(rows.filter((row) => row.resultType === resultType), ["results"]) } : {}),
        note: spent.length ? `${spent.length} gün harcama yaptı.` : "", periodDays: rows.length, budgetGap: spent.some((row) => !isSet(row.budget) && row.adGroup !== ungrouped)
      };
    })
  };
}
function periodSites(days) {
  const id = (row) => [row.company, row.site].map(channelKey).join("\0");
  const sites = new Map();
  for (const [, report] of days) {
    const rows = groupRows(report, "sites");
    const traffic = groupRows(report, "traffic");
    for (const key of new Set([...rows, ...traffic].map(id))) {
      const own = rows.filter((row) => id(row) === key);
      const sources = traffic.filter((row) => id(row) === key);
      const { company, site } = own[0] || sources[0];
      addTo(sites, key, { ...own[0], company, site, visits: total(own, "visits") ?? total(sources, "visits") ?? undefined });
    }
  }
  return [...sites.values()].map((rows) => ({ ...lastFields(rows, ["company", "site", "publish", "status", "form"]), ...sumFields(rows, ["visits", "impressions", "clicks", "aiImpressions", "aiClicks"]) }));
}
function periodSources(days) {
  const found = new Map();
  for (const [, report] of days) for (const row of report.leadSources || []) addTo(found, JSON.stringify([channelKey(row.company), row.group, row.source]), row);
  return [...found.values()].map((rows) => ({ ...rows[0], leads: total(rows, "leads") }));
}
function combineReports(days, [from, to]) {
  const collect = (key, fields) => {
    const found = new Map();
    for (const [, report] of days) for (const row of groupRows(report, key)) addTo(found, fields.map((field) => channelKey(row[field])).join("\0"), row);
    return [...found.values()];
  };
  const summed = (key, fields, sums, last = []) => collect(key, fields).map((rows) => ({ ...lastFields(rows, [...fields, ...last]), ...sumFields(rows, sums) }));
  const latest = (key, fields) => collect(key, fields).map((rows) => rows.at(-1));
  const { groupLeads, accounts, ads } = periodAdvertising(days);
  const dailyLeads = days.map(([, report]) => leadTotals(report));
  const dailyNumbers = days.map(([, report]) => numbers(report));
  const [all, fromAds, event] = ["all", "ads", "event"].map((key) => sumValues(dailyLeads.map((item) => item[key])));
  const notes = (key) => days.filter(([, report]) => report.summary[key]).map(([date, report]) => `${shortDate(date)}: ${report.summary[key]}`).join("\n");
  return {
    ...blankReport(), adGroupLeads: [], leadSources: periodSources(days), accounts, ads, sites: periodSites(days),
    traffic: summed("traffic", ["company", "site", "source"], ["visits"]).sort((a, b) => (b.visits ?? 0) - (a.visits ?? 0)),
    // Ortalama konum, gösterim sayısına göre ağırlıklandırılır.
    seo: collect("seo", ["company", "site", "keyword"]).map((rows) => {
      const placed = rows.filter((row) => isSet(row.position));
      const weight = total(placed, "impressions");
      const position = !placed.length ? null : weight ? placed.reduce((sum, row) => sum + Number(row.position) * (rowNumber(row, "impressions") ?? 0), 0) / weight : total(placed, "position") / placed.length;
      return { ...lastFields(rows, ["company", "site", "keyword", "note"]), ...sumFields(rows, ["clicks", "impressions"]), ...(position === null ? {} : { position: Math.round(position * 10) / 10 }) };
    }).sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0) || (b.impressions ?? 0) - (a.impressions ?? 0)),
    siteWork: days.flatMap(([date, report]) => groupRows(report, "siteWork").map((row) => ({ ...row, date }))),
    social: summed("social", ["company", "platform", "account"], ["reach", "viewers", "engagement", "planned", "published"], ["pending"]),
    posts: latest("posts", ["company", "account", "title", "type", "plannedDate", "publishedDate"]),
    kommo: collect("kommo", ["company"]).map((rows) => {
      const daily = rows.map((row) => crmMetrics([row]));
      return { ...lastFields(rows, ["company", "audit"]), ...Object.fromEntries(["leads", "meta", "google", "organic", "converted", "offers", "sales", "salesRevenue"].map((key) => [key, sumValues(daily.map((item) => item[key])) ?? undefined])), ...sumFields(rows, ["metaMessages"]) };
    }),
    eventSales: summed("eventSales", ["pipeline"], ["booked", "sales", "salesRevenue"], ["currentBooked", "snapshotDate"]),
    stages: summed("stages", ["company", "stage"], ["leads"]).sort((a, b) => (b.leads ?? 0) - (a.leads ?? 0)),
    crmFindings: latest("crmFindings", ["company", "issue", "record"]),
    sales: summed("sales", ["company", "person"], ["assigned", "recorded"], ["pending", "status", "note"]),
    crm: latest("crm", ["company", "check"]), tasks: latest("tasks", ["company", "task"]), meetings: latest("meetings", ["company", "meeting", "decision", "action"]),
    summary: { highlight: notes("highlight"), decision: notes("decision"), carry: days.at(-1)?.[1].summary.carry || "" },
    dataDate: to,
    period: {
      from, to, days: days.length, groupLeads, leads: { event, all, ads: fromAds, other: all === null || fromAds === null ? null : Math.max(0, all - fromAds) },
      matchLeads: sumValues(dailyNumbers.map((item) => item.matchLeads)), matchCrm: sumValues(dailyNumbers.map((item) => item.matchCrm)),
      published: new Map(channels.socialReport.entries.map((entry) => [entry.id, sumValues(days.map(([date, report]) => publishedCount(report, entry, date)))])),
      socialDays: days.filter(([, report]) => groupRows(report, "social").length).length
    }
  };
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
    ? button("Listeye Dön", { data: `data-view="${area}"` }) + (isPeriod() ? "" : channelAction("Veri Gir", "entry", area, entry, channel.single, "primary"))
    : (area === "socialReport" ? button("İçerik Takvimi", { i: "calendar", style: "primary", data: 'data-view="socialPlan"' }) : "") + button("Yönetim Raporu", { i: "document", data: 'data-view="report"' });
  const subtitle = entry ? area === "advertising" ? [entry.fixed.account, adMarketLabel(entry.fixed.market), entry.owner].filter(Boolean).join(" · ") : channel.entity : "";
  const marketLinks = entry && area === "advertising" ? adMarketSwitch(entry) : "";
  return head(entry?.label || channel.title, subtitle, actions, entry?.fixed.company) + dateStrip() + demoStrip() + marketLinks + (entry ? view.detail(report, entry, date) : view.overview(report, date));
}
function homeChannels(report) {
  const date = measurementDate(report, state.date);
  const n = numbers(report);
  const media = socialRows(report, date);
  const web = webRows(report);
  const inspected = web.filter((row) => row.site.status === "Normal" || row.site.status === "Sorun var" || row.site.publish === "Çevrimdışı");
  const problems = inspected.filter((row) => row.site.status === "Sorun var" || row.site.publish === "Çevrimdışı").length;
  const rows = [
    ["advertising", `Harcama ${amount(n.spend)}${adPlatformResults(n).length ? ` · ${adPlatformText(n)}` : ""}`],
    ["socialReport", `Erişim ${count(n.reach)} · Etkileşim ${count(n.engagement)} · ${media.filter((row) => row.recorded).length}/${media.length} hesapta veri`],
    ["webReport", `Arama tıklaması ${count(n.searchClicks)} · Oturum ${count(n.visits)} · ${inspected.length ? `${count(problems)} sorunlu site` : "Sağlık kontrolü bekliyor"}`],
    ["crmReport", `Yeni lead ${count(leadTotals(report).all)} · Satış ${count(crmTotals(report).all.at(-1))}`]
  ];
  return `<section class="section">${sectionHead(forPeriod("Günlük rapor bölümleri", "Rapor bölümleri"))}<div class="channel-index">${rows.map(([key, text]) => `<div>${button(channels[key].title, { style: "plain", data: `data-view="${key}"` })}<p>${esc(text)}</p></div>`).join("")}</div></section>`;
}
function channelSummaries(report, date) {
  const ad = advertisingRows(report);
  const media = socialRows(report, date).filter((row) => row.recorded);
  const web = webRows(report).filter((row) => row.recorded);
  const crm = crmRows(report).filter((row) => row.recorded);
  const sections = [];
  const breakdown = groupedAds(groupRows(report, "ads"));
  if (breakdown.length) sections.push(["Reklamlar · Marka dağılımı", ["Marka", "Hesap pazarı", ...adGroupHeaders()], breakdown.map((row) => [row.company, adMarketLabel(row.market), ...groupedAdValues(row, report)])]);
  if (ad.some((row) => row.recorded)) sections.push([forPeriod("Günlük reklam özeti", "Dönemin reklam özeti"), adSummaryHeaders, advertisingSummary(ad)]);
  if (media.length) sections.push(["Sosyal Medya", ["Hesap", "Erişim", "Görüntüleyen", "Etkileşim", "Yayınlanan", publishHeaders()[1]], media.map((row) => [row.entry.label, count(row.reach), count(row.viewers), count(row.engagement), count(row.published), count(row.planned)])]);
  if (web.length) sections.push(["Web Siteleri", ["Site", "Yayın / Sağlık", "Oturum", "Gösterim / Tıklama", "İşlem"], web.map((row) => [row.entry.label, `${row.site.publish || "—"} / ${row.site.status || "—"}`, count(row.visits), `${stat(row.site.impressions)} / ${stat(row.site.clicks)}`, count(row.work.length)])]);
  if (crm.length) {
    const totals = crmTotals(report);
    const extra = [totals.event, totals.all].filter(Boolean).map(([name, ...values]) => [name, ...values.map(count), "—"]);
    sections.push(["CRM Raporu", ["Hesap", "Yeni lead", "Meta", "Google Ads", "Organik", "Belirsiz", "Teklif", "Satış", "Açık bulgu"], [...crm.map(({ entry, metrics: n, open }) => [entry.label, count(n.leads), count(n.meta), count(n.google), count(n.organic), count(n.unknown), count(n.offers), count(n.sales), count(open)]), ...extra]]);
  }
  return sections;
}
