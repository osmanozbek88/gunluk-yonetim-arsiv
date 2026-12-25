"use strict";

const icons = {
  document: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6m-6 4h6"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  shield: '<path d="M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6z"/><path d="m8 12 3 3 5-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  wallet: '<path d="M4 7V5a1 1 0 0 1 1-1h12v3M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z"/><path d="M21 11h-5a2 2 0 1 0 0 4h5"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m2-16a3 3 0 0 1 0 6m1 4a4 4 0 0 1 3 4v2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  signal: '<path d="M4 20h16M6 16v-4m4 4V8m4 8V5m4 11v-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  megaphone: '<path d="M5 10v4h4l9 4V6l-9 4zM9 14l2 5m9-9 2 2-2 2"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  save: '<path d="M4 4h13l3 3v13H4zM8 4v6h8V4m-8 16v-6h8v6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  print: '<path d="M7 8V3h10v5m-10 9H4v-7h16v7h-3m-10-3h10v7H7zM17 11h.01"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>'
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ""}</svg>`;
const icon = (name) => `<span class="icon" aria-hidden="true">${svg(name)}</span>`;
const tag = (label, tone = "neutral") => `<span class="badge tag ${tone}">${esc(label)}</span>`;
const dash = (value) => esc(isSet(value) ? value : "—");
const stat = (value) => isSet(value) ? numberFormat.format(Number(value)) : "—";
const pages = {
  overview: "Günlük Durum",
  advertising: "Reklamlar",
  agencies: "Ajanslar",
  socialReport: "Sosyal Medya",
  socialPlan: "Sosyal Medya Planı",
  webReport: "Web Siteleri",
  crmReport: "CRM Raporu",
  entry: "Veri Girişi",
  report: "Yönetim Raporu",
  archive: "Rapor Arşivi",
  backup: "Yedekleme"
};
const teamSections = ["tasks", "meetings", "summary", "sales", "crm"];
const reportTabs = { summary: "Özet", advertising: "Reklamlar", socialReport: "Sosyal Medya", webReport: "Web Siteleri", crmReport: "CRM", team: "Ekip ve Toplantılar" };
const root = document.getElementById("main");
const useReportFile = document.querySelector('meta[name="report-storage"]')?.content === "file";
const publishedArchive = window.publishedReportArchive;
const readOnlyReport = Boolean(publishedArchive);
delete window.publishedReportArchive;
let openingReportFile = useReportFile;
let writingReport = false;
let lastRevision = "";
let reports = {};
let socialPlans = {};
let socialGoals = {};
let storageProblem = "";
let hideDemo = false;
try {
  if (readOnlyReport) {
    reports = sanitizeReports(publishedArchive.reports);
    socialPlans = sanitizeSocialPlans(publishedArchive.socialPlans);
    socialGoals = sanitizeSocialGoals(publishedArchive.socialGoals);
    hideDemo = true;
  } else if (!useReportFile) {
    reports = readReports();
    socialPlans = readSocialPlans();
    socialGoals = readSocialGoals();
  }
  if (!readOnlyReport) hideDemo = localStorage.getItem(demoKey) === "1";
} catch {
  storageProblem = "Tarayıcıdaki kayıtlar okunamadı. Mevcut kayıtları silmeden yedekleme bölümünü kontrol edin.";
}
const initialDate = readOnlyReport ? Object.keys(reports).sort().at(-1) || today : today;
const state = {
  page: readOnlyReport ? "archive" : "overview", date: initialDate, period: "day", range: null, section: "tasks", scope: null, legacy: false,
  reportTab: "summary", reportEntity: "", hideDemo, drafts: new Map(), dirty: new Set(), error: "", menu: false,
  planBrand: channelKey(socialNames[0]), planMonth: initialDate.slice(0, 7), planView: "month", planDate: today, planRange: null, planFilter: "all", planDay: "", planEditId: "", planEditBase: "", planForm: null, planLightbox: "",
  planGoalsEditing: false, planGoalsDraft: null, planGoalsBase: ""
};
let toastTimer;

function button(label, args = {}) {
  const { i, style = "secondary", data = "", type = "button" } = args;
  return `<button class="btn button ${style}" type="${type}" ${data}>${i ? icon(i) : ""}${esc(label)}</button>`;
}
function iconButton(label, i, data, cls = "") {
  return `<button type="button" class="btn icon-button ${cls}" aria-label="${esc(label)}" title="${esc(label)}" ${data}>${icon(i)}</button>`;
}
function statusColor(status) {
  if (["Kritik", "Sorun var", "Başarısız", "Reddedildi", "Çevrimdışı", "Uygun değil"].includes(status)) return "red";
  if (["Yüksek", "Bekliyor", "Eksik veya gecikmeli", "Bakımda", "Kontrol bekliyor", "Hazırlanıyor"].includes(status)) return "amber";
  if (["Yayında", "Normal", "Başarılı", "Tamamlandı", "Düzenli", "Uygun", "Paylaşıldı", "Kontrol edildi", "Hazır"].includes(status)) return "green";
  return "neutral";
}
const statTag = (status) => status ? tag(status, statusColor(status)) : "—";
const isDemo = () => !useReportFile && !state.hideDemo && !Object.keys(reports).length && state.date === today && state.page !== "entry";
async function reportSnapshot() {
  if (!useReportFile) return { reports: readReports(), socialPlans: readSocialPlans(), socialGoals: readSocialGoals() };
  const response = await fetch("/api/reports", { cache: "no-store" });
  if (!response.ok) throw new Error("Yerel rapor dosyası okunamadı.");
  const { reports: stored, socialPlans: storedPlans, socialGoals: storedGoals, revision } = await response.json();
  return { reports: sanitizeReports(stored), socialPlans: sanitizeSocialPlans(storedPlans), socialGoals: sanitizeSocialGoals(storedGoals), revision };
}
async function writeReports(next, revision, nextPlans = socialPlans, nextGoals = socialGoals) {
  if (readOnlyReport) throw new Error("Yayınlanan arşiv salt okunur.");
  if (!useReportFile) {
    localStorage.setItem(storageKey, JSON.stringify(next));
    localStorage.setItem(socialPlanStorageKey, JSON.stringify(nextPlans));
    localStorage.setItem(socialGoalStorageKey, JSON.stringify(nextGoals));
    return;
  }
  const response = await fetch("/api/reports", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version: 1, revision, reports: next, socialPlans: nextPlans, socialGoals: nextGoals })
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Yerel dosyaya yazılamadı.");
  return body.revision || "";
}
function adoptSnapshot(snap) {
  reports = snap.reports;
  socialPlans = snap.socialPlans || {};
  socialGoals = snap.socialGoals || {};
  lastRevision = snap.revision || "";
  for (const date of state.drafts.keys()) {
    if (!state.dirty.has(date)) state.drafts.delete(date);
  }
}
async function openReportFile() {
  try {
    const snap = await reportSnapshot();
    reports = snap.reports;
    socialPlans = snap.socialPlans || {};
    socialGoals = snap.socialGoals || {};
    lastRevision = snap.revision || "";
    state.date = Object.keys(reports).sort().at(-1) || today;
    state.planMonth = state.date.slice(0, 7);
    storageProblem = "";
  } catch {
    storageProblem = "Yerel rapor dosyası okunamadı. Raporu Raporu-Ac.cmd üzerinden yeniden açın.";
  } finally {
    openingReportFile = false;
    render();
  }
}
async function refreshReportFile() {
  if (!useReportFile || openingReportFile || writingReport || state.dirty.size || state.planGoalsEditing) return;
  try {
    const snap = await reportSnapshot();
    if (!snap.revision || snap.revision === lastRevision) return;
    adoptSnapshot(snap);
    render();
    if (state.planDay) syncPlannerDialog();
  } catch {
    // Keep last visible state.
  }
}
function pendingFromPrevious() {
  const previous = Object.keys(reports).filter((date) => date < state.date).sort().at(-1);
  if (!previous) return [];
  const existing = groupRows(reports[previous], "tasks").filter((row) => row.status !== "Tamamlandı");
  const meetingActions = groupRows(reports[previous], "meetings").filter((row) => row.action && row.status !== "Tamamlandı").map((row) => ({
    company: row.company, task: row.action, owner: row.owner, due: row.due, status: row.status, note: `${row.meeting}${row.follow ? ` · Takip ${valueDate(row.follow)}` : ""}`
  }));
  return [...existing, ...meetingActions].map((row) => ({ ...row }));
}
function dayReport() {
  if (isDemo()) return exampleReport(state.date);
  return reports[state.date] || { ...blankReport(), tasks: pendingFromPrevious() };
}
// Veri girişi her zaman gün gün yapılır; diğer sayfalar seçilen dönemi gösterir.
const viewPeriod = () => state.page === "entry" ? "day" : state.period;
const isPeriod = () => viewPeriod() !== "day";
const forPeriod = (daily, period) => isPeriod() ? period : daily;
const currentBounds = () => periodBounds(viewPeriod(), state.date, state.range);
function periodDays() {
  const [from, to] = currentBounds();
  return Object.keys(reports).filter((date) => date >= from && date <= to).sort();
}
let periodCache = {};
function currentReport() {
  if (!isPeriod() || isDemo()) return dayReport();
  const key = currentBounds().join();
  if (periodCache.source !== reports || periodCache.key !== key) periodCache = { source: reports, key, report: combineReports(periodDays().map((date) => [date, reports[date]]), currentBounds()) };
  return periodCache.report;
}
function getDraft() {
  if (!state.drafts.has(state.date)) state.drafts.set(state.date, structuredClone(dayReport()));
  return state.drafts.get(state.date);
}

function head(title, subtitle, actions = "", brand = "") {
  return `<div class="page-head"><div><h1>${brand ? brandTitle(title, brand) : esc(title)}</h1>${subtitle ? `<p class="subtitle">${esc(subtitle)}</p>` : ""}</div>${actions ? `<div class="page-actions">${actions}</div>` : ""}</div>`;
}
function periodSwitch(active, data, names = periodNames) {
  return `<div class="planner-filter-group period-switch" role="group" aria-label="Görünüm">${Object.entries(names).map(([key, label]) => `<button type="button" class="planner-filter-btn${active === key ? " active" : ""}" ${data(key)} aria-pressed="${active === key}">${esc(label)}</button>`).join("")}</div>`;
}
const dateField = (id, label, value, type = "date") => `<label class="visually-hidden" for="${id}">${esc(label)}</label><input class="form-control date-input" id="${id}" type="${type}"${type === "date" ? ' min="1900-01-02" max="9998-12-30"' : ""} value="${esc(value)}">`;
const rangeFields = (prefix, [from, to]) => `${dateField(`${prefix}-from`, "Başlangıç tarihi", from)}<span class="date-caption">–</span>${dateField(`${prefix}-to`, "Bitiş tarihi", to)}`;
// Arşivde günlük görünüm yerine bütün günler listelenir.
function dateStrip(allDays = false) {
  const kind = viewPeriod();
  const names = allDays ? { ...periodNames, day: "Tüm günler" } : periodNames;
  const switcher = state.page === "entry" ? "" : periodSwitch(kind, (key) => `data-action="period" data-period="${key}"`, names);
  const strip = (context, controls) => `<div class="date-strip"><div class="date-context">${context}</div>${switcher}<div class="date-controls">${controls}</div></div>`;
  const steps = (previous, field, next) => iconButton(previous, "left", 'data-action="date-step" data-shift="-1"') + field + iconButton(next, "right", 'data-action="date-step" data-shift="1"');
  if (kind === "day" && allDays) return strip("<strong>Tüm kayıtlar</strong>", "");
  if (kind === "day") {
    const measured = measurementDate(reports[state.date] || {}, state.date);
    return strip(`<strong>${esc(longDate(state.date))}</strong>${measured !== state.date ? `<span class="date-caption">Ölçüm günü · ${esc(shortDate(measured))}</span>` : ""}${reports[state.date] ? tag("Kayıtlı", "green") : ""}`,
      steps("Önceki tarih", dateField("report-date", "Rapor tarihi", state.date), "Sonraki tarih") + (state.date !== today ? button("Bugün", { style: "plain", data: 'data-action="today"' }) : ""));
  }
  const bounds = currentBounds();
  const recorded = periodDays().length;
  const context = `<strong>${esc(periodLabel(bounds))}</strong>${recorded ? tag(`${recorded} kayıtlı gün`, "green") : ""}`;
  const back = (label) => today < bounds[0] || today > bounds[1] ? button(label, { style: "plain", data: 'data-action="today"' }) : "";
  if (kind === "week") return strip(context, steps("Önceki hafta", dateField("report-date", "Haftanın bir günü", state.date), "Sonraki hafta") + back("Bu hafta"));
  if (kind === "month") return strip(context, steps("Önceki ay", dateField("report-month", "Rapor ayı", state.date.slice(0, 7), "month"), "Sonraki ay") + back("Bu ay"));
  return strip(context, steps("Önceki aralık", rangeFields("range", bounds), "Sonraki aralık"));
}
function changePeriod(kind) {
  if (!Object.hasOwn(periodNames, kind)) return;
  if (kind === "range" && (state.period !== "day" || !state.range)) state.range = state.period === "day" ? [monthBounds(state.date)[0], state.date] : currentBounds();
  state.period = kind;
  render();
  root.querySelector(`[data-period="${kind}"]`)?.focus();
}
function moveMonth(date, shift) {
  const month = shiftMonth(date.slice(0, 7), shift);
  return [`${month}-${date.slice(8)}`, monthBounds(`${month}-01`)[1]].sort()[0];
}
const moveRange = (range, shift) => range.map((date) => dayOffset(date, shift * periodLength(range)));
function changeRange(edge, value, range) {
  const [from, to] = range;
  return edge === "from" ? [value, to < value ? value : to] : [from > value ? value : from, value];
}
function stepDate(shift) {
  const kind = viewPeriod();
  if (kind === "range") {
    const next = moveRange(currentBounds(), shift);
    if (!next.every(onlyDate)) return;
    state.range = next;
    render();
  } else changeDate(kind === "month" ? moveMonth(state.date, shift) : dayOffset(state.date, shift * (kind === "week" ? 7 : 1)));
}
function demoStrip() {
  return isDemo() ? `<div class="demo-strip"><strong>Örnek veriler</strong><span>Kendi kayıtlarınız için Veri Girişi’ni açın.</span>${button("Örneği gizle", { style: "plain", data: 'data-action="hide-demo"' })}</div>` : "";
}
function sectionHead(title, note = "", side = "") {
  return `<div class="section-head"><div><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}</div>${side}</div>`;
}
function metricStrip(report) {
  const n = numbers(report);
  const leads = leadTotals(report);
  const sales = crmTotals(report).all.at(-1);
  const metrics = [
    { name: "Doğrulanan reklam harcaması", value: amount(n.spend), foot: adPlatformText(n), view: "advertising" },
    { name: "Sosyal medya erişimi", value: count(n.reach), foot: `Etkileşim ${count(n.engagement)}${n.facebookViewers !== null ? ` · Facebook görüntüleyen ${count(n.facebookViewers)}` : ""}${report.period?.socialDays ? ` · ${report.period.socialDays} günün kaydı` : ""}`, view: "socialReport" },
    { name: n.visits === null ? "Arama tıklamaları" : "Web sitesi oturumları", value: count(n.visits ?? n.searchClicks), foot: n.visits === null ? `Arama gösterimi ${count(n.searchImpressions)} · Oturum verisi bekleniyor` : `Arama tıklaması ${count(n.searchClicks)}`, view: "webReport" },
    { name: "Toplam yeni lead", value: count(leads.all), foot: `${leads.other === null ? "" : `Reklamdan ${count(leads.ads)} · Diğer kaynaklar ${count(leads.other)} · `}${forPeriod("Günün satışları", "Satış")} ${count(sales)}`, view: "crmReport" }
  ];
  return `<div class="metric-strip" role="group" aria-label="Toplamlar">${metrics.map((m) => {
    const content = `<span class="metric-label">${m.name}</span><span class="metric-value">${m.value}</span><span class="metric-foot">${m.foot}</span>`;
    return state.page === "overview" ? `<button type="button" class="metric" data-view="${m.view}">${content}</button>` : `<div class="metric">${content}</div>`;
  }).join("")}</div>`;
}
function weekTable(report) {
  if (report.period) {
    const days = periodDays().map((date) => {
      const n = numbers(reports[date]);
      return [esc(dateLabel(date, { day: "numeric", month: "short", weekday: "short" })), amount(n.spend), esc(adPlatformText(n))];
    });
    return `<section class="section ledger">${sectionHead("Gün gün", periodLabel(currentBounds()))}${table(["Ölçüm günü", "Harcama", "Platform sonuçları"], days, "Bu dönemde kayıtlı gün yok.", ["Toplam", amount(numbers(report).spend), esc(adPlatformText(numbers(report)))])}</section>`;
  }
  const measured = measurementDate(report, state.date);
  const dates = Array.from({ length: 7 }, (_, index) => dayOffset(measured, -index));
  const rows = dates.map((date) => {
    const legacy = reports[dayOffset(date, 1)];
    const direct = reports[date];
    const recorded = date === measured ? report : direct?.dataDate === date ? direct : legacy && !legacy.dataDate ? legacy : blankReport();
    const n = numbers(recorded);
    return [esc(dateLabel(date, { day: "numeric", month: "short", weekday: "short" })), amount(n.spend), esc(adPlatformText(n))];
  });
  return `<section class="section ledger">${sectionHead("Son 7 gün", `${shortDate(dates.at(-1))} – ${shortDate(dates[0])}`)}${table(["Ölçüm günü", "Harcama", "Platform sonuçları"], rows, "")}</section>`;
}
function agenda(report) {
  const actions = actionsOf(report, state.date);
  const items = actions.slice(0, 3).map((item) => {
    const status = item.priority === "Normal" ? item.status : item.priority;
    return `<li class="queue-row">${statTag(status)}<div class="queue-body"><strong>${esc(item.title)}</strong><small>${[item.company, item.owner, item.due && valueDate(item.due)].filter(Boolean).map(esc).join(" · ")}</small></div></li>`;
  }).join("");
  return `<section class="agenda">${sectionHead("Takip listesi", "", actions.length ? tag(`${actions.length} açık`) : "")}<ul class="queue-list">${items || '<li class="empty">Açık aksiyon görünmüyor.</li>'}</ul>${actions.length ? `<div class="queue-foot">${button("Tüm aksiyonları aç", { style: "plain", data: 'data-view="report" data-jump="report-actions"' })}</div>` : ""}</section>`;
}

function table(headers, rows, emptyMessage, foot = null) {
  if (!rows.length) return `<div class="empty">${esc(emptyMessage)}</div>`;
  const tfoot = foot ? `<tfoot><tr><th scope="row">${foot[0]}</th>${foot.slice(1).map((cell) => `<td>${cell}</td>`).join("")}</tr></tfoot>` : "";
  return `<div class="table-responsive"><table class="table"><thead><tr>${headers.map((heading) => `<th scope="col">${esc(heading)}</th>`).join("")}</tr></thead><tbody>${rows.map(([name, ...cells]) => `<tr><th scope="row">${name}</th>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>${tfoot}</table></div>`;
}
function dailySalesSection(report) {
  const accounts = crmRows(report);
  const events = groupRows(report, "eventSales");
  if (!accounts.some(({ metrics }) => metrics.sales !== null || metrics.salesRevenue !== null) && !events.length) return "";

  const accountRows = accounts.map(({ entry, metrics }) => [
    esc(entry.label), count(metrics.sales), kommoRevenue(metrics.salesRevenue)
  ]);
  const accountTotals = ["Toplam", count(sumValues(accounts.map(({ metrics }) => metrics.sales))), kommoRevenue(sumValues(accounts.map(({ metrics }) => metrics.salesRevenue)))];
  const eventRows = events.map((row) => [
    esc(row.pipeline), count(rowNumber(row, "booked")), count(rowNumber(row, "currentBooked")),
    valueDate(row.snapshotDate), count(rowNumber(row, "sales")), kommoRevenue(rowNumber(row, "salesRevenue"))
  ]);
  const snapshotDates = new Set(events.map((row) => row.snapshotDate));
  const sameSnapshot = snapshotDates.size === 1 && onlyDate(events[0]?.snapshotDate);
  const eventTotals = ["Toplam", count(total(events, "booked")), count(sameSnapshot ? total(events, "currentBooked") : null),
    sameSnapshot ? valueDate(events[0].snapshotDate) : "—", count(total(events, "sales")), kommoRevenue(total(events, "salesRevenue"))];
  const eventTable = events.length ? `<h3>Event</h3>${table(["Huni", forPeriod("Günün rezervasyonu", "Rezervasyon"), "Booked / Reservation toplamı", "Sayım tarihi", forPeriod("Günün satışı", "Satış"), "Kommo satış değeri"], eventRows, "", eventTotals)}` : "";
  return `<section class="section">${sectionHead(forPeriod("Günün satışları", "Dönemin satışları"))}${table(["Kommo hesabı", forPeriod("Günün satışı", "Satış"), "Kommo satış değeri"], accountRows, "", accountTotals)}${eventTable}</section>`;
}
function companyTable(report) {
  const rows = companiesOf(report, true).map((name) => {
    const companyReport = byCompany(report, name);
    const n = numbers(companyReport);
    const actions = actionsOf(companyReport, state.date);
    return [brandTitle(name), `${amount(n.spend)}${n.budget !== null ? `<small>Bütçe ${amount(n.budget)}</small>` : ""}`, esc(adPlatformText(n)), `${count(n.visits)}${n.searchClicks !== null ? `<small>${count(n.searchClicks)} arama tıklaması</small>` : ""}`, count(n.reach), actions.length ? tag(`${actions.length} açık`, actions[0].priority === "Kritik" ? "red" : "amber") : "—"];
  });
  return table(["Şirket", "Reklam harcaması", "Platform sonuçları", "Site oturumu", "Sosyal erişim", "Takip"], rows, `${forPeriod("Bu tarih", "Bu dönem")} için şirket kaydı bulunmuyor.`);
}
const periodTitle = () => ({ day: "Günlük", week: "Haftalık", month: "Aylık", range: "Dönemlik" })[viewPeriod()];
function overview() {
  const report = currentReport();
  return head(`${periodTitle()} durum`, "", button("Raporu Aç", { i: "document", data: 'data-view="report"' }) + button("Veri Girişi", { i: "plus", style: "primary", data: 'data-view="entry"' }))
    + dateStrip() + demoStrip() + metricStrip(report) + dailySalesSection(report)
    + `<div class="row overview-grid"><div class="col-lg-4 order-lg-2">${agenda(report)}</div><div class="col-lg-8 order-lg-1">${homeChannels(report)}<section class="section">${sectionHead("Şirket bazında")}${companyTable(report)}</section></div></div>`;
}

function getOptions() {
  const all = [...Object.values(reports), getDraft()];
  const companies = new Set(all.flatMap(companiesOf));
  const accounts = new Set(all.flatMap((report) => [...groupRows(report, "accounts"), ...groupRows(report, "ads")].map((r) => r.account)).filter(Boolean));
  const campaignGroups = new Set([...adGroupLabels, ...all.flatMap((report) => groupRows(report, "ads").map((row) => row.adGroup)).filter(Boolean)]);
  return [["companies", companies], ["accounts", accounts], ["ad-groups", campaignGroups]].map(([id, options]) =>
    `<datalist id="${id}">${[...options].map((value) => `<option value="${esc(value)}"></option>`).join("")}</datalist>`
  ).join("");
}
function renderField(field, row, index) {
  const key = field.key;
  const label = `${field.label}${field.required ? " *" : ""}`;
  const value = row[key] ?? "";
  const attr = `id="field-${index}-${key}" data-field="${key}" data-row="${index}"`;
  let input;
  if (field.type === "textarea") input = `<textarea class="form-control" ${attr} rows="2" maxlength="2500">${esc(value)}</textarea>`;
  else if (field.type === "select") input = `<select class="form-select" ${attr}><option value="">Seçin</option>${field.values.map((option) => `<option ${option === value ? "selected" : ""} value="${esc(option)}">${esc(option)}</option>`).join("")}</select>`;
  else input = `<input class="form-control" ${attr} type="${field.type}" value="${esc(value)}"${field.placeholder ? ` placeholder="${esc(field.placeholder)}"` : ""}${field.list ? ` list="${field.list}"` : ""}${field.step ? ` min="0" max="999999999999" step="${field.step}" inputmode="${field.step === "1" ? "numeric" : "decimal"}"` : ""}${field.type === "text" ? ' maxlength="180"' : ""}${field.required ? ' aria-required="true"' : ""}>`;
  return `<label class="field ${field.wide ? "col-12" : "col-sm-6 col-xl-4"}" for="field-${index}-${key}"><span class="field-label">${esc(label)}</span>${input}</label>`;
}
function editPanel() {
  const draft = getDraft();
  const section = state.section;
  const group = groups[section];
  const area = state.scope?.area;
  const entry = scopedEntry();
  const single = entry && channels[area].single === section && section !== "social";
  const sectionKeys = entry ? channels[area].groups : state.legacy ? rowKeys.filter((key) => !!groups[key].add) : teamSections;
  const tabs = sectionKeys.map((key) => `<button type="button" data-section="${key}" aria-pressed="${section === key}">${icon(tabIcons[key])}<span>${esc(groups[key].label)}</span><span class="tab-count" id="tab-count-${key}">${rowCount(draft, key) || ""}</span></button>`).join("");
  const rows = section === "summary" ? [[draft.summary, 0]] : draft[section].map((row, index) => [row, index]).filter(([row]) => !entry || belongsTo(row, entry));
  if (single && !rows.length) rows.push([entry.fixed, -1]);
  const add = group.add && !single ? button(group.add, { i: "plus", data: 'data-action="add"' }) : "";
  const editable = group.fields.filter((field) => !field.hidden && (!entry || !(field.key in entry.fixed)));
  const fields = rows.map(([row, index], position) => `<fieldset class="edit-row"><legend>${esc(single || section === "summary" ? group.label : `${group.label} · ${position + 1}`)}</legend>${section !== "summary" && index >= 0 ? `<div class="edit-row-top">${iconButton(`${position + 1}. satırı kaldır`, "trash", `data-action="remove" data-row="${index}"`, "danger")}</div>` : ""}<div class="row g-3">${editable.map((field) => renderField(field, row, index)).join("")}</div></fieldset>`).join("");
  const save = button("Günü Kaydet", { i: "save", style: "primary", data: 'data-action="save"' });
  const actions = entry ? channelAction(area === "webReport" ? "Site Raporu" : "Hesap Raporu", area, area, entry) : button("Yönetim Raporu", { i: "document", data: 'data-view="report"' });
  const shortcuts = `<div class="entry-shortcuts" aria-label="Kanal veri girişleri">${Object.entries(channels).map(([key, channel]) => button(channel.title, { data: `data-view="${key}"` })).join("")}</div>`;
  const mode = entry ? "" : state.legacy ? button("Ekip ve Yönetim", { style: "plain", data: 'data-view="entry"' }) : button("Genel kayıt alanları", { style: "plain", data: 'data-view="entry" data-legacy="yes"' });
  return head("Veri Girişi", entry ? `${channels[area].title} · ${entry.label}${area === "advertising" ? ` · ${entry.fixed.account} · ${adMarketLabel(entry.fixed.market)}` : ""}` : "Kanal, ekip ve toplantı kayıtları", actions)
    + dateStrip() + (state.error ? `<div class="state-alert" role="alert">${esc(state.error)}</div>` : "")
    + (entry ? "" : shortcuts)
    + `<div class="row entry"><div class="col-md-4 col-xl-3"><nav class="entry-nav" aria-label="Veri giriş bölümleri">${tabs}</nav>${mode}</div><div class="col-md-8 col-xl-9 entry-content"><section class="section">${sectionHead(group.label, group.help, add)}${fields ? `<div class="editor-group">${fields}</div>` : `<div class="empty">Henüz kayıt yok.</div>`}</section><div class="save-bar"><span class="save-state" id="save-state">${esc(saveState())}</span>${save}</div></div></div>${getOptions()}`;
}
function scopedEntry() {
  return state.scope && channelEntry(state.scope.area, state.scope.id);
}
function rowCount(report, key) {
  const entry = scopedEntry();
  if (key === "summary") return null;
  return (entry ? channelRows(report, key, entry) : groupRows(report, key)).length;
}
function saveState() {
  if (state.dirty.has(state.date)) return "Kaydedilmemiş değişiklikler";
  if (reports[state.date]) return "Bu tarihin kaydı güncel";
  return "Bu tarih için kayıt yok";
}
function updateSavedLabel() {
  const label = document.getElementById("save-state");
  if (label) label.textContent = saveState();
}
async function saveReport() {
  if (writingReport) return;
  const date = state.date;
  const draft = structuredClone(getDraft());
  const invalid = validateReport(draft);
  if (invalid) {
    state.section = invalid.key;
    const match = Object.entries(channels).find(([, channel]) => channel.groups.includes(invalid.key) && channel.entries.some((entry) => invalid.row && belongsTo(invalid.row, entry)));
    const entry = match?.[1].entries.find((item) => belongsTo(invalid.row, item));
    state.scope = entry ? { area: match[0], id: entry.id } : null;
    state.legacy = !entry && !teamSections.includes(invalid.key);
    state.error = invalid.message;
    render();
    root.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
    return;
  }
  writingReport = true;
  try {
    const { reports: current, socialPlans: currentPlans, socialGoals: currentGoals, revision } = await reportSnapshot();
    if ((current[date]?.savedAt || "") !== (draft.savedAt || "")) {
      reports = current;
      socialPlans = currentPlans || {};
      socialGoals = currentGoals || {};
      throw new Error("Bu tarihin kaydı başka bir sekmede değişti. Değişikliklerinizi kaybetmeden alanları karşılaştırın ve sayfayı yenileyin.");
    }
    const saved = sanitizeReports({ [date]: { ...draft, dataDate: measurementDate(draft, date), savedAt: new Date().toISOString() } })[date];
    const nextReports = { ...current, [date]: saved };
    const nextRevision = await writeReports(nextReports, revision, currentPlans || socialPlans, currentGoals || socialGoals);
    if (nextRevision) lastRevision = nextRevision;
    reports = nextReports;
    socialPlans = currentPlans || socialPlans;
    socialGoals = currentGoals || socialGoals;
    const liveDraft = state.drafts.get(date);
    if (!liveDraft || JSON.stringify(liveDraft) === JSON.stringify(draft)) {
      state.drafts.set(date, structuredClone(saved));
      state.dirty.delete(date);
    } else {
      liveDraft.savedAt = saved.savedAt;
      liveDraft.dataDate = saved.dataDate;
    }
    state.error = "";
    storageProblem = "";
    render();
    toast(useReportFile ? "Günlük veri yerel dosyaya kaydedildi." : "Günlük veri kaydedildi.");
  } catch (error) {
    state.error = useReportFile || error.message.startsWith("Bu tarihin") ? error.message : "Veriler kaydedilemedi. Tarayıcı depolamasını kontrol edin.";
    render();
  } finally {
    writingReport = false;
  }
}

function actionTable(report) {
  const actions = actionsOf(report, state.date);
  return table(["Şirket / konu", "Bulgu veya görev", "Aksiyon", "Sorumlu", "Son tarih", "Durum"], actions.map((row) => [
    `${dash(row.company)}<small>${esc(row.area)}</small>`, esc(row.title), dash(row.action), dash(row.owner), esc(valueDate(row.due)), statTag(row.priority === "Kritik" ? "Kritik" : row.status)
  ]), "Takip gerektiren açık aksiyon bulunmuyor.");
}
function meetingTable(report) {
  return table(["Toplantı", "Karar", "Yapılacak iş", "Sorumlu", "Son tarih", "Takip tarihi", "Durum"], groupRows(report, "meetings").map((row) => [
    `${dash(row.meeting)}<small>${dash(row.company)}</small>`, `${dash(row.decision)}${row.note ? `<small>${esc(row.note)}</small>` : ""}`, dash(row.action), dash(row.owner), esc(valueDate(row.due)), esc(valueDate(row.follow)), statTag(row.status)
  ]), "Toplantı kaydı bulunmuyor.");
}
function recordSection(key, records, title = groups[key].label) {
  if (!records.length) return "";
  const fields = groups[key].fields.filter((field) => !field.hidden && records.some((row) => isSet(row[field.key])));
  const rows = records.map((row) => fields.map(({ key, type }) => {
    if (type === "number") return stat(row[key]);
    if (type === "select") return statTag(row[key]);
    if (type === "date" || type === "datetime-local") return esc(valueDate(row[key]));
    if (type === "url") return externalLink(row[key], "Bağlantıyı aç");
    return dash(row[key]);
  }));
  return `<section class="section">${sectionHead(title)}${table(fields.map((field) => field.label), rows, "")}</section>`;
}
function reportTeam(report) {
  const extra = recordSection("sales", groupRows(report, "sales")) + recordSection("tasks", groupRows(report, "tasks"), "Ekip görevleri") + recordSection("crm", groupRows(report, "crm"));
  return `<section class="section">${sectionHead("Takip ve aksiyonlar")}${actionTable(report)}</section>
    <section class="section">${sectionHead("Toplantı kararları")}${meetingTable(report)}</section>${extra}`;
}
function reportChannel(report, area, date) {
  const channel = channels[area];
  if (area === "advertising" && (groupRows(report, "ads").length || groupRows(report, "accounts").length)) {
    const accountsLink = button("Reklam Hesapları", { data: 'data-view="advertising"' });
    return `<div class="report-ad-bar">${accountsLink}</div>${brandAdvertisingCards(report)}`;
  }
  const records = channel.groups.map((key) => [key, groupRows(report, key)]);
  const entries = channel.entries.filter((entry) => records.some(([, rows]) => rows.some((row) => belongsTo(row, entry))));
  const outside = records.map(([key, rows]) => [key, rows.filter((row) => !entries.some((entry) => belongsTo(row, entry)))]);
  const hasOutside = outside.some(([, rows]) => rows.length > 0);
  if (!entries.length && !hasOutside) {
    return `<div class="report-empty"><p>${forPeriod("Bu tarih", "Bu dönem")} için ${esc(channel.title.toLocaleLowerCase("tr-TR"))} kaydı yok.</p>${button("Bölümü Aç", { data: `data-view="${area}"` })}</div>`;
  }
  const entry = entries.find(({ id }) => id === state.reportEntity) || (state.reportEntity === "other" && hasOutside ? undefined : entries[0]);
  const options = entries.map((item) => {
    const label = area === "advertising" ? `${adMarketLabel(item.fixed.market)} · ${item.label} · ${item.fixed.account}` : item.label;
    return `<option value="${item.id}"${item === entry ? " selected" : ""}>${esc(label)}</option>`;
  }).join("") + (hasOutside ? `<option value="other"${!entry ? " selected" : ""}>Diğer kayıtlar</option>` : "");
  const actions = isPeriod() ? "" : entry ? channelAction("Veri Girişi", "entry", area, entry, channel.single) : button("Genel Kayıt Girişi", { data: `data-view="entry" data-legacy="yes" data-section="${channel.single}"` });
  const owner = entry?.owner && area === "advertising" ? rowNote(`Sorumlu · ${entry.owner}`) : "";
  const detail = entry ? `<h2 class="report-entity-heading">${brandTitle(entry.label, entry.fixed.company)}</h2>${owner}${channelViews[area].detail(report, entry, date)}` : outside.map(([key, rows]) => recordSection(key, rows)).join("");
  return `<div class="report-filter"><label for="report-entity"><span>${esc(channel.entity)}</span><select class="form-select" id="report-entity">${options}</select></label>${actions}</div><div class="report-reading">${detail}</div>`;
}
function managementNotes(report) {
  const notes = [];
  const n = numbers(report);
  if (n.matchLeads !== null && n.matchLeads !== n.matchCrm) notes.push(["CRM karşılaştırması", `Her iki sayısı da girilen hesaplarda ${count(n.matchLeads)} platform lead’i ve ${count(n.matchCrm)} CRM kaydı var. Fark ${count(Math.abs(n.matchLeads - n.matchCrm))}.`]);
  if (n.spend !== null && n.budget !== null) {
    const comparable = groupRows(report, "accounts").filter((row) => isSet(row.spend) && isSet(row.budget) && !row.budgetGap);
    const over = comparable.filter((row) => Number(row.spend) > Number(row.budget));
    if (over.length) notes.push(["Bütçe sapması", over.map((row) => `${row.company} · ${row.account} ${amount(Number(row.spend) - Number(row.budget))} üzerinde`).join(" · ")]);
  }
  const prioritySeo = groupRows(report, "seo").filter((row) => row.note);
  if (prioritySeo.length) notes.push(["SEO", prioritySeo.map((row) => `${row.company} · ${row.keyword} — ${row.note}`).join("\n")]);
  const salesPending = groupRows(report, "sales").filter((row) => Number(row.pending) > 0 || row.status === "Eksik veya gecikmeli");
  if (salesPending.length) notes.push(["Satış takibi", salesPending.map((row) => `${row.company} · ${row.person}${isSet(row.pending) ? ` — ilk temas bekleyen ${count(Number(row.pending))} lead` : ""}${row.status === "Eksik veya gecikmeli" ? " · Lead girişinde eksik veya gecikme" : ""}`).join("\n")]);
  if (report.summary.highlight) notes.unshift(["Önemli gelişme", report.summary.highlight]);
  if (report.summary.decision) notes.unshift(["Yönetimden beklenen karar", `${report.summary.decision}${report.summary.decisionDue ? ` · Son tarih ${valueDate(report.summary.decisionDue)}` : ""}`]);
  else if (report.savedAt || isDemo()) notes.unshift(["Yönetimden beklenen karar", "Karar talebi girilmedi."]);
  if (report.summary.carry) notes.push(["Sonraki güne devreden öncelik", report.summary.carry]);
  return notes;
}
function reportPage() {
  const report = currentReport();
  const notes = managementNotes(report);
  const actions = button("Özeti Kopyala", { i: "copy", data: 'data-action="copy-report"' }) + button("Özeti Yazdır / PDF", { i: "print", style: "primary", data: 'data-action="print"' });
  const measured = measurementDate(report, state.date);
  const sourceNote = isPeriod() ? `${periodLabel(currentBounds())} · ${periodDays().length} kayıtlı gün` : `${longDate(state.date)}${measured !== state.date ? ` · Ölçüm günü ${shortDate(measured)}` : ""}${isDemo() ? " · Örnek rapor" : ""}`;
  const summaries = channelSummaries(report, measured);
  const active = state.reportTab;
  const summaryActive = active === "summary";
  const panel = `id="report-panel" role="tabpanel" aria-labelledby="report-tab-${active}" tabindex="0"`;
  const tabs = Object.entries(reportTabs).map(([key, name]) => `<button id="report-tab-${key}" class="nav-link report-tab" type="button" role="tab" data-report-tab="${key}" aria-controls="report-panel" aria-selected="${active === key}" tabindex="${active === key ? 0 : -1}">${esc(name)}</button>`).join("");
  const body = summaryActive ? "" : active === "team" ? reportTeam(report) : reportChannel(report, active, measured);
  return `<article class="report"><div class="report-brand">Günlük Yönetim · Şirketler grubu</div>${head(`${periodTitle()} Yönetim Raporu`, sourceNote, actions)}${dateStrip()}${demoStrip()}
  <div class="nav report-tabs" role="tablist" aria-label="Yönetim raporu bölümleri">${tabs}</div>
  <div class="report-summary${summaryActive ? "" : " report-print-only"}" ${summaryActive ? panel : ""}>${metricStrip(report)}${dailySalesSection(report)}
  <section class="section">${sectionHead("Yönetici özeti")}${notes.length ? `<div class="summary-notes">${notes.map(([label, value]) => `<p><strong>${esc(label)}</strong> · ${esc(value)}</p>`).join("")}</div>` : `<div class="empty">${forPeriod("Bu tarih", "Bu dönem")} için yönetici notu bulunmuyor.</div>`}</section>
  ${summaries.length ? summaries.map(([title, headers, rows]) => `<section class="section">${sectionHead(title)}${table(headers, rows.map((row) => row.map(esc)), "")}</section>`).join("") : `<section class="section">${sectionHead("Şirket bazında sonuçlar")}${companyTable(report)}</section>`}
  <section class="section" id="report-actions" tabindex="-1">${sectionHead("Açık aksiyonlar ve aksaklıklar")}${actionTable(report)}</section>
  <section class="section">${sectionHead("Toplantı kararları")}${meetingTable(report)}</section></div>
  ${summaryActive ? "" : `<div class="report-detail" ${panel}>${body}</div>`}</article>`;
}
function changeReportTab(key) {
  if (state.page !== "report" || !Object.hasOwn(reportTabs, key) || state.reportTab === key) return;
  state.reportTab = key;
  state.reportEntity = "";
  render();
  document.getElementById(`report-tab-${key}`)?.focus();
}
function textReport() {
  const report = currentReport();
  const n = numbers(report);
  const measured = measurementDate(report, state.date);
  const lines = [
    `${`${periodTitle()} Yönetim Raporu`.toLocaleUpperCase("tr-TR")} | ${isPeriod() ? periodLabel(currentBounds()) : longDate(state.date)}${isDemo() ? " | ÖRNEK" : ""}`,
    isPeriod() ? `${periodDays().length} kayıtlı gün` : `Ölçüm günü · ${shortDate(measured)}`,
    "",
    `Doğrulanan harcama ${amount(n.spend)} | ${adPlatformText(n)} | Site oturumu ${count(n.visits)} | Arama tıklaması ${count(n.searchClicks)} | Sosyal erişim ${count(n.reach)}`
  ];
  managementNotes(report).forEach(([label, value]) => lines.push(`${label} · ${value}`));
  const summaries = channelSummaries(report, measured);
  for (const [title, headers, rows] of summaries) {
    lines.push("", title.toLocaleUpperCase("tr-TR"));
    for (const [name, ...values] of rows) lines.push(`${name} · ${values.map((value, index) => `${headers[index + 1]} ${value}`).join(" · ")}`);
  }
  const companies = summaries.length ? [] : companiesOf(report);
  if (companies.length) {
    lines.push("", "ŞİRKETLER");
    for (const company of companies) {
      const n = numbers(byCompany(report, company));
      lines.push(`${company} · Harcama ${amount(n.spend)} / Bütçe ${amount(n.budget)} · ${adPlatformText(n)} · Site ${count(n.visits)} · Erişim ${count(n.reach)}`);
    }
  }
  const actions = actionsOf(report, state.date);
  if (actions.length) {
    lines.push("", "AÇIK AKSİYONLAR");
    for (const row of actions) lines.push(`• ${[row.company, row.title, row.action, row.owner, row.due && valueDate(row.due), row.status].filter(Boolean).join(" · ")}`);
  }
  const meetings = groupRows(report, "meetings");
  if (meetings.length) {
    lines.push("", "TOPLANTI KARARLARI");
    for (const row of meetings) lines.push(`• ${[row.meeting, row.decision, row.action, row.owner, row.due && `Son tarih ${valueDate(row.due)}`, row.follow && `Takip ${valueDate(row.follow)}`, row.note].filter(Boolean).join(" · ")}`);
  }
  return lines.join("\n");
}
function archive() {
  const dates = isPeriod() ? periodDays() : Object.keys(reports).sort();
  const totals = [];
  const rows = [...dates].reverse().map((date) => {
    const report = reports[date];
    const n = numbers(report);
    const leads = leadTotals(report).all ?? n.leads;
    totals.push({ spend: n.spend, leads });
    return [esc(longDate(date)), count(companiesOf(report).length), amount(n.spend), count(leads), count(actionsOf(report, date).length), `<div class="inline-actions">${button("Raporu Aç", { data: `data-view="report" data-date="${date}"` })}${button("Düzenle", { style: "plain", data: `data-view="entry" data-date="${date}"` })}</div>`];
  });
  return `${head("Rapor Arşivi", "Kaydedilen günleri açın veya düzenleyin.", (isPeriod() && rows.length ? button("Dönem Raporunu Aç", { i: "document", data: 'data-view="report"' }) : "") + button("Veri Girişi", { i: "plus", style: "primary", data: 'data-view="entry"' }))}${dateStrip(true)}<section class="section">${sectionHead("Kayıtlı raporlar", `${count(rows.length)} gün`)}${table(["Rapor tarihi", "Şirket", "Harcama", "Lead", "Açık aksiyon", "İşlemler"], rows, isPeriod() ? "Bu dönemde kaydedilmiş rapor yok." : "Henüz kaydedilmiş rapor bulunmuyor.", rows.length > 1 ? ["Toplam", "", amount(sumValues(totals.map((row) => row.spend))), count(sumValues(totals.map((row) => row.leads))), "", ""] : null)}</section>`;
}
function backup() {
  return `${head("Yedekleme", "Rapor kayıtları bu tarayıcıda saklanır. Başka bir tarayıcıda açmak için yedek kullanın.")}
  <section class="section">${sectionHead("Yedeği indir")}<div class="backup-panel"><p>${count(Object.keys(reports).length)} gün kayıtlı.</p>${button("JSON Yedeğini İndir", { i: "download", data: 'data-action="export"', style: "primary" })}</div></section>
  <section class="section">${sectionHead("Yedekten içe aktar")}<div class="backup-panel"><p>Günlük verileri tamamlamak için aynı tarihteki boş reklam, sosyal medya ve web alanlarını doldurabilirsiniz. Girilmiş değerler korunur. “Yedeği İçe Aktar”, eksik günlerle birlikte sosyal medya planlarını, hedefleri ve Story işaretlerini de ekler.</p><label class="visually-hidden" for="backup-file">Rapor yedek dosyası</label><input class="form-control" id="backup-file" type="file" accept=".json,application/json"><details><summary>JSON metninden içe aktar</summary><label class="visually-hidden" for="backup-data">Rapor yedek metni</label><textarea class="form-control" id="backup-data" rows="4" spellcheck="false"></textarea></details><div class="inline-actions">${button("Yedeği İçe Aktar", { i: "upload", data: 'data-action="import"' })}${button("Eksik Günlük Verileri Ekle", { data: 'data-action="supplement"' })}</div></div></section>`;
}
const renderPage = { overview, agencies: agencyPage, socialPlan: socialPlanPage, entry: editPanel, report: reportPage, archive, backup, ...Object.fromEntries(Object.keys(channels).map((area) => [area, () => channelPage(area)])) };
function render() {
  const navigation = document.getElementById("navigation");
  navigation.classList.toggle("open", state.menu);
  const menuToggle = document.querySelector(".menu-toggle");
  menuToggle.setAttribute("aria-expanded", String(state.menu));
  menuToggle.setAttribute("aria-label", state.menu ? "Menüyü kapat" : "Menüyü aç");
  document.querySelectorAll("[data-icon]").forEach((element) => { element.innerHTML = svg(element.dataset.icon); });
  navigation.innerHTML = Object.entries(pages).filter(([key]) => !readOnlyReport || !["entry", "backup"].includes(key)).map(([key, label]) => `<button type="button" class="nav-link side-link" data-view="${key}"${state.page === key ? ' aria-current="page"' : ""}>${label}</button>`).join("");
  document.title = `${pages[state.page]} · Günlük Yönetim`;
  const storedDays = Object.keys(reports).length;
  document.getElementById("top-status").textContent = readOnlyReport ? `${storedDays} kayıtlı gün · Salt okunur` : useReportFile ? (storedDays ? `Yerel dosya · ${storedDays} kayıtlı gün` : "Yerel dosya") : (storedDays ? `${storedDays} kayıtlı gün` : "Tarayıcı depolaması");
  if (openingReportFile) {
    root.innerHTML = '<p class="empty" role="status">Yerel rapor açılıyor…</p>';
    return;
  }
  root.innerHTML = (storageProblem ? `<div class="state-alert" role="alert">${esc(storageProblem)}</div>` : "") + renderPage[state.page]();
}
function toast(message) {
  const element = document.getElementById("toast");
  element.textContent = message;
  element.hidden = false;
  // Bildirim, açık pencerelerin arkasında kalmasın.
  if (element.showPopover) {
    element.popover = "manual";
    if (element.matches(":popover-open")) element.hidePopover();
    element.showPopover();
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (element.matches("[popover]:popover-open")) element.hidePopover();
    element.hidden = true;
  }, 4300);
}
function changeDate(date) {
  if (!onlyDate(date) || date < "1900-01-02" || date > "9998-12-30") return;
  state.date = date;
  state.error = "";
  render();
}
function go(page, destination) {
  if (!(page in renderPage)) return;
  if (readOnlyReport && ["entry", "backup"].includes(page)) return;
  state.page = page;
  state.menu = false;
  state.error = "";
  if (page === "report") {
    state.reportTab = "summary";
    state.reportEntity = "";
  }
  if (page !== "socialPlan" && state.planDay) {
    state.planDay = "";
    state.planEditId = "";
    state.planForm = null;
    syncPlannerDialog();
  }
  if (page === "socialPlan" && destination.planBrand) {
    state.planBrand = destination.planBrand;
  }
  if (destination.date && onlyDate(destination.date)) {
    state.date = destination.date;
    state.period = "day";
  }
  const requested = channelEntry(destination.area, destination.entity);
  state.scope = requested ? { area: destination.area, id: requested.id } : null;
  if (page === "entry") {
    state.legacy = destination.legacy === "yes";
    const available = requested ? channels[destination.area].groups : state.legacy ? rowKeys.filter((key) => groups[key].add) : teamSections;
    state.section = available.includes(destination.section) ? destination.section : available[0];
  }
  render();
  refreshReportFile();
  const target = destination.jump && document.getElementById(destination.jump);
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  } else {
    window.scrollTo(0, 0);
    root.focus({ preventScroll: true });
  }
}
function editRow(action, index) {
  const rows = getDraft()[state.section];
  if (action === "add") rows.push({ ...scopedEntry()?.fixed });
  else rows.splice(index, 1);
  state.dirty.add(state.date);
  render();
  if (action === "add") root.querySelector(`[data-row="${rows.length - 1}"][data-field]`)?.focus();
  else root.querySelector('[data-action="add"]')?.focus();
}
async function copyReport() {
  const text = textReport();
  try {
    await navigator.clipboard.writeText(text);
    toast("Rapor metni panoya kopyalandı.");
  } catch {
    const dialog = document.getElementById("copy-dialog");
    const field = document.getElementById("copy-text");
    field.value = text;
    dialog.showModal();
    field.focus();
    field.select();
  }
}
function exportBackup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, reports, socialPlans, socialGoals }, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `gunluk-yonetim-yedek-${dateKey()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Mevcut kayıtlar korunur; yalnızca eksik planlar, hedefler ve Story işaretleri eklenir.
function mergePlanning(current, incomingPlans, incomingGoals) {
  const plans = structuredClone(current.socialPlans);
  const goals = structuredClone(current.socialGoals);
  let planCount = 0;
  let goalCount = 0;
  const content = (item) => JSON.stringify([item.kind, item.title, item.body]);
  for (const [brand, byDate] of Object.entries(incomingPlans)) {
    const target = plans[brand] ||= {};
    const ids = new Set(Object.values(target).flat().map((item) => item.id));
    for (const [date, items] of Object.entries(byDate)) {
      const known = new Set((target[date] || []).map(content));
      const missing = items.filter((item) => !ids.has(item.id) && !known.has(content(item)));
      if (!missing.length) continue;
      target[date] = [...(target[date] || []), ...missing];
      planCount += missing.length;
    }
  }
  for (const [brand, entry] of Object.entries(incomingGoals)) {
    const before = goals[brand] || { owner: "", summary: "", items: [], storyDays: [] };
    const after = {
      owner: before.owner || entry.owner,
      summary: before.summary || entry.summary,
      items: before.items.length ? before.items : entry.items,
      storyDays: [...new Set([...before.storyDays, ...entry.storyDays])].sort()
    };
    if (JSON.stringify(after) === JSON.stringify(before)) continue;
    goals[brand] = after;
    goalCount++;
  }
  return { plans, goals, planCount, goalCount };
}
async function importBackup(supplement = false) {
  if (writingReport) return;
  const file = document.getElementById("backup-file")?.files?.[0];
  const pasted = normalize(document.getElementById("backup-data")?.value);
  if (!file && !pasted) {
    toast("JSON yedek dosyası seçin veya yedek metnini girin.");
    return;
  }
  writingReport = true;
  try {
    const data = JSON.parse(file ? await file.text() : pasted);
    if (data.version !== 1 || !data.reports) throw new Error("Geçersiz yedek");
    const incoming = sanitizeReports(data.reports);
    const latest = await reportSnapshot();
    const { reports: existing, revision } = latest;
    const planning = supplement
      ? { plans: latest.socialPlans, goals: latest.socialGoals, planCount: 0, goalCount: 0 }
      : mergePlanning(latest, sanitizeSocialPlans(data.socialPlans), sanitizeSocialGoals(data.socialGoals));
    const planningChanges = planning.planCount + planning.goalCount;
    const next = { ...existing };
    const updated = [];
    let changes = 0;
    for (const [date, report] of Object.entries(incoming)) {
      if (state.dirty.has(date)) continue;
      if (supplement) {
        const result = supplementReport(existing[date], report, date);
        if (!result) continue;
        next[date] = result.report;
        changes += result.changes;
      } else {
        if (existing[date]) continue;
        next[date] = report;
      }
      updated.push(date);
    }
    if (!updated.length && !planningChanges) {
      toast(supplement ? "Eklenecek yeni tarih veya boş alan bulunamadı." : "Yedekte eklenecek yeni kayıt bulunamadı.");
      return;
    }
    const nextRevision = await writeReports(next, revision, planning.plans, planning.goals);
    adoptSnapshot({ reports: next, socialPlans: planning.plans, socialGoals: planning.goals, revision: nextRevision });
    storageProblem = "";
    for (const date of updated) state.drafts.delete(date);
    render();
    toast(supplement ? `${updated.length} gün için ${changes} kayıt eklendi veya tamamlandı.` : `${updated.length} gün, ${planning.planCount} plan kaydı ve ${planning.goalCount} hesabın hedefleri eklendi. ${Object.keys(incoming).length - updated.length} gün atlandı.`);
  } catch {
    toast(useReportFile ? "Yedek okunamadı veya yerel dosyaya kaydedilemedi." : "Yedek okunamadı veya tarayıcıya kaydedilemedi.");
  } finally {
    writingReport = false;
  }
}

document.addEventListener("click", (event) => {
  if (openingReportFile) return;
  const button = event.target.closest("button");
  if (!button) {
    const cell = event.target.closest(".planner-cell[data-cell-date]");
    if (cell && state.page === "socialPlan") openPlannerDay(cell.dataset.cellDate);
    return;
  }
  if (button.dataset.planAction && handlePlannerAction(button)) return;
  const { view, section, action, row, shift, reportTab } = button.dataset;
  if (view) return go(view, button.dataset);
  if (reportTab) return changeReportTab(reportTab);
  if (section && section in groups && state.page === "entry") {
    state.section = section;
    state.error = "";
    render();
    root.querySelector(`[data-section="${section}"]`)?.focus();
    return;
  }
  switch (action) {
    case "menu":
      state.menu = !state.menu;
      render();
      if (state.menu) document.querySelector(".side-link")?.focus();
      break;
    case "date-step":
      stepDate(Number(shift));
      root.querySelector(`[data-shift="${shift}"]`)?.focus();
      break;
    case "today": changeDate(today); break;
    case "period": changePeriod(button.dataset.period); break;
    case "hide-demo":
      state.hideDemo = true;
      try { localStorage.setItem(demoKey, "1"); } catch {
        // Keep the preference for this session.
      }
      render();
      break;
    case "add": editRow("add"); break;
    case "remove": editRow("remove", Number(row)); break;
    case "save": saveReport(); break;
    case "copy-report": copyReport(); break;
    case "print": window.print(); break;
    case "export": exportBackup(); break;
    case "import": importBackup(); break;
    case "supplement": importBackup(true); break;
  }
});
root.addEventListener("input", (event) => {
  if (state.page === "socialPlan" && state.planGoalsEditing) {
    if (!state.planGoalsDraft) state.planGoalsDraft = { owner: "", summary: "", items: [] };
    if (event.target.dataset.goalOwner) {
      state.planGoalsDraft.owner = event.target.value;
      return;
    }
    if (event.target.dataset.goalSummary) {
      state.planGoalsDraft.summary = event.target.value;
      return;
    }
    const gField = event.target.dataset.goalField;
    const gIdx = Number(event.target.dataset.goalIdx);
    if (gField && Number.isInteger(gIdx) && state.planGoalsDraft.items[gIdx]) {
      state.planGoalsDraft.items[gIdx][gField] = event.target.value;
      return;
    }
  }
  const { field, row } = event.target.dataset;
  if (state.page !== "entry" || !field) return;
  const draft = getDraft();
  let current = state.section === "summary" ? draft.summary : draft[state.section][Number(row)];
  if (Number(row) < 0) {
    const entry = scopedEntry();
    current = draft[state.section].find((item) => belongsTo(item, entry));
    if (!current) {
      current = { ...entry.fixed };
      draft[state.section].push(current);
    }
  }
  if (!current) return;
  current[field] = event.target.value;
  state.dirty.add(state.date);
  const badge = document.getElementById(`tab-count-${state.section}`);
  if (badge) badge.textContent = rowCount(draft, state.section) || "";
  updateSavedLabel();
});
root.addEventListener("change", (event) => {
  if (state.page === "socialPlan" && state.planGoalsEditing && event.target.dataset.goalField) {
    const gIdx = Number(event.target.dataset.goalIdx);
    if (state.planGoalsDraft?.items?.[gIdx]) {
      state.planGoalsDraft.items[gIdx][event.target.dataset.goalField] = event.target.value;
      return;
    }
  }
  const { id, value } = event.target;
  if (id === "report-date") changeDate(value);
  if (id === "report-month" && onlyDate(`${value}-01`)) changeDate([`${value}-${state.date.slice(8)}`, monthBounds(`${value}-01`)[1]].sort()[0]);
  if (["range-from", "range-to"].includes(id) && onlyDate(value)) {
    state.range = changeRange(id.slice(6), value, currentBounds());
    render();
    document.getElementById(id)?.focus();
  }
  if (id === "planner-month-input" && /^\d{4}-\d{2}$/.test(value)) {
    state.planMonth = value;
    render();
  }
  if (id === "planner-date-input" && onlyDate(value)) {
    state.planDate = value;
    render();
  }
  if (["planner-from", "planner-to"].includes(id) && onlyDate(value)) {
    changePlanRange(id.slice(8), value);
    document.getElementById(id)?.focus();
  }
  if (event.target.id === "report-entity") {
    state.reportEntity = event.target.value;
    render();
    document.getElementById("report-entity")?.focus();
  }
});
const plannerDialogEl = document.getElementById("planner-dialog");
const lightboxDialogEl = document.getElementById("lightbox-dialog");
plannerDialogEl?.addEventListener("input", (event) => {
  const field = event.target.dataset.planField;
  if (!field) return;
  if (!state.planForm) state.planForm = defaultPlanForm();
  state.planForm[field] = event.target.value;
});
plannerDialogEl?.addEventListener("change", (event) => {
  if (event.target.id === "plan-image-file") {
    handlePlannerFiles(event.target.files);
    event.target.value = "";
    return;
  }
  const platform = event.target.dataset.planPlatform;
  if (platform) {
    if (!state.planForm) state.planForm = defaultPlanForm();
    const set = new Set(state.planForm.platforms || []);
    if (event.target.checked) set.add(platform);
    else set.delete(platform);
    state.planForm.platforms = [...set];
    event.target.closest(".planner-check-pill")?.classList.toggle("checked", event.target.checked);
  }
});
plannerDialogEl?.addEventListener("paste", (event) => {
  const files = [...(event.clipboardData?.items || [])].filter((item) => item.kind === "file" && item.type.startsWith("image/")).map((item) => item.getAsFile()).filter(Boolean);
  if (files.length) {
    event.preventDefault();
    handlePlannerFiles(files);
  }
});
plannerDialogEl?.addEventListener("close", () => {
  if (state.planDay) {
    state.planDay = "";
    state.planEditId = "";
    state.planForm = null;
  }
});
plannerDialogEl?.addEventListener("click", (event) => {
  if (event.target === plannerDialogEl) {
    state.planDay = "";
    state.planEditId = "";
    state.planForm = null;
    syncPlannerDialog();
  }
});
lightboxDialogEl?.addEventListener("close", () => { state.planLightbox = ""; });
lightboxDialogEl?.addEventListener("click", (event) => {
  if (event.target === lightboxDialogEl) {
    state.planLightbox = "";
    syncLightboxDialog();
  }
});
root.addEventListener("keydown", (event) => {
  const current = event.target.dataset.reportTab;
  const tabs = Object.keys(reportTabs);
  if (!current || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const index = tabs.indexOf(current);
  const target = { Home: 0, End: tabs.length - 1, ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length };
  changeReportTab(tabs[target[event.key]]);
});
window.addEventListener("beforeunload", (event) => {
  if (!state.dirty.size) return;
  event.preventDefault();
  event.returnValue = "";
});
window.addEventListener("storage", (event) => {
  if (readOnlyReport || useReportFile || event.key !== storageKey) return;
  try {
    reports = readReports();
    for (const date of state.drafts.keys()) {
      if (!state.dirty.has(date)) state.drafts.delete(date);
    }
    if (state.page !== "entry" || !state.dirty.has(state.date)) render();
  } catch {
    // Leave the last readable reports visible.
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !state.menu) return;
  state.menu = false;
  render();
  document.querySelector(".menu-toggle")?.focus();
});
window.addEventListener("focus", refreshReportFile);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshReportFile(); });
render();
if (useReportFile) openReportFile();
