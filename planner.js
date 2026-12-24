"use strict";

function plannerBrandName(brandId) {
  return socialNames.find((name) => channelKey(name) === brandId) || socialNames[0];
}

function plannerMonthTitle(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { ...zones, month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, 15, 12)));
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 15, 12));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Takvim her zaman pazartesiden pazara tam haftalar gösterir.
function calendarDates([from, to]) {
  const start = periodBounds("week", from)[0];
  return Array.from({ length: periodLength([start, periodBounds("week", to)[1]]) }, (_, index) => dayOffset(start, index));
}

const planViews = { week: "Haftalık", month: "Aylık", range: "Tarih aralığı" };
const planRangeLimit = 92;
function planBounds() {
  return state.planView === "month" ? monthBounds(`${state.planMonth || today.slice(0, 7)}-01`) : periodBounds(state.planView, state.planDate, state.planRange);
}
function changePlanView(view) {
  if (!Object.hasOwn(planViews, view) || view === state.planView) return;
  const [from, to] = planBounds();
  if (view === "range") state.planRange = [from, to];
  else if (view === "month") state.planMonth = from.slice(0, 7);
  else state.planDate = today >= from && today <= to ? today : from;
  state.planView = view;
  render();
}
function changePlanRange(edge, value) {
  let [from, to] = changeRange(edge, value, planBounds());
  if (periodLength([from, to]) > planRangeLimit) {
    if (edge === "from") to = dayOffset(from, planRangeLimit - 1);
    else from = dayOffset(to, 1 - planRangeLimit);
    toast("Takvim en çok 3 ay gösterir, aralık kısaltıldı.");
  }
  state.planRange = [from, to];
  render();
}
function stepPlan(shift) {
  if (state.planView === "month") state.planMonth = shiftMonth(state.planMonth || today.slice(0, 7), shift);
  else if (state.planView === "week") state.planDate = dayOffset(state.planDate, 7 * shift);
  else state.planRange = moveRange(planBounds(), shift);
  render();
}

function reportForCalendarDate(date) {
  const direct = reports[date];
  if (direct && (!direct.dataDate || direct.dataDate === date)) return direct;
  for (const [key, rep] of Object.entries(reports)) {
    if (rep && (rep.dataDate || key) === date) return rep;
  }
  return null;
}

function socialStatsForBrandDate(brandId, date) {
  const rep = reportForCalendarDate(date);
  if (!rep) return { hasAny: false, instagram: null, facebook: null, other: [] };
  const rows = groupRows(rep, "social").filter((row) => channelKey(row.account) === brandId || (!row.account && channelKey(row.company) === brandId));
  if (!rows.length) return { hasAny: false, instagram: null, facebook: null, other: [] };
  const igRows = rows.filter((r) => r.platform === "Instagram" || (!r.platform && isSet(r.reach)));
  const fbRows = rows.filter((r) => r.platform === "Facebook");
  const other = rows.filter((r) => r.platform && r.platform !== "Instagram" && r.platform !== "Facebook");
  const ig = igRows.length ? {
    reach: total(igRows, "reach"),
    engagement: total(igRows, "engagement"),
    note: igRows.map((r) => r.note).filter(Boolean).join(" · ")
  } : null;
  const fb = fbRows.length ? {
    viewers: total(fbRows, "viewers"),
    reach: total(fbRows, "reach"),
    engagement: total(fbRows, "engagement"),
    note: fbRows.map((r) => r.note).filter(Boolean).join(" · ")
  } : null;
  const hasAny = Boolean(
    (ig && (ig.reach !== null || ig.engagement !== null || ig.note)) ||
    (fb && (fb.viewers !== null || fb.reach !== null || fb.engagement !== null || fb.note)) ||
    other.length
  );
  return { hasAny, instagram: ig, facebook: fb, other };
}

function planItemsFor(brandId, date) {
  return socialPlans[brandId]?.[date] || [];
}

function countBrandItems(brandId, [from, to]) {
  const byDate = socialPlans[brandId] || {};
  let totalItems = 0;
  for (const [date, items] of Object.entries(byDate)) {
    if (date >= from && date <= to) totalItems += items.length;
  }
  return totalItems;
}

function planSummaryForBrand(brandId, [from, to]) {
  const byDate = socialPlans[brandId] || {};
  let publishTotal = 0;
  let publishedDone = 0;
  let prepTotal = 0;
  let prepDone = 0;
  let specialTotal = 0;
  for (const [date, items] of Object.entries(byDate)) {
    if (date < from || date > to) continue;
    for (const item of items) {
      if (item.kind === "prep") {
        prepTotal++;
        if (item.status === "Hazır" || item.status === "Paylaşıldı") prepDone++;
      } else if (item.kind === "special") {
        specialTotal++;
      } else {
        publishTotal++;
        if (item.status === "Paylaşıldı") publishedDone++;
      }
    }
  }
  const dayCount = periodLength([from, to]);
  let igReach = 0;
  let hasIgReach = false;
  let fbViewers = 0;
  let hasFbViewers = false;
  let totalEng = 0;
  let hasEng = false;
  let statDays = 0;
  for (let day = 0; day < dayCount; day++) {
    const st = socialStatsForBrandDate(brandId, dayOffset(from, day));
    if (!st.hasAny) continue;
    statDays++;
    if (st.instagram?.reach !== null && st.instagram?.reach !== undefined) { igReach += st.instagram.reach; hasIgReach = true; }
    if (st.instagram?.engagement !== null && st.instagram?.engagement !== undefined) { totalEng += st.instagram.engagement; hasEng = true; }
    if (st.facebook?.viewers !== null && st.facebook?.viewers !== undefined) { fbViewers += st.facebook.viewers; hasFbViewers = true; }
    if (st.facebook?.engagement !== null && st.facebook?.engagement !== undefined) { totalEng += st.facebook.engagement; hasEng = true; }
  }
  const storyDays = (socialGoals[brandId]?.storyDays || []).filter((date) => date >= from && date <= to);
  return {
    publishTotal,
    publishedDone,
    prepTotal,
    prepDone,
    specialTotal,
    storyDone: storyDays.length,
    dayCount,
    igReach: hasIgReach ? igReach : null,
    fbViewers: hasFbViewers ? fbViewers : null,
    totalEng: hasEng ? totalEng : null,
    statDays
  };
}

function defaultPlanForm(kind = "publish") {
  return {
    kind,
    title: "",
    body: "",
    format: kind === "publish" ? "Reels" : "",
    status: "Planlandı",
    platforms: ["Instagram"],
    images: []
  };
}

function plannerInfographic(brandId, bounds) {
  const s = planSummaryForBrand(brandId, bounds);
  const owner = { week: "Haftanın", month: "Ayın", range: "Dönemin" }[state.planView];
  return `<section class="ad-infographic planner-infographic" aria-label="Sosyal medya özeti">
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("calendar")}</span>
        <span class="ad-info-kicker">${owner} Paylaşımları</span>
      </div>
      <div class="ad-info-value">${esc(count(s.publishTotal))}</div>
      <p class="ad-info-phrase">${s.publishTotal ? `${esc(count(s.publishedDone))} paylaşıldı · ${esc(count(s.publishTotal - s.publishedDone))} planlı` : "Henüz paylaşım planlanmadı"}${s.specialTotal ? ` · ${esc(count(s.specialTotal))} özel gün` : ""} · Story ${esc(count(s.storyDone))}/${esc(count(s.dayCount))}</p>
    </div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("list")}</span>
        <span class="ad-info-kicker">Hazırlık Görevleri</span>
      </div>
      <div class="ad-info-value">${esc(count(s.prepTotal))}</div>
      <p class="ad-info-phrase">${s.prepTotal ? `${esc(count(s.prepDone))} hazır · ${esc(count(s.prepTotal - s.prepDone))} devam ediyor` : "Henüz hazırlık kaydı yok"}</p>
    </div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("signal")}</span>
        <span class="ad-info-kicker">Instagram Erişimi</span>
      </div>
      <div class="ad-info-value">${esc(count(s.igReach))}</div>
      <p class="ad-info-phrase">${s.statDays ? `${esc(count(s.statDays))} günlük istatistik işlendi` : `${{ week: "Bu hafta", month: "Bu ay", range: "Bu dönemde" }[state.planView]} istatistik verisi yok`}</p>
    </div>
    <div class="ad-info-step">
      <div class="ad-info-top">
        <span class="ad-info-icon">${icon("users")}</span>
        <span class="ad-info-kicker">Etkileşim &amp; Facebook</span>
      </div>
      <div class="ad-info-value">${esc(count(s.totalEng))}</div>
      <p class="ad-info-phrase">${s.fbViewers !== null ? `Facebook görüntüleyen: ${esc(count(s.fbViewers))}` : "Facebook verisi bekleniyor"}</p>
    </div>
  </section>`;
}

function plannerBrandSelector(activeBrandId, bounds) {
  const pills = socialNames.map((name) => {
    const id = channelKey(name);
    const active = id === activeBrandId;
    const logo = brandLogos[companyKey(name)];
    const itemCount = countBrandItems(id, bounds);
    const brandOwner = socialGoals[id]?.owner || "";
    const shortOwner = brandOwner && !/henüz açılmadı/i.test(brandOwner) ? brandOwner.replace(/\s*\([^)]*\)/g, "") : "";
    return `<button type="button" class="planner-brand-pill${active ? " active" : ""}${/henüz açılmadı/i.test(brandOwner) ? " is-pending" : ""}" data-plan-action="select-brand" data-plan-brand="${esc(id)}" aria-pressed="${active}" title="${esc(brandOwner ? `${name} · ${brandOwner}` : name)}">
      ${logo ? `<img class="planner-brand-logo" src="logos/${logo}" alt="">` : ""}
      <span class="planner-brand-text"><span class="planner-brand-name">${esc(name)}</span>${shortOwner ? `<span class="planner-brand-owner">${esc(shortOwner)}</span>` : /henüz açılmadı/i.test(brandOwner) ? `<span class="planner-brand-owner">Henüz açılmadı</span>` : ""}</span>
      ${itemCount ? `<span class="planner-brand-count">${itemCount}</span>` : ""}
    </button>`;
  }).join("");
  return `<div class="planner-brand-bar" role="group" aria-label="Marka seçici">${pills}</div>`;
}

function renderCalendarCard(item, date) {
  const kind = ["publish", "prep", "special"].includes(item.kind) ? item.kind : "publish";
  const isPrep = kind === "prep";
  const isSpecial = kind === "special";
  const isDone = item.status === "Paylaşıldı" || (isPrep && item.status === "Hazır");
  const badgeLabel = isSpecial ? "Özel Gün" : isPrep ? "Hazırlık" : "Paylaşım";
  const cleanTitle = isSpecial ? (item.title || "").replace(/^Özel Gün\s*·\s*/i, "") : (item.title || "");
  const imgs = item.images || [];
  const thumbs = imgs.length ? `<div class="plan-card-thumbs${imgs.length > 1 ? " multi" : ""}">${imgs.slice(0, 2).map((src, i) => `
    <span class="plan-card-thumb-wrap">
      <img class="plan-card-thumb" src="${esc(src)}" alt="" loading="lazy">
      ${i === 1 && imgs.length > 2 ? `<span class="plan-card-more">+${imgs.length - 2}</span>` : ""}
    </span>`).join("")}</div>` : "";
  return `<button type="button" class="plan-card is-${kind}${isDone ? " is-done" : ""}" data-plan-action="open-day" data-plan-date="${date}" data-plan-item-id="${esc(item.id)}">
    <div class="plan-card-head">
      <span class="plan-kind-pill ${kind}">${badgeLabel}</span>
      ${!isSpecial && item.format ? `<span class="plan-format-pill">${esc(item.format)}</span>` : ""}
      <span class="plan-status-pill ${statusColor(item.status)}">${esc(item.status)}</span>
    </div>
    ${cleanTitle ? `<strong class="plan-card-title">${esc(cleanTitle)}</strong>` : ""}
    ${item.body ? `<p class="plan-card-body">${esc(item.body)}</p>` : ""}
    ${thumbs}
  </button>`;
}

function renderDayStatsStrip(stats) {
  if (!stats.hasAny) return "";
  const lines = [];
  if (stats.instagram && (stats.instagram.reach !== null || stats.instagram.engagement !== null)) {
    lines.push(`<div class="plan-stat-line"><span class="plan-net-badge ig">IG</span><span>${stats.instagram.reach !== null ? `${count(stats.instagram.reach)} erişim` : "—"}${stats.instagram.engagement !== null ? ` · ${count(stats.instagram.engagement)} etk.` : ""}</span></div>`);
  }
  if (stats.facebook && (stats.facebook.viewers !== null || stats.facebook.reach !== null || stats.facebook.engagement !== null)) {
    const mainVal = stats.facebook.viewers !== null ? `${count(stats.facebook.viewers)} grnt.` : stats.facebook.reach !== null ? `${count(stats.facebook.reach)} erişim` : "—";
    lines.push(`<div class="plan-stat-line"><span class="plan-net-badge fb">FB</span><span>${mainVal}${stats.facebook.engagement !== null ? ` · ${count(stats.facebook.engagement)} etk.` : ""}</span></div>`);
  }
  if (!lines.length) return "";
  return `<div class="plan-day-stats" title="Günün sosyal medya istatistikleri">${lines.join("")}</div>`;
}

function plannerGoalsSection(brandId, brandName) {
  const goalData = socialGoals[brandId] || { owner: "", summary: "", items: [] };
  const isEditing = Boolean(state.planGoalsEditing);
  if (isEditing) {
    const draft = state.planGoalsDraft || structuredClone(goalData);
    const rows = (draft.items || []).map((item, idx) => `<div class="planner-goal-edit-row">
      <input class="form-control" type="text" data-goal-field="cadence" data-goal-idx="${idx}" placeholder="Örn. Haftada 1 / Ayda 4" value="${esc(item.cadence || "")}">
      <select class="form-select" data-goal-field="tone" data-goal-idx="${idx}">
        <option value="weekly"${item.tone === "weekly" ? " selected" : ""}>Haftalık</option>
        <option value="monthly"${item.tone === "monthly" ? " selected" : ""}>Aylık</option>
        <option value="campaign"${item.tone === "campaign" ? " selected" : ""}>Kampanya</option>
        <option value="always"${item.tone === "always" ? " selected" : ""}>Sürekli</option>
      </select>
      <input class="form-control" type="text" data-goal-field="title" data-goal-idx="${idx}" placeholder="Hedef başlığı (örn. Doktor Blog Videosu)" value="${esc(item.title || "")}">
      <input class="form-control" type="text" data-goal-field="detail" data-goal-idx="${idx}" placeholder="Kısa açıklama" value="${esc(item.detail || "")}">
      <button type="button" class="btn icon-button danger" data-plan-action="remove-goal-row" data-goal-idx="${idx}" aria-label="Satırı sil" title="Sil">${icon("trash")}</button>
    </div>`).join("");
    return `<section class="planner-goals-card is-editing" aria-label="${esc(brandName)} aylık hedefler düzenleme">
      <div class="planner-goals-head">
        <div class="planner-goals-title">
          <span class="planner-goals-badge">Aylık Hedefler &amp; Öne Çıkanlar</span>
          <h2>${esc(brandName)} · Hedef Planını Düzenle</h2>
        </div>
        <div class="inline-actions">
          <button type="button" class="btn button secondary" data-plan-action="add-goal-row">${icon("plus")}Hedef Ekle</button>
          <button type="button" class="btn button plain" data-plan-action="cancel-goals">İptal</button>
          <button type="button" class="btn button primary" data-plan-action="save-goals">${icon("save")}Kaydet</button>
        </div>
      </div>
      <div class="planner-goals-editor">
        <label class="field" for="planner-goal-owner">
          <span class="field-label">Sorumlu ekip üyesi</span>
          <input class="form-control" id="planner-goal-owner" data-goal-owner="yes" type="text" maxlength="120" placeholder="Örn. Melih Delal" value="${esc(draft.owner || "")}">
        </label>
        <label class="field" for="planner-goal-summary">
          <span class="field-label">Özet strateji / genel not</span>
          <textarea class="form-control" id="planner-goal-summary" data-goal-summary="yes" rows="2" maxlength="600" placeholder="Bu hesap için aylık ana odak ve genel hedef açıklaması…">${esc(draft.summary || "")}</textarea>
        </label>
        <div class="planner-goal-edit-list">${rows || '<p class="planner-modal-empty">Henüz hedef satırı yok. “Hedef Ekle” ile ekleyin.</p>'}</div>
      </div>
    </section>`;
  }

  const isPendingAccount = /henüz açılmadı/i.test(goalData.owner || "");
  const ownerBadge = goalData.owner
    ? `<span class="planner-owner-pill${isPendingAccount ? " is-pending" : ""}"><span class="ad-owner-kicker">${isPendingAccount ? "Durum" : "Sorumlu"}</span>${esc(goalData.owner)}</span>`
    : "";

  const itemsHtml = goalData.items.length
    ? `<div class="planner-goal-grid">${goalData.items.map((item) => `<div class="planner-goal-item tone-${esc(item.tone || "weekly")}">
        ${item.cadence ? `<span class="planner-goal-cadence ${esc(item.tone || "weekly")}">${esc(item.cadence)}</span>` : ""}
        <div class="planner-goal-copy">
          <strong>${esc(item.title)}</strong>
          ${item.detail ? `<p>${esc(item.detail)}</p>` : ""}
        </div>
      </div>`).join("")}</div>`
    : `<p class="planner-goals-empty">Bu hesap için aylık içerik hedefleri henüz tanımlanmadı. <strong>Hedefleri Düzenle</strong> butonundan veya sohbet üzerinden bu hesabın aylık plan hedeflerini ekleyebilirsiniz.</p>`;

  return `<section class="planner-goals-card" aria-label="${esc(brandName)} aylık hedefler ve öne çıkanlar">
    <div class="planner-goals-head">
      <div class="planner-goals-title">
        <div class="planner-goals-title-row">
          <span class="planner-goals-badge">Öne Çıkanlar · Aylık Hedefler</span>
          ${ownerBadge}
        </div>
        <h2>${esc(brandName)} için bu ay hedeflenenler</h2>
      </div>
      <button type="button" class="btn button secondary btn-sm" data-plan-action="edit-goals">Hedefleri Düzenle</button>
    </div>
    ${goalData.summary ? `<p class="planner-goals-summary">${esc(goalData.summary)}</p>` : ""}
    ${itemsHtml}
  </section>`;
}

function socialPlanPage() {
  const brandId = state.planBrand || channelKey(socialNames[0]);
  const brandName = plannerBrandName(brandId);
  const bounds = planBounds();
  const view = state.planView;
  const filter = state.planFilter || "all";
  const dates = calendarDates(bounds);
  const weekdays = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

  const cells = dates.map((cellDate) => {
    const inView = cellDate >= bounds[0] && cellDate <= bounds[1];
    const isToday = cellDate === today;
    const isPast = cellDate < today;
    const dayNum = Number(cellDate.slice(8, 10));
    const allItems = planItemsFor(brandId, cellDate);
    const kindOrder = { special: 0, publish: 1, prep: 2 };
    const visibleItems = allItems
      .filter((item) => filter === "all" || item.kind === filter)
      .sort((a, b) => (kindOrder[a.kind] ?? 1) - (kindOrder[b.kind] ?? 1));
    const stats = socialStatsForBrandDate(brandId, cellDate);
    const classes = [
      "planner-cell",
      !inView ? "is-outside" : "",
      isToday ? "is-today" : "",
      isPast ? "is-past" : "is-future",
      stats.hasAny ? "has-stats" : ""
    ].filter(Boolean).join(" ");

    const storySet = new Set(socialGoals[brandId]?.storyDays || []);
    const storyDone = storySet.has(cellDate);
    return `<div class="${classes}" data-cell-date="${cellDate}">
      <div class="planner-cell-head">
        <button type="button" class="planner-day-trigger" data-plan-action="open-day" data-plan-date="${cellDate}">
          <span class="planner-day-num">${dayNum}${!inView || view !== "month" ? `<small>${esc(shortDate(cellDate).split(" ")[1] || "")}</small>` : ""}</span>
          ${isToday ? '<span class="planner-today-tag">Bugün</span>' : ""}
        </button>
        <div class="planner-cell-tools">
          <button type="button" class="planner-story-pill${storyDone ? " done" : ""}" data-plan-action="toggle-story" data-plan-date="${cellDate}" aria-pressed="${storyDone}" title="${storyDone ? "Günlük Story paylaşıldı (geri almak için tıkla)" : "Günlük zorunlu Story (paylaşıldı işaretlemek için tıkla)"}">${storyDone ? "Story ✓" : "Story"}</button>
          <button type="button" class="planner-day-add" data-plan-action="open-day" data-plan-date="${cellDate}" title="${esc(shortDate(cellDate))} için içerik veya hazırlık ekle" aria-label="${esc(shortDate(cellDate))} için ekle">+</button>
        </div>
      </div>
      <div class="planner-cell-body">
        ${visibleItems.map((item) => renderCalendarCard(item, cellDate)).join("")}
      </div>
      ${renderDayStatsStrip(stats)}
    </div>`;
  }).join("");

  const filterButtons = [
    ["all", "Tümü"],
    ["publish", "Aksiyon / Paylaşım"],
    ["prep", "Planlama / Hazırlık"],
    ["special", "Özel Günler"]
  ].map(([key, label]) => `<button type="button" class="planner-filter-btn${filter === key ? " active" : ""}" data-plan-action="set-filter" data-plan-filter="${key}" aria-pressed="${filter === key}">${label}</button>`).join("");

  const title = view === "month" ? plannerMonthTitle(bounds[0].slice(0, 7)) : periodLabel(bounds);
  const stepName = { week: "hafta", month: "ay", range: "aralık" }[view];
  const field = view === "month"
    ? `<label class="visually-hidden" for="planner-month-input">Ay seçin</label><input class="form-control planner-month-input" id="planner-month-input" type="month" value="${esc(bounds[0].slice(0, 7))}">`
    : view === "week" ? dateField("planner-date-input", "Haftanın bir günü", state.planDate) : rangeFields("planner", bounds);
  const backToday = view !== "range" && (today < bounds[0] || today > bounds[1]) ? button(view === "week" ? "Bu Hafta" : "Bu Ay", { style: "plain", data: 'data-plan-action="plan-today"' }) : "";
  return head("Sosyal Medya Planı", "Paylaşım ve hazırlık takvimi · Geçmiş gün istatistikleri otomatik çekilir",
    button("Sosyal Medya İstatistikleri", { i: "signal", data: `data-view="socialReport" data-area="socialReport" data-entity="${esc(brandId)}"` }))
    + plannerBrandSelector(brandId, bounds)
    + plannerInfographic(brandId, bounds)
    + plannerGoalsSection(brandId, brandName)
    + `<div class="planner-toolbar">
        <div class="planner-toolbar-left">
          <div class="planner-active-brand">${brandLogoOnly(brandName)}<div class="planner-active-meta"><span class="planner-active-sub">${esc(brandName)}</span>${socialGoals[brandId]?.owner ? `<span class="planner-active-owner">${esc(socialGoals[brandId].owner)}</span>` : ""}</div></div>
          <div class="planner-month-nav">
            ${iconButton(`Önceki ${stepName}`, "left", 'data-plan-action="plan-step" data-shift="-1"')}
            <strong class="planner-month-label">${esc(title)}</strong>
            ${iconButton(`Sonraki ${stepName}`, "right", 'data-plan-action="plan-step" data-shift="1"')}
            ${field}
            ${backToday}
          </div>
        </div>
        <div class="planner-toolbar-right">
          ${periodSwitch(view, (key) => `data-plan-action="set-view" data-plan-view="${key}"`, planViews)}
          <div class="planner-filter-group" role="group" aria-label="İçerik filtresi">${filterButtons}</div>
        </div>
      </div>`
    + `<div class="planner-legend">
        <span class="planner-legend-item"><i class="dot publish"></i>Aksiyon / Paylaşım (harekete geçiş)</span>
        <span class="planner-legend-item"><i class="dot prep"></i>Planlama / Hazırlık (çekim, kurgu, tasarım)</span>
        <span class="planner-legend-item"><i class="dot special"></i>Özel Gün (hatırlatıcı &amp; bilgilendirici)</span>
        <span class="planner-legend-item"><i class="dot story"></i>Günlük Zorunlu Story (tıklayarak ✓ işaretle)</span>
        <span class="planner-legend-item"><i class="dot stats"></i>Geçmiş Gün İstatistikleri</span>
      </div>`
    + `<section class="planner-calendar-wrap" aria-label="${esc(brandName)} ${esc(title)} takvimi">
        <div class="planner-weekdays">${weekdays.map((day) => `<div>${day}</div>`).join("")}</div>
        <div class="planner-grid">${cells}</div>
      </section>`;
}

function renderDayModalContent() {
  const date = state.planDay;
  if (!date) return "";
  const brandId = state.planBrand || channelKey(socialNames[0]);
  const brandName = plannerBrandName(brandId);
  const items = planItemsFor(brandId, date);
  const specialItems = items.filter((item) => item.kind === "special");
  const publishItems = items.filter((item) => item.kind === "publish" || !["prep", "special"].includes(item.kind));
  const prepItems = items.filter((item) => item.kind === "prep");
  const stats = socialStatsForBrandDate(brandId, date);
  const form = state.planForm || defaultPlanForm("publish");
  const isEditing = Boolean(state.planEditId);
  const dayTense = date < today ? "Geçmiş gün" : date === today ? "Bugün" : "Gelecek plan";
  const tenseTone = date === today ? "amber" : date < today ? "neutral" : "green";

  const statsBox = stats.hasAny ? `<section class="planner-modal-stats">
    <div class="planner-modal-stats-head">
      <h3>Günün Sosyal Medya İstatistikleri</h3>
      <button type="button" class="btn button plain" data-plan-action="goto-stats-entry" data-plan-date="${date}">İstatistikleri düzenle</button>
    </div>
    <div class="planner-modal-stats-grid">
      ${stats.instagram ? `<div class="planner-stat-card">
        <div class="planner-stat-card-top"><span class="plan-net-badge ig">Instagram</span><strong>${count(stats.instagram.reach)} erişim · ${count(stats.instagram.engagement)} etkileşim</strong></div>
        ${stats.instagram.note ? `<p>${esc(stats.instagram.note)}</p>` : ""}
      </div>` : ""}
      ${stats.facebook ? `<div class="planner-stat-card">
        <div class="planner-stat-card-top"><span class="plan-net-badge fb">Facebook</span><strong>${count(stats.facebook.viewers ?? stats.facebook.reach)} görüntüleyen · ${count(stats.facebook.engagement)} etkileşim</strong></div>
        ${stats.facebook.note ? `<p>${esc(stats.facebook.note)}</p>` : ""}
      </div>` : ""}
    </div>
  </section>` : "";

  const renderItemList = (list, heading, kindClass, emptyText) => `<section class="planner-modal-group">
    <h3 class="planner-modal-group-title ${kindClass}">${esc(heading)} <span>(${list.length})</span></h3>
    ${list.length ? `<div class="planner-modal-items">${list.map((item) => `<article class="planner-modal-item ${kindClass}${state.planEditId === item.id ? " is-editing" : ""}">
      <div class="planner-modal-item-top">
        <div class="planner-modal-item-badges">
          ${item.format ? `<span class="plan-format-pill">${esc(item.format)}</span>` : ""}
          ${(item.platforms || []).map((p) => `<span class="planner-plat-chip">${esc(p)}</span>`).join("")}
          <span class="plan-status-pill ${statusColor(item.status)}">${esc(item.status)}</span>
        </div>
        <div class="planner-modal-item-actions">
          ${item.kind !== "prep" && item.status !== "Paylaşıldı" ? `<button type="button" class="btn button secondary btn-sm" data-plan-action="mark-done" data-plan-item-id="${esc(item.id)}">Paylaşıldı</button>` : ""}
          ${item.kind === "prep" && item.status !== "Hazır" ? `<button type="button" class="btn button secondary btn-sm" data-plan-action="mark-done" data-plan-item-id="${esc(item.id)}">Hazır</button>` : ""}
          <button type="button" class="btn button plain btn-sm" data-plan-action="edit-item" data-plan-item-id="${esc(item.id)}">Düzenle</button>
          <button type="button" class="btn icon-button danger" data-plan-action="delete-item" data-plan-item-id="${esc(item.id)}" aria-label="Kaydı sil" title="Sil">${icon("trash")}</button>
        </div>
      </div>
      ${item.title ? `<h4>${esc(item.title)}</h4>` : ""}
      ${item.body ? `<p class="planner-modal-item-body">${esc(item.body)}</p>` : ""}
      ${(item.images || []).length ? `<div class="planner-modal-gallery">${item.images.map((src) => `<button type="button" class="planner-gallery-thumb" data-plan-action="zoom-image" data-image-src="${esc(src)}" title="Büyüt"><img src="${esc(src)}" alt=""></button>`).join("")}</div>` : ""}
    </article>`).join("")}</div>` : `<p class="planner-modal-empty">${esc(emptyText)}</p>`}
  </section>`;

  const formImages = (form.images || []).map((src, index) => `<div class="planner-upload-preview">
    <img src="${esc(src)}" alt="">
    <button type="button" class="planner-upload-remove" data-plan-action="remove-form-image" data-image-index="${index}" aria-label="Görseli kaldır" title="Görseli kaldır">×</button>
  </div>`).join("");

  const platformChecks = socialPlanPlatforms.map((platform) => {
    const checked = (form.platforms || []).includes(platform);
    return `<label class="planner-check-pill${checked ? " checked" : ""}"><input type="checkbox" data-plan-platform="${esc(platform)}" ${checked ? "checked" : ""}><span>${esc(platform)}</span></label>`;
  }).join("");

  return `<div class="planner-modal-head">
      <div class="planner-modal-title-wrap">
        <div class="planner-modal-brand-row">${brandTitle(brandName)} ${tag(dayTense, tenseTone)}</div>
        <h2 id="planner-dialog-title">${esc(longDate(date))}</h2>
      </div>
      <button type="button" class="btn icon-button" data-plan-action="close-day" aria-label="Kapat" title="Kapat">✕</button>
    </div>
    <div class="planner-modal-scroll">
      ${statsBox}
      ${specialItems.length ? renderItemList(specialItems, "Özel Günler (Hatırlatıcı & Bilgilendirici)", "special", "") : ""}
      <div class="planner-modal-columns">
        ${renderItemList(publishItems, date < today ? "Aksiyon / Paylaşılanlar" : "Aksiyon / Paylaşılacaklar", "publish", "Bu gün için paylaşım kaydı yok.")}
        ${renderItemList(prepItems, date < today ? "Planlama / Hazırlananlar" : "Planlama / Hazırlanacaklar", "prep", "Bu gün için hazırlık kaydı yok.")}
      </div>
      <section class="planner-editor-box" id="planner-editor-box">
        <div class="planner-editor-head">
          <h3>${isEditing ? "Kaydı Düzenle" : "Yeni Paylaşım, Hazırlık veya Özel Gün Ekle"}</h3>
          ${isEditing ? `<button type="button" class="btn button plain" data-plan-action="cancel-edit">Yeni kayda geç</button>` : ""}
        </div>
        <div class="planner-kind-switch" role="group" aria-label="Kayıt türü">
          <button type="button" class="planner-kind-btn publish${form.kind === "publish" ? " active" : ""}" data-plan-action="set-form-kind" data-plan-kind="publish">Aksiyon / Paylaşım</button>
          <button type="button" class="planner-kind-btn prep${form.kind === "prep" ? " active" : ""}" data-plan-action="set-form-kind" data-plan-kind="prep">Planlama / Hazırlık</button>
          <button type="button" class="planner-kind-btn special${form.kind === "special" ? " active" : ""}" data-plan-action="set-form-kind" data-plan-kind="special">Özel Gün</button>
        </div>
        <div class="row g-3 mt-1">
          <label class="field col-md-6" for="plan-title">
            <span class="field-label">Başlık</span>
            <input class="form-control" id="plan-title" data-plan-field="title" type="text" maxlength="180" placeholder="${form.kind === "prep" ? "Örn. Dr. Ahmet implant çekimi / kurgu" : "Örn. Öncesi-Sonrası Gülüş Tasarımı Reels"}" value="${esc(form.title)}">
          </label>
          <label class="field col-sm-6 col-md-3" for="plan-format">
            <span class="field-label">İçerik türü</span>
            <select class="form-select" id="plan-format" data-plan-field="format">
              <option value="">Seçin</option>
              ${socialPlanFormats.map((f) => `<option value="${esc(f)}"${form.format === f ? " selected" : ""}>${esc(f)}</option>`).join("")}
            </select>
          </label>
          <label class="field col-sm-6 col-md-3" for="plan-status">
            <span class="field-label">Durum</span>
            <select class="form-select" id="plan-status" data-plan-field="status">
              ${socialPlanStatuses.map((s) => `<option value="${esc(s)}"${form.status === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
            </select>
          </label>
          <div class="field col-12">
            <span class="field-label">Platformlar</span>
            <div class="planner-check-row">${platformChecks}</div>
          </div>
          <label class="field col-12" for="plan-body">
            <span class="field-label">İçerik / Paragraf (senaryo, açıklama, caption, yapılacaklar)</span>
            <textarea class="form-control" id="plan-body" data-plan-field="body" rows="4" maxlength="5000" placeholder="Bu gün paylaşılacak metni, çekim detaylarını veya hazırlanacak içeriğin açıklamasını yazın…">${esc(form.body)}</textarea>
          </label>
          <div class="field col-12">
            <span class="field-label">Görseller (yükle, Ctrl+V ile yapıştır veya bağlantı ekle)</span>
            <div class="planner-upload-bar">
              <label class="btn button secondary planner-upload-label">
                ${icon("upload")}<span>Görsel Seç</span>
                <input type="file" id="plan-image-file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>
              </label>
              <div class="planner-url-row">
                <input class="form-control" id="plan-image-url" type="url" placeholder="veya görsel bağlantısı (https://...)">
                <button type="button" class="btn button secondary" data-plan-action="add-image-url">Ekle</button>
              </div>
            </div>
            ${formImages ? `<div class="planner-upload-grid">${formImages}</div>` : ""}
          </div>
        </div>
        <div class="planner-editor-foot">
          <span class="planner-editor-hint">Değişiklikler doğrudan yerel rapor dosyasına kaydedilir.</span>
          <div class="inline-actions">
            ${isEditing ? `<button type="button" class="btn button secondary" data-plan-action="cancel-edit">İptal</button>` : ""}
            <button type="button" class="btn button primary" data-plan-action="save-item">${icon("save")}${isEditing ? "Değişiklikleri Kaydet" : "Takvime Ekle"}</button>
          </div>
        </div>
      </section>
    </div>`;
}

function syncPlannerDialog() {
  const dialog = document.getElementById("planner-dialog");
  if (!dialog) return;
  if (!state.planDay || state.page !== "socialPlan") {
    if (dialog.open) dialog.close();
    return;
  }
  dialog.innerHTML = renderDayModalContent();
  if (!dialog.open) dialog.showModal();
}

function syncLightboxDialog() {
  const dialog = document.getElementById("lightbox-dialog");
  if (!dialog) return;
  if (!state.planLightbox) {
    if (dialog.open) dialog.close();
    return;
  }
  dialog.innerHTML = `<div class="lightbox-inner"><button type="button" class="btn icon-button lightbox-close" data-plan-action="close-lightbox" aria-label="Kapat">✕</button><img src="${esc(state.planLightbox)}" alt=""></div>`;
  if (!dialog.open) dialog.showModal();
}

async function uploadImageFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Görsel okunamadı."));
    reader.readAsDataURL(file);
  });
  if (!useReportFile) return dataUrl;
  const response = await fetch("/api/media", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name || "image.png", dataUrl })
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Görsel yüklenemedi.");
  return body.url;
}

async function handlePlannerFiles(fileList) {
  const files = [...(fileList || [])].filter((file) => /^image\/(?:png|jpeg|webp|gif)$/i.test(file.type));
  if (!files.length) return;
  if (!state.planForm) state.planForm = defaultPlanForm();
  const remaining = Math.max(0, 8 - state.planForm.images.length);
  if (!remaining) {
    toast("Bir kayda en fazla 8 görsel eklenebilir.");
    return;
  }
  for (const file of files.slice(0, remaining)) {
    try {
      const url = await uploadImageFile(file);
      state.planForm.images.push(url);
    } catch (error) {
      toast(error.message || "Görsel yüklenemedi.");
    }
  }
  syncPlannerDialog();
}

// Değişiklik ekrandaki kopyaya değil, dosyadan yeni okunan son hale uygulanır.
async function persistSocialPlans(applyChange, successMessage) {
  if (writingReport) {
    toast("Önceki kayıt sürüyor. Birkaç saniye sonra yeniden deneyin.");
    return false;
  }
  writingReport = true;
  try {
    const latest = await reportSnapshot();
    adoptSnapshot(latest);
    const nextPlans = structuredClone(socialPlans);
    const nextGoals = structuredClone(socialGoals);
    applyChange(nextPlans, nextGoals);
    const cleaned = sanitizeSocialPlans(nextPlans);
    const cleanedGoals = sanitizeSocialGoals(nextGoals);
    const nextRev = await writeReports(reports, latest.revision, cleaned, cleanedGoals);
    if (nextRev) lastRevision = nextRev;
    socialPlans = cleaned;
    socialGoals = cleanedGoals;
    storageProblem = "";
    render();
    syncPlannerDialog();
    if (successMessage) toast(successMessage);
    return true;
  } catch (error) {
    render();
    syncPlannerDialog();
    toast(error.message || "Sosyal medya planı kaydedilemedi.");
    return false;
  } finally {
    writingReport = false;
  }
}

function goalsText(entry) {
  return JSON.stringify([entry?.owner || "", entry?.summary || "", entry?.items || []]);
}

async function savePlanFormItem() {
  const date = state.planDay;
  if (!date) return;
  const brandId = state.planBrand || channelKey(socialNames[0]);
  const form = state.planForm || defaultPlanForm();
  const title = normalize(form.title);
  const body = normalize(form.body);
  const images = (form.images || []).map(validImageRef).filter(Boolean);
  if (!title && !body && !images.length) {
    toast("Kaydetmek için en az bir başlık, paragraf veya görsel girin.");
    return;
  }
  const editId = state.planEditId;
  const editBase = state.planEditBase;
  const entry = {
    id: editId || `sp_${date}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind: ["publish", "prep", "special"].includes(form.kind) ? form.kind : "publish",
    title,
    body,
    format: form.format || "",
    status: form.status || "Planlandı",
    platforms: [...(form.platforms || [])],
    images
  };
  const saved = await persistSocialPlans((plans) => {
    const byDate = plans[brandId] ||= {};
    const list = byDate[date] ||= [];
    const idx = editId ? list.findIndex((item) => item.id === editId) : -1;
    if (idx < 0) {
      list.push(entry);
      return;
    }
    if (JSON.stringify(list[idx]) !== editBase) throw new Error("Bu kayıt başka bir yerde değişti. Metninizi kopyalayın, kaydı yeniden açıp düzenleyin.");
    list[idx] = entry;
  }, editId ? "Plan kaydı güncellendi." : "Takvime eklendi.");
  if (saved && state.planDay === date && state.planEditId === editId) {
    state.planEditId = "";
    state.planEditBase = "";
    state.planForm = defaultPlanForm(entry.kind);
    syncPlannerDialog();
  }
}

async function deletePlanItem(itemId) {
  const date = state.planDay;
  const brandId = state.planBrand || channelKey(socialNames[0]);
  const deleted = await persistSocialPlans((plans) => {
    const list = plans[brandId]?.[date];
    if (!Array.isArray(list)) return;
    plans[brandId][date] = list.filter((item) => item.id !== itemId);
    if (!plans[brandId][date].length) delete plans[brandId][date];
  }, "Kayıt silindi.");
  if (deleted && state.planEditId === itemId) {
    state.planEditId = "";
    state.planEditBase = "";
    state.planForm = defaultPlanForm();
    syncPlannerDialog();
  }
}

async function markPlanItemDone(itemId) {
  const date = state.planDay;
  const brandId = state.planBrand || channelKey(socialNames[0]);
  const current = planItemsFor(brandId, date).find((row) => row.id === itemId);
  if (!current) return;
  const status = current.kind === "prep" ? "Hazır" : "Paylaşıldı";
  let before = "";
  let after = "";
  const saved = await persistSocialPlans((plans) => {
    const item = plans[brandId]?.[date]?.find((row) => row.id === itemId);
    if (!item) throw new Error("Bu kayıt başka bir yerde silinmiş.");
    before = JSON.stringify(item);
    item.status = status;
    after = JSON.stringify(item);
  }, current.kind === "prep" ? "Hazır olarak işaretlendi." : "Paylaşıldı olarak işaretlendi.");
  if (saved && state.planEditId === itemId && state.planEditBase === before) {
    state.planEditBase = after;
    if (state.planForm) state.planForm.status = status;
    syncPlannerDialog();
  }
}

function openPlannerDay(date, itemId = "") {
  if (!onlyDate(date)) return;
  state.planDay = date;
  const brandId = state.planBrand || channelKey(socialNames[0]);
  if (itemId) {
    const existing = planItemsFor(brandId, date).find((item) => item.id === itemId);
    if (existing) {
      state.planEditId = existing.id;
      state.planEditBase = JSON.stringify(existing);
      state.planForm = structuredClone(existing);
    } else {
      state.planEditId = "";
      state.planForm = defaultPlanForm();
    }
  } else {
    state.planEditId = "";
    state.planForm = defaultPlanForm();
  }
  syncPlannerDialog();
}

function handlePlannerAction(button) {
  const act = button.dataset.planAction;
  if (!act) return false;
  switch (act) {
    case "select-brand":
      state.planBrand = button.dataset.planBrand || channelKey(socialNames[0]);
      state.planDay = "";
      state.planEditId = "";
      state.planGoalsEditing = false;
      state.planGoalsDraft = null;
      render();
      syncPlannerDialog();
      return true;
    case "edit-goals": {
      const brandId = state.planBrand || channelKey(socialNames[0]);
      const current = socialGoals[brandId] || { summary: "", items: [] };
      state.planGoalsEditing = true;
      state.planGoalsDraft = structuredClone(current);
      state.planGoalsBase = goalsText(current);
      if (!state.planGoalsDraft.items.length) state.planGoalsDraft.items.push({ cadence: "Haftada 1", tone: "weekly", title: "", detail: "" });
      render();
      return true;
    }
    case "cancel-goals":
      state.planGoalsEditing = false;
      state.planGoalsDraft = null;
      render();
      return true;
    case "add-goal-row":
      if (!state.planGoalsDraft) state.planGoalsDraft = { summary: "", items: [] };
      state.planGoalsDraft.items.push({ cadence: "Haftada 1", tone: "weekly", title: "", detail: "" });
      render();
      return true;
    case "remove-goal-row": {
      const idx = Number(button.dataset.goalIdx);
      if (state.planGoalsDraft && Number.isInteger(idx) && idx >= 0) {
        state.planGoalsDraft.items.splice(idx, 1);
        render();
      }
      return true;
    }
    case "save-goals": {
      const brandId = state.planBrand || channelKey(socialNames[0]);
      const draft = structuredClone(state.planGoalsDraft || { owner: "", summary: "", items: [] });
      const base = state.planGoalsBase;
      persistSocialPlans((plans, goals) => {
        if (goalsText(goals[brandId]) !== base) throw new Error("Bu hedefler başka bir yerde değişti. Metninizi kopyalayın, İptal ile çıkıp yeniden düzenleyin.");
        goals[brandId] = { ...draft, storyDays: goals[brandId]?.storyDays || [] };
      }, "Aylık hedefler kaydedildi.").then((saved) => {
        if (!saved || state.planBrand !== brandId) return;
        state.planGoalsEditing = false;
        state.planGoalsDraft = null;
        render();
      });
      return true;
    }
    case "toggle-story": {
      const date = button.dataset.planDate;
      if (!onlyDate(date)) return true;
      const brandId = state.planBrand || channelKey(socialNames[0]);
      const added = !(socialGoals[brandId]?.storyDays || []).includes(date);
      persistSocialPlans((plans, goals) => {
        const entry = goals[brandId] ||= { owner: "", summary: "", items: [], storyDays: [] };
        const days = new Set(entry.storyDays || []);
        if (added) days.add(date);
        else days.delete(date);
        entry.storyDays = [...days].sort();
      }, added ? `${shortDate(date)} · Günlük Story tamamlandı.` : `${shortDate(date)} · Story işareti kaldırıldı.`);
      return true;
    }
    case "plan-step":
      stepPlan(Number(button.dataset.shift || 0));
      return true;
    case "plan-today":
      state.planMonth = today.slice(0, 7);
      state.planDate = today;
      render();
      return true;
    case "set-view":
      changePlanView(button.dataset.planView);
      return true;
    case "set-filter":
      state.planFilter = button.dataset.planFilter || "all";
      render();
      return true;
    case "open-day":
      openPlannerDay(button.dataset.planDate, button.dataset.planItemId || "");
      return true;
    case "close-day":
      state.planDay = "";
      state.planEditId = "";
      state.planForm = null;
      syncPlannerDialog();
      return true;
    case "set-form-kind":
      if (!state.planForm) state.planForm = defaultPlanForm();
      state.planForm.kind = ["publish", "prep", "special"].includes(button.dataset.planKind) ? button.dataset.planKind : "publish";
      if (state.planForm.kind === "publish" && !state.planForm.format) state.planForm.format = "Reels";
      syncPlannerDialog();
      return true;
    case "edit-item": {
      const brandId = state.planBrand || channelKey(socialNames[0]);
      const existing = planItemsFor(brandId, state.planDay).find((item) => item.id === button.dataset.planItemId);
      if (existing) {
        state.planEditId = existing.id;
        state.planEditBase = JSON.stringify(existing);
        state.planForm = structuredClone(existing);
        syncPlannerDialog();
        document.getElementById("planner-editor-box")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return true;
    }
    case "cancel-edit":
      state.planEditId = "";
      state.planForm = defaultPlanForm();
      syncPlannerDialog();
      return true;
    case "save-item":
      savePlanFormItem();
      return true;
    case "delete-item":
      deletePlanItem(button.dataset.planItemId);
      return true;
    case "mark-done":
      markPlanItemDone(button.dataset.planItemId);
      return true;
    case "add-image-url": {
      const input = document.getElementById("plan-image-url");
      const url = validImageRef(input?.value || "");
      if (!url) {
        toast("Geçerli bir görsel bağlantısı (https://...) girin.");
        return true;
      }
      if (!state.planForm) state.planForm = defaultPlanForm();
      if (state.planForm.images.length >= 8) {
        toast("Bir kayda en fazla 8 görsel eklenebilir.");
        return true;
      }
      state.planForm.images.push(url);
      syncPlannerDialog();
      return true;
    }
    case "remove-form-image": {
      const idx = Number(button.dataset.imageIndex);
      if (state.planForm && Number.isInteger(idx) && idx >= 0) {
        state.planForm.images.splice(idx, 1);
        syncPlannerDialog();
      }
      return true;
    }
    case "zoom-image":
      state.planLightbox = button.dataset.imageSrc || "";
      syncLightboxDialog();
      return true;
    case "close-lightbox":
      state.planLightbox = "";
      syncLightboxDialog();
      return true;
    case "goto-stats-entry": {
      const targetDate = button.dataset.planDate;
      const brandId = state.planBrand || channelKey(socialNames[0]);
      state.planDay = "";
      state.planEditId = "";
      state.planForm = null;
      syncPlannerDialog();
      go("entry", { area: "socialReport", entity: brandId, section: "social", date: targetDate });
      return true;
    }
  }
  return false;
}
