"use strict";

const zones = { timeZone: "Europe/Istanbul" };
const dateKey = (date = new Date()) => new Intl.DateTimeFormat("sv-SE", { ...zones, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const dayOffset = (key, offset) => {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const today = dateKey();
const dateLabel = (key, options) => new Intl.DateTimeFormat("tr-TR", { ...zones, ...options }).format(new Date(`${key}T12:00:00Z`));
const longDate = (key) => dateLabel(key, { day: "numeric", month: "long", year: "numeric", weekday: "long" });
const shortDate = (key) => dateLabel(key, { day: "numeric", month: "short" }).replace(".", "");
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const integerFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const amount = (value) => value === null ? "—" : `${numberFormat.format(value)} ₺`;
const kommoRevenueFormat = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "GBP", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const kommoRevenue = (value) => value === null ? "—" : kommoRevenueFormat.format(value);
const count = (value) => value === null ? "—" : integerFormat.format(value);
const onlyDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value && /^\d{4}$/.test(value.slice(0, 4)) && value >= "1900-01-01" && value <= "9998-12-31";
const valueDate = (value = "") => {
  const [date, time] = value.split("T");
  return onlyDate(date) ? `${shortDate(date)}${time ? ` ${time.slice(0, 5)}` : ""}` : "—";
};
const isSet = (value) => value !== "" && value !== undefined && value !== null;
const hasText = (row) => Object.values(row).some(isSet);
const normalize = (value) => (value ?? "").toString().trim();
const esc = (value = "") => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

const mkField = (key, label, type = "text", options = {}) => ({ key, label, type, ...options });
const company = mkField("company", "Şirket", "text", { required: true, list: "companies", placeholder: "Şirket adı" });
const account = mkField("account", "Reklam hesabı", "text", { required: true, list: "accounts", placeholder: "Örn. Meta · Ana hesap" });
const textField = (key, label, required = false) => mkField(key, label, "text", { required });
const numeric = (key, label, money = false) => mkField(key, label, "number", { step: money ? "0.01" : "1" });
const choice = (key, label, values, required = false) => mkField(key, label, "select", { values, required });
const noteField = (key, label) => mkField(key, label, "textarea", { wide: true });
const urlField = (key, label) => mkField(key, label, "url", { wide: true, placeholder: "https://" });
const deadline = mkField("due", "Son tarih ve saat", "datetime-local");
const progress = ["Planlandı", "Devam ediyor", "Bekliyor", "Tamamlandı"];
const platformStatus = ["Paylaşıldı", "Bekliyor", "Planlanmadı"];
const publishing = ["Yayında", "Durduruldu", "Reddedildi", "Planlandı"];
const adMarkets = ["Türkiye", "Yurtdışı"];
const adPurposes = ["Lead toplama", "Boost", "İş ilanı", "Diğer"];
const adResultTypes = ["Mesajlaşma başlangıcı", "Erişim", "Gösterim", "Etkileşim", "Başvuru", "Diğer"];
const adGroupLabels = ["UK İngilizce", "EU İngilizce", "Avrupa Almanca", "Avrupa Rusça", "Polonya Lehçe"];
const adResultFields = { forms: "form", whatsapp: "WhatsApp", calls: "arama", offers: "teklif" };
const adConversionFields = [
  numeric("conversions", "Platform dönüşümü", true),
  numeric("additionalConversions", "Ek doğrulanmış dönüşüm", true),
  ...Object.entries(adResultFields).map(([key, label]) => numeric(key, `${label[0].toLocaleUpperCase("tr-TR")}${label.slice(1)} sayısı`, true))
];
const adMarketField = choice("market", "Hesap pazarı", adMarkets);
const crmIssueTypes = ["Ülke bilgisi eksik veya güncel değil", "Tedavi bilgisi eksik veya güncel değil", "Aşama eksik veya güncel değil", "Cevap bekliyor", "Hatalı işlem", "Dikkat gerektiren not"];
const postNetworks = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook" };
const networkFields = Object.entries(postNetworks).flatMap(([key, label]) => [choice(key, `${label} durumu`, platformStatus), urlField(`${key}Url`, `${label} gönderi bağlantısı`)]);

const groups = {
  accounts: { label: "Hesap toplamı", add: "Reklam hesabı ekle", help: "Günlük harcamayı, platform dönüşümünü ve kırılımı girin. Ek dönüşüm alanına, birincil toplamın dışında ölçülen doğrulanmış işlemleri girin.", fields: [company, account, adMarketField, numeric("budget", "Güncel bütçe (₺)", true), numeric("spend", "Günlük harcama (₺)", true), { ...numeric("leads", "Günlük lead"), hidden: true }, ...adConversionFields, { ...numeric("rawLeads", "Google Ads ham lead"), hidden: true }, numeric("crm", "Kommo kaynak filtresindeki reklam lead sayısı"), numeric("unattributedCrm", "Reklam eşleşmesi doğrulanamayan Kommo lead sayısı"), noteField("note", "Hesap notu")] },
  ads: { label: "Reklam ve kampanyalar", add: "Reklam ekle", help: "Pazar ve dil grubunu seçin. Platform dönüşümü, ek doğrulanmış dönüşümler ve sonuç kırılımını girin.", fields: [company, account, adMarketField, textField("ad", "Reklam veya kampanya adı", true), mkField("adGroup", "Bölge / Dil", "text", { list: "ad-groups", placeholder: "Örn. Avrupa Almanca" }), choice("purpose", "Kampanya amacı", adPurposes), choice("status", "Yayın durumu", publishing), textField("service", "Hizmet"), textField("language", "Dil"), textField("region", "Hedef bölge"), numeric("budget", "Günlük bütçe (₺)", true), numeric("spend", "Günlük harcama (₺)", true), numeric("leads", "Kommo doğrulanmış lead"), { ...numeric("matchedLeads", "Reklamla eşleşen lead"), hidden: true }, ...adConversionFields, choice("resultType", "Diğer sonuç türü", adResultTypes), numeric("results", "Diğer sonuç adedi"), noteField("note", "Açıklama")] },
  sites: { label: "Site durumu ve trafik", add: "Site ekle", help: "Yayın durumu, sağlık kontrolü, trafik ve arama görünürlüğünü girin.", fields: [company, textField("site", "Site", true), choice("publish", "Yayın durumu", ["Yayında", "Bakımda", "Çevrimdışı"]), choice("status", "Site sağlığı", ["Normal", "Sorun var", "Kontrol edilmedi"]), choice("form", "Formdan CRM’e test", ["Başarılı", "Başarısız", "Kontrol edilmedi"]), numeric("visits", "Günlük oturum"), numeric("impressions", "Arama gösterimi"), numeric("clicks", "Arama tıklaması"), numeric("aiImpressions", "Yapay zeka gösterimi"), numeric("aiClicks", "Yapay zeka tıklaması"), noteField("note", "Sağlık ve bakım notu")] },
  seo: { label: "Arama anahtar kelimeleri", add: "Anahtar kelime ekle", help: "Öne çıkan arama sorgularını ve sıralamalarını ekleyin.", fields: [company, textField("site", "Site", true), textField("keyword", "Anahtar kelime", true), choice("window", "Veri dönemi", ["Günlük", "Son 7 gün"]), numeric("position", "Ortalama konum", true), numeric("clicks", "Tıklama"), numeric("impressions", "Gösterim"), noteField("note", "Değişim veya aksiyon")] },
  traffic: { label: "Trafik kaynakları", add: "Kaynak ekle", help: "Ziyaretçilerin geldiği kanalları ayrı satırlarda kaydedin.", fields: [company, textField("site", "Site", true), choice("source", "Kaynak", ["Organik arama", "Reklam", "Sosyal medya", "Doğrudan", "Yönlendirme", "E-posta", "Diğer"], true), numeric("visits", "Oturum"), textField("detail", "Kaynak veya kampanya ayrıntısı")] },
  siteWork: { label: "Yapılan işlemler", add: "İşlem ekle", help: "Seçilen gün bu site için yapılan işlemleri kaydedin.", fields: [company, textField("site", "Site", true), textField("work", "Yapılan işlem", true), choice("type", "Tür", ["Teknik", "Bakım", "İçerik", "SEO", "Diğer"]), textField("owner", "Sorumlu"), urlField("url", "Sayfa bağlantısı"), noteField("note", "Sonuç veya açıklama")] },
  social: { label: "Erişim ve etkileşim", add: "Platform satırı ekle", help: "Her platformun günlük metriklerini kendi satırına girin.", fields: [company, choice("platform", "Platform", ["Instagram", "Facebook", "TikTok", "LinkedIn", "YouTube", "X", "Diğer"]), textField("account", "Hesap", true), numeric("reach", "Toplam erişim"), numeric("viewers", "Görüntüleyen"), numeric("engagement", "Toplam etkileşim"), numeric("planned", "Planlanan yayın"), numeric("published", "Yayınlanan içerik adedi"), numeric("pending", "Yanıt bekleyen mesaj / yorum"), noteField("note", "Ekip veya yayın notu")] },
  posts: { label: "İçerik ve yayın planı", add: "İçerik ekle", help: "Planlanan veya yayınlanan her içeriği ayrı kaydedin. Küçük önizleme için doğrudan görsel bağlantısını girin.", fields: [company, textField("account", "Hesap", true), textField("title", "İçerik başlığı", true), choice("type", "İçerik türü", ["Video", "Fotoğraf", "Story"]), mkField("plannedDate", "Planlanan yayın tarihi", "date"), mkField("publishedDate", "Gerçek yayın tarihi", "date"), textField("concept", "Planlanan konsept"), choice("alignment", "Konsept uyumu", ["Uygun", "Uygun değil", "Değerlendirilmedi"]), urlField("thumbnail", "Küçük önizleme görseli bağlantısı"), urlField("url", "Ana paylaşım bağlantısı"), ...networkFields, noteField("note", "Sapma veya yayın notu")] },
  kommo: { label: "Günlük CRM sayıları", add: "Kommo hesabı ekle", help: "Toplam lead varsa girin. Kaynaklara dağıtılmamış fark, kaynağı belirsiz olarak gösterilir.", fields: [company, numeric("leads", "Toplam yeni lead"), numeric("meta", "Meta lead"), numeric("google", "Google Ads lead"), numeric("organic", "Organik lead"), { ...numeric("metaMessages", "Facebook ve Instagram mesaj ve yorumu"), hidden: true }, numeric("unknown", "Kaynağı belirsiz lead"), numeric("converted", "Bugün gelenlerden satışa dönen"), numeric("offers", "Gün içinde verilen teklif"), numeric("sales", "Gün içinde gerçekleşen satış"), numeric("salesRevenue", "Kazanılan satışların Kommo değeri (GBP)", true), choice("audit", "Kayıt kontrolü", ["Kontrol edildi", "Kontrol bekliyor"]), noteField("note", "Günün CRM notu")] },
  eventSales: { label: "Event rezervasyonları ve satışları", add: "Event hunisi ekle", help: "Rapor günündeki aşama girişlerini ve kapanan satışları yazın. Booked aşamasındaki toplam için sayım tarihini de girin.", fields: [textField("pipeline", "Event hunisi", true), numeric("booked", "Günün rezervasyonları"), numeric("currentBooked", "Booked / Reservation toplamı"), mkField("snapshotDate", "Rezervasyon sayım tarihi", "date"), numeric("sales", "Günün kazanılan satışları"), numeric("salesRevenue", "Kazanılan satışların Kommo değeri (GBP)", true)] },
  stages: { label: "Lead aşamaları", add: "Aşama ekle", help: "Bugün gelen lead’leri Kommo’daki mevcut aşamalarına göre kaydedin.", fields: [company, textField("stage", "Aşama adı", true), numeric("leads", "Lead sayısı")] },
  crmFindings: { label: "Hatalar ve takip", add: "Bulgu ekle", help: "Ülke, tedavi, aşama ve yanıt eksiklerini, hatalı işlemleri ve önemli notları kaydedin.", fields: [company, choice("issue", "Bulgu türü", crmIssueTypes, true), textField("record", "Kommo kayıt adı veya numarası", true), urlField("url", "Kommo kayıt bağlantısı"), textField("owner", "Sorumlu"), choice("priority", "Öncelik", ["Kritik", "Yüksek", "Normal"]), choice("status", "Durum", ["Açık", "Tamamlandı"]), noteField("note", "Bulgu veya yapılacak işlem")] },
  sales: { label: "Satış ekibi", add: "Satışçı ekle", help: "Lead giriş düzenini ve ilk temas bekleyen kayıtları satışçı bazında girin.", fields: [company, textField("person", "Satışçı", true), numeric("assigned", "Atanan lead"), numeric("recorded", "Zamanında girilen lead"), numeric("pending", "İlk temas bekleyen lead"), choice("status", "Kayıt düzeni", ["Düzenli", "Eksik veya gecikmeli", "Kontrol edilmedi"]), noteField("note", "Takip notu")] },
  crm: { label: "CRM kontrolleri", add: "CRM kontrolü ekle", help: "Kayıt aktarımı, atama, entegrasyon veya sistem erişimi kontrolünü kaydedin.", fields: [company, textField("check", "Kontrol veya hata konusu", true), choice("status", "Kontrol sonucu", ["Normal", "Sorun var", "Kontrol edilmedi"]), choice("priority", "Öncelik", ["Kritik", "Yüksek", "Normal"]), textField("owner", "Sorumlu"), deadline, noteField("note", "Bulgu ve yapılacak işlem")] },
  tasks: { label: "Açık işler", add: "İş ekle", help: "Ekip görevlerini, teslimleri ve bir sonraki adıma engel olan işleri takip edin.", fields: [company, textField("task", "İş veya teslim", true), choice("type", "İş türü", ["Sosyal medya", "Grafik", "Video", "Metin", "Teknik", "Onay", "Reklam", "Satış", "Diğer"]), choice("status", "Durum", progress), choice("dependency", "Beklenen iş", ["Tasarım", "Video", "Metin", "Teknik işlem", "Onay", "Bilgi", "Diğer"]), textField("owner", "Sorumlu"), deadline, noteField("note", "Beklenen teslim veya aksiyon")] },
  meetings: { label: "Toplantılar", add: "Toplantı kararı ekle", help: "Bir toplantıda birden çok karar varsa her karar için ayrı satır açın.", fields: [company, textField("meeting", "Toplantı adı", true), textField("decision", "Alınan karar"), textField("action", "Yapılacak iş"), textField("owner", "Sorumlu"), deadline, mkField("follow", "Takip tarihi", "date"), choice("status", "Durum", progress), noteField("note", "Toplantı veya açık konu notu")] },
  summary: { label: "Yönetici notu", help: "Yönetim raporunun başında yer alacak notları girin.", fields: [noteField("highlight", "Önemli gelişme ve etkisi"), noteField("decision", "Yönetimden beklenen karar"), mkField("decisionDue", "Kararın gerektiği tarih ve saat", "datetime-local"), noteField("carry", "Yarına devreden öncelik")] }
};
const tabIcons = { accounts: "wallet", ads: "megaphone", sites: "globe", seo: "search", traffic: "signal", siteWork: "list", social: "signal", posts: "calendar", kommo: "users", eventSales: "calendar", stages: "list", crmFindings: "shield", sales: "users", crm: "shield", tasks: "list", meetings: "calendar", summary: "document" };
const rowKeys = Object.keys(groups).filter((key) => key !== "summary");
const blankReport = () => ({ ...Object.fromEntries(rowKeys.map((key) => [key, []])), summary: {}, savedAt: "" });
const groupRows = (report, key) => report[key].filter(hasText);
const total = (rows, key) => {
  const values = rows.map((row) => row[key]).filter(isSet).map(Number);
  return values.length ? values.reduce((sum, value) => sum + value, 0) : null;
};
const notNull = (values) => values.filter((value) => value !== null);
const sumValues = (values) => notNull(values).length ? notNull(values).reduce((sum, value) => sum + value, 0) : null;
const rowNumber = (row, field) => isSet(row[field]) ? Number(row[field]) : null;
const costPerLead = (spend, leads) => spend !== null && leads > 0 ? spend / leads : null;
// Dönem görünümü: gün, hafta (pazartesi–pazar), ay veya seçilen iki tarih arası.
const periodNames = { day: "Günlük", week: "Haftalık", month: "Aylık", range: "Tarih aralığı" };
const monthBounds = (key) => {
  const first = `${key.slice(0, 7)}-01`;
  return [first, dayOffset(`${dayOffset(first, 31).slice(0, 7)}-01`, -1)];
};
function periodBounds(kind, date, range) {
  if (kind === "week") {
    const monday = dayOffset(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7));
    return [monday, dayOffset(monday, 6)];
  }
  if (kind === "month") return monthBounds(date);
  if (kind === "range" && range) return [...range].sort();
  return [date, date];
}
function periodLabel([from, to]) {
  if (from === to) return longDate(from);
  const [first, last] = monthBounds(from);
  if (from === first && to === last) return dateLabel(from, { month: "long", year: "numeric" });
  const start = from.slice(0, 7) === to.slice(0, 7) ? { day: "numeric" } : from.slice(0, 4) === to.slice(0, 4) ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" };
  return `${dateLabel(from, start)} – ${dateLabel(to, { day: "numeric", month: "long", year: "numeric" })}`;
}
const periodLength = ([from, to]) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
const inReport = (report, value, date) => report.period ? value >= report.period.from && value <= report.period.to : value === date;
const measurementDate = (report, date) => report.dataDate || (report.savedAt ? dayOffset(date, -1) : date);
function validLink(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

const adBrands = ["Lara Smile", "Lara Smile Premium", "Mtturkey", "Medworld", "Cosmos Clinic", "Renua Clinic"];
const socialNames = [...adBrands.slice(0, 3), "Renua Clinic", "Renua Hair", "Medworld Clinic", "Medworld TR", "Renua TR", "Cosmos Clinic"];
const webNames = ["medworld", "mtturkey", "larasmile", "larasmilepremium", "cosmosclinic", "renuaclinic", "renuahair"];
const siteCompanies = ["Medworld", "Mtturkey", "Lara Smile", "Lara Smile Premium", "Cosmos Clinic", "Renua Clinic", "Renua Hair"];
const channelKey = (name) => normalize(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");
const adOwners = {
  Meta: ["Dijital E-destek", "Dijital E-destek", "Dijital E-destek", "RTN House"],
  "Google Ads": ["Digital Masters", "RTN House", "Kendi ekibimiz", "Kendi ekibimiz"]
};
// Ajansın hesabı devraldığı ilk gün. Öncesindeki reklamlar başka ekibindir, ajansa yazılmaz.
const adOwnerStart = { Meta: ["2026-12-04", "2026-12-04", "2026-12-09", "2026-12-31"] };
const adEntries = Object.entries(adOwners).flatMap(([account, owners]) => adBrands.flatMap((company, index) => ["", ...adMarkets].map((market) => ({
  id: [channelKey(account), channelKey(company), channelKey(market)].filter(Boolean).join("-"),
  label: company,
  fixed: { company, account, market },
  owner: market === "Türkiye" ? "" : owners[index] || "", // Türkiye reklamlarına ajans bakmaz.
  known: market !== "" && account === "Meta" && index < 3
}))));
const agencyNames = ["RTN House", "Dijital E-destek", "Digital Masters"];
const adAccountKey = (row) => [row.company, row.account, row.market].map(channelKey).join("\0");
const adMarketLabel = (market) => market || "Pazarı belirtilmedi";
function adGroupOf(row) {
  const entered = normalize(row.adGroup);
  if (entered) return adGroupLabels.find((label) => channelKey(label) === channelKey(entered)) || entered;
  const market = channelKey(row.market);
  if (market === "turkiye") return "Türkiye";

  const words = (value) => normalize(value).toLocaleLowerCase("tr-TR").normalize("NFKD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
  const name = words(row.ad);
  const nameWithRegion = `${words(row.region)} ${name}`;
  const language = words(row.language) || name;
  const english = /\b(ingilizce|english|en)\b/.test(language);
  const uk = /\b(uk|ingiltere|birlesik krallik|united kingdom|great britain)\b/.test(nameWithRegion);
  const poland = /\b(pl|poland|polonya)\b/.test(nameWithRegion);
  if (/\b(almanca|deutsch|german|de)\b/.test(language)) return "Avrupa Almanca";
  if (/\b(rusca|russian|ru)\b/.test(language)) return "Avrupa Rusça";
  if (poland && /\b(lehce|polish|pl)\b/.test(language) && !english) return "Polonya Lehçe";
  if (uk && (english || (channelKey(row.account) === "meta" && /\buk satis formu\b/.test(name)))) return "UK İngilizce";
  if (english && (poland || /\b(eu|avrupa|europe|ireland|irlanda|netherlands|hollanda)\b/.test(nameWithRegion))) return "EU İngilizce";
  return "Grup belirtilmedi";
}
const channels = {
  advertising: { title: "Reklamlar", entity: "Reklam hesabı", groups: ["accounts", "ads"], single: "accounts", entries: adEntries },
  socialReport: { title: "Sosyal Medya", entity: "Sosyal medya hesabı", groups: ["social", "posts"], single: "social", entries: socialNames.map((account) => ({ id: channelKey(account), label: account, fixed: { company: account, account } })) },
  webReport: { title: "Web Siteleri", entity: "Web sitesi", groups: ["sites", "siteWork", "traffic", "seo"], single: "sites", entries: webNames.map((site, index) => ({ id: site, label: site, fixed: { company: siteCompanies[index], site } })) },
  crmReport: { title: "CRM Raporu", entity: "Kommo hesabı", groups: ["kommo", "stages", "crmFindings"], single: "kommo", entries: ["Lara Smile", "Lara Smile Premium", "Medworld", "Mtturkey", "Cosmos Clinic", "Renua Clinic"].map((company) => ({ id: channelKey(company), label: company, fixed: { company } })) }
};
function channelEntry(area, id) {
  return channels[area]?.entries.find((entry) => entry.id === id);
}
function belongsTo(row, entry) {
  return Object.entries(entry.fixed).every(([key, value]) => channelKey(row[key]) === channelKey(value));
}
function channelRows(report, key, entry) {
  return groupRows(report, key).filter((row) => belongsTo(row, entry));
}
function rowConversions(row) {
  const recorded = rowNumber(row, "conversions");
  if (recorded !== null) return recorded + (rowNumber(row, "additionalConversions") ?? 0);
  const whatsapp = rowNumber(row, "whatsapp");
  const messages = row.resultType === "Mesajlaşma başlangıcı" ? rowNumber(row, "results") : null;
  const messaging = whatsapp === null && messages === null ? null : Math.max(whatsapp ?? 0, messages ?? 0);
  const applications = row.resultType === "Başvuru" ? rowNumber(row, "results") : null;
  return sumValues([rowNumber(row, "forms"), messaging, rowNumber(row, "calls"), rowNumber(row, "offers"), applications]) ?? rowNumber(row, "additionalConversions");
}
function sumConversions(rows) {
  return sumValues(rows.map(rowConversions));
}
function platformConversions(accounts, campaigns) {
  const accountTotal = sumConversions(accounts);
  const accountSpend = total(accounts, "spend");
  const comparable = (accountTotal !== null && accountSpend !== null ? accounts : campaigns)
    .filter((row) => rowConversions(row) !== null && isSet(row.spend));
  return {
    total: accountTotal ?? sumConversions(campaigns),
    // Dönem raporunda maliyet, yalnızca dönüşümü ölçülen günlerin harcamasıyla hesaplanır.
    costed: sumValues(comparable.map((row) => rowNumber(row, "costedConversions") ?? rowConversions(row))),
    spend: sumValues(comparable.map((row) => rowNumber(row, "costedSpend") ?? rowNumber(row, "spend"))),
    ...Object.fromEntries(Object.keys(adResultFields).map((key) => [key, total(accounts, key) ?? total(campaigns, key)]))
  };
}
function adMetrics(accountRows, campaignRows) {
  const leadCampaigns = campaignRows.filter((row) => !row.purpose || row.purpose === "Lead toplama");
  const googleAccounts = accountRows.filter((row) => channelKey(row.account) === "googleads");
  const googleCampaigns = campaignRows.filter((row) => channelKey(row.account) === "googleads");
  const metaAccounts = accountRows.filter((row) => channelKey(row.account) === "meta");
  const metaCampaigns = campaignRows.filter((row) => channelKey(row.account) === "meta");
  const google = platformConversions(googleAccounts, googleCampaigns);
  const meta = platformConversions(metaAccounts, metaCampaigns);
  const activeBudgetCampaigns = campaignRows.filter((row) => row.status !== "Durduruldu");
  return {
    budget: total(accountRows, "budget") ?? total(activeBudgetCampaigns, "budget"),
    spend: total(accountRows, "spend") ?? total(campaignRows, "spend"),
    leads: total(accountRows, "leads") ?? total(leadCampaigns, "leads"),
    conversions: sumValues([google.total, meta.total]),
    googleConversions: google.total,
    googleForms: google.forms,
    googleWhatsApp: google.whatsapp,
    googleCalls: google.calls,
    googleOffers: google.offers,
    googleUntyped: total(googleAccounts, "untyped"),
    metaUntyped: total(metaAccounts, "untyped"),
    metaConversions: meta.total,
    metaForms: meta.forms,
    metaWhatsApp: meta.whatsapp,
    metaCalls: meta.calls,
    metaOffers: meta.offers,
    metaMessages: total(metaCampaigns.filter((row) => row.resultType === "Mesajlaşma başlangıcı"), "results"),
    metaApplications: total(metaCampaigns.filter((row) => row.resultType === "Başvuru"), "results"),
    conversionSpend: sumValues([google.spend, meta.spend]),
    costedConversions: sumValues([google.costed, meta.costed]),
    active: campaignRows.length ? campaignRows.filter((row) => row.status === "Yayında").length : null,
    recorded: accountRows.length + campaignRows.length > 0
  };
}
function adTotals(rows) {
  const fields = ["spend", "leads", "conversions", "googleConversions", "googleForms", "googleWhatsApp", "googleCalls", "googleOffers", "googleUntyped", "metaUntyped", "metaConversions", "metaForms", "metaWhatsApp", "metaCalls", "metaOffers", "metaMessages", "metaApplications", "conversionSpend", "costedConversions"];
  return Object.fromEntries(fields.map((key) => [key, sumValues(rows.map((row) => row[key] ?? null))]));
}
function crmMetrics(rows) {
  const sources = ["meta", "google", "organic"];
  const bySource = Object.fromEntries(sources.map((key) => [key, total(rows, key)]));
  const classified = sumValues(Object.values(bySource));
  const entered = total(rows, "leads");
  const unknown = entered === null ? total(rows, "unknown") : Math.max(0, entered - (classified ?? 0));
  return { ...bySource, unknown, leads: entered ?? sumValues([classified, unknown]), converted: total(rows, "converted"), offers: total(rows, "offers"), sales: total(rows, "sales"), salesRevenue: total(rows, "salesRevenue") };
}
function publishedCount(report, entry, date) {
  if (report.period) return report.period.published.get(entry.id) ?? null;
  const rows = channelRows(report, "posts", entry);
  return total(channelRows(report, "social", entry), "published") ?? (rows.length ? rows.filter((row) => row.publishedDate === date).length : null);
}
function numbers(report) {
  const accounts = groupRows(report, "accounts");
  const ads = groupRows(report, "ads");
  const combined = new Map();
  for (const [kind, rows] of [["accounts", accounts], ["ads", ads]]) {
    for (const row of rows) {
      const key = adAccountKey(row);
      if (!combined.has(key)) combined.set(key, { accounts: [], ads: [] });
      combined.get(key)[kind].push(row);
    }
  }
  const adRows = [...combined.values()].map((entry) => adMetrics(entry.accounts, entry.ads));
  const advertising = adTotals(adRows);
  const comparable = accounts.filter((row) => isSet(row.leads) && isSet(row.crm));
  const sites = groupRows(report, "sites");
  const siteKey = (row) => `${channelKey(row.company)}\0${channelKey(row.site)}`;
  const hasVisitTotal = new Set(sites.filter((row) => isSet(row.visits)).map(siteKey));
  const sourceTotals = groupRows(report, "traffic").filter((row) => !hasVisitTotal.has(siteKey(row)));
  return {
    ...advertising, budget: sumValues(adRows.map((row) => row.budget)),
    crm: total(accounts, "crm"), matchLeads: report.period ? report.period.matchLeads : total(comparable, "leads"), matchCrm: report.period ? report.period.matchCrm : total(comparable, "crm"),
    visits: sumValues([total(sites, "visits"), total(sourceTotals, "visits")]),
    searchClicks: total(sites, "clicks"), searchImpressions: total(sites, "impressions"),
    reach: total(groupRows(report, "social"), "reach"), engagement: total(groupRows(report, "social"), "engagement"),
    facebookViewers: total(groupRows(report, "social").filter((row) => row.platform === "Facebook"), "viewers"),
    activeAds: ads.filter((row) => row.status === "Yayında").length
  };
}
function companyKey(name) {
  const key = channelKey(name);
  return ["medworldclinic", "medworldtr"].includes(key) ? "medworld" : key;
}
function companiesOf(report, includeTracked = false) {
  const tracked = [...new Set([...adBrands, ...siteCompanies])];
  const directory = new Map(tracked.map((name) => [companyKey(name), name]));
  const companies = new Map();
  const recorded = rowKeys.flatMap((key) => groupRows(report, key).map((row) => normalize(row.company))).filter(Boolean);
  for (const name of [...(includeTracked ? tracked : []), ...recorded]) {
    const key = companyKey(name);
    if (!companies.has(key)) companies.set(key, directory.get(key) || name);
  }
  return [...companies.values()].sort((a, b) => a.localeCompare(b, "tr"));
}
function byCompany(report, companyName) {
  const keyName = companyKey(companyName);
  return { ...report, ...Object.fromEntries(rowKeys.map((key) => [key, groupRows(report, key).filter((row) => companyKey(row.company) === keyName)])) };
}
function actionsOf(report, at = today) {
  const crm = groupRows(report, "crm").filter((row) => row.status === "Sorun var").map((row) => ({ ...row, title: row.check, area: "CRM", priority: row.priority || "Yüksek", status: "Açık", action: row.note }));
  const sites = groupRows(report, "sites").filter((row) => row.status === "Sorun var" || row.form === "Başarısız" || row.publish === "Çevrimdışı").map((row) => ({ ...row, title: row.publish === "Çevrimdışı" ? `${row.site} · Çevrimdışı` : row.form === "Başarısız" ? `${row.site} · Form testi başarısız` : `${row.site} · Site sorunu`, area: "Web", priority: "Yüksek", status: "Açık", action: row.note }));
  const findings = groupRows(report, "crmFindings").filter((row) => row.status !== "Tamamlandı").map((row) => ({ ...row, title: `${row.issue || "CRM bulgusu"} · ${row.record}`, area: "Kommo", priority: row.priority || "Normal", status: "Açık", action: row.note }));
  const tasks = groupRows(report, "tasks").filter((row) => row.status !== "Tamamlandı").map((row) => ({ ...row, title: row.task, area: row.type || "İş", priority: row.due && row.due.slice(0, 10) < at ? "Yüksek" : "Normal", status: row.status || "Açık", action: [row.dependency && `${row.dependency} bekleniyor`, row.note].filter(Boolean).join(" · ") }));
  const meetings = groupRows(report, "meetings").filter((row) => row.action && row.status !== "Tamamlandı").map((row) => ({ ...row, title: row.meeting, area: "Toplantı", priority: row.due && row.due.slice(0, 10) < at ? "Yüksek" : "Normal", status: row.status || "Açık" }));
  const rejected = groupRows(report, "ads").filter((row) => row.status === "Reddedildi").map((row) => ({ ...row, title: `${row.ad} · Reklam reddedildi`, area: "Reklam", priority: "Yüksek", status: "Açık", action: row.note }));
  const order = { "Kritik": 0, "Yüksek": 1, "Normal": 2 };
  return [...crm, ...findings, ...sites, ...rejected, ...tasks, ...meetings].sort((a, b) => order[a.priority] - order[b.priority] || (a.due || "9999").localeCompare(b.due || "9999"));
}
function exampleReport(date) {
  return {
    ...blankReport(),
    accounts: [
      { company: "Lara Smile", account: "Meta", market: "Yurtdışı", spend: "6200", budget: "6500", leads: "67", crm: "59" },
      { company: "Medworld", account: "Google Ads", market: "Türkiye", spend: "4380", budget: "4500", leads: "41", crm: "39" },
      { company: "Mtturkey", account: "Meta", market: "Türkiye", spend: "2260", budget: "2500", leads: "20", crm: "20" }
    ],
    ads: [
      { company: "Lara Smile", account: "Meta", market: "Yurtdışı", purpose: "Lead toplama", ad: "İmplant başvuru", service: "İmplant", language: "İngilizce", region: "Birleşik Krallık", status: "Yayında", budget: "4800", spend: "4600", leads: "47" },
      { company: "Lara Smile", account: "Meta", market: "Yurtdışı", purpose: "Lead toplama", ad: "Gülüş tasarımı", service: "Gülüş tasarımı", language: "Almanca", region: "Almanya", status: "Yayında", budget: "1700", spend: "1600", leads: "20" }
    ],
    sites: [
      { company: "Lara Smile", site: "larasmile", visits: "3810", publish: "Yayında", status: "Normal", form: "Başarılı", impressions: "1200", clicks: "108" },
      { company: "Medworld", site: "medworld", visits: "2900", publish: "Yayında", status: "Normal", form: "Başarılı", impressions: "920", clicks: "67" }
    ],
    social: [
      { company: "Lara Smile", account: "Lara Smile", reach: "23800", engagement: "620", planned: "2", published: "1", pending: "1" },
      { company: "Renua Clinic", account: "Renua Clinic", reach: "14700", engagement: "305" }
    ],
    posts: [
      { company: "Lara Smile", account: "Lara Smile", title: "İmplant süreci anlatımı", type: "Video", plannedDate: date, publishedDate: date, concept: "Tedavi bilgilendirme", alignment: "Uygun", tiktok: "Paylaşıldı", youtube: "Bekliyor", facebook: "Planlanmadı" },
      { company: "Lara Smile", account: "Lara Smile", title: "Soru cevap", type: "Story", plannedDate: date, concept: "Sık sorulan sorular" }
    ],
    seo: [{ company: "Lara Smile", site: "larasmile", keyword: "implant tedavisi", window: "Günlük", position: "4.2", clicks: "32", impressions: "180" }],
    traffic: [{ company: "Lara Smile", site: "larasmile", source: "Organik arama", visits: "620" }, { company: "Lara Smile", site: "larasmile", source: "Reklam", visits: "2800" }, { company: "Lara Smile", site: "larasmile", source: "Doğrudan", visits: "390" }],
    siteWork: [{ company: "Lara Smile", site: "larasmile", work: "Başvuru formu test edildi", type: "Teknik", owner: "Web ekibi", note: "Test başvurusu CRM’e ulaştı." }],
    kommo: [{ company: "Lara Smile", leads: "74", meta: "59", google: "5", organic: "8", unknown: "2", offers: "16", sales: "4", converted: "2", audit: "Kontrol edildi" }],
    stages: [{ company: "Lara Smile", stage: "Yeni lead", leads: "42" }, { company: "Lara Smile", stage: "Görüşme", leads: "20" }, { company: "Lara Smile", stage: "Teklif", leads: "10" }, { company: "Lara Smile", stage: "Satış", leads: "2" }],
    crmFindings: [{ company: "Lara Smile", issue: "Cevap bekliyor", record: "Örnek #104", priority: "Yüksek", status: "Açık", owner: "Satış ekibi", note: "İlk yanıt kontrol edilecek." }],
    sales: [{ company: "Lara Smile", person: "Örnek satışçı", assigned: "12", recorded: "10", pending: "2", status: "Eksik veya gecikmeli" }],
    tasks: [{ company: "Medworld", task: "Kampanya videosu onay bekliyor", type: "Video", dependency: "Onay", owner: "İçerik ekibi", due: `${date}T16:00`, status: "Bekliyor" }],
    meetings: [{ company: "Mtturkey", meeting: "Haftalık ekip toplantısı", decision: "Yeni yayın akışı onaylandı.", action: "Yayın takvimini güncelle.", owner: "Sosyal medya ekibi", due: `${dayOffset(date, 1)}T10:00`, follow: dayOffset(date, 1), status: "Planlandı" }],
    summary: { highlight: "Yanıt bekleyen CRM kaydı satış ekibine iletildi." }
  };
}

const storageKey = "gunluk-yonetim:v1";
const socialPlanStorageKey = "gunluk-yonetim:social-plans:v1";
const socialGoalStorageKey = "gunluk-yonetim:social-goals:v1";
const demoKey = "gunluk-yonetim:hide-example";
const socialPlanFormats = ["Reels", "Gönderi", "Carousel", "Story", "Video", "Diğer"];
const socialPlanStatuses = ["Planlandı", "Hazırlanıyor", "Hazır", "Paylaşıldı"];
const socialPlanPlatforms = ["Instagram", "Facebook", "TikTok", "YouTube"];
function validImageRef(value) {
  const s = normalize(value);
  if (!s) return "";
  if (/^\/media\/[a-z0-9-]+\.(?:png|jpe?g|webp|gif)$/i.test(s)) return s;
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  return validLink(s);
}
function sanitizeSocialPlans(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const validBrandKeys = new Set(socialNames.map(channelKey));
  const out = {};
  for (const [brandKey, byDate] of Object.entries(input)) {
    const cleanBrand = channelKey(brandKey);
    if (!cleanBrand || (!validBrandKeys.has(cleanBrand) && !Object.keys(byDate || {}).length)) continue;
    if (!byDate || typeof byDate !== "object" || Array.isArray(byDate)) continue;
    const dateMap = {};
    for (const [date, items] of Object.entries(byDate)) {
      if (!onlyDate(date) || !Array.isArray(items)) continue;
      const cleanItems = items.filter((item) => item && typeof item === "object").map((item, idx) => {
        const kind = ["publish", "prep", "special"].includes(item.kind) ? item.kind : "publish";
        const title = normalize(item.title).slice(0, 180);
        const body = normalize(item.body).slice(0, 5000);
        const format = socialPlanFormats.includes(item.format) ? item.format : "";
        const status = socialPlanStatuses.includes(item.status) ? item.status : "Planlandı";
        const platforms = Array.isArray(item.platforms) ? [...new Set(item.platforms.filter((p) => socialPlanPlatforms.includes(p)))] : [];
        const images = Array.isArray(item.images) ? item.images.map(validImageRef).filter(Boolean).slice(0, 8) : [];
        const id = normalize(item.id) || `sp_${date}_${idx}_${Math.random().toString(36).slice(2, 8)}`;
        return { id, kind, title, body, format, status, platforms, images };
      }).filter((item) => item.title || item.body || item.images.length);
      if (cleanItems.length) dateMap[date] = cleanItems;
    }
    if (Object.keys(dateMap).length) out[cleanBrand] = dateMap;
  }
  return out;
}
function readSocialPlans() {
  const stored = localStorage.getItem(socialPlanStorageKey);
  return stored ? sanitizeSocialPlans(JSON.parse(stored)) : {};
}
function sanitizeSocialGoals(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out = {};
  for (const [brandKey, entry] of Object.entries(input)) {
    const cleanBrand = channelKey(brandKey);
    if (!cleanBrand || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const owner = normalize(entry.owner).slice(0, 120);
    const summary = normalize(entry.summary).slice(0, 600);
    const items = Array.isArray(entry.items)
      ? entry.items.filter((row) => row && typeof row === "object").map((row) => ({
          cadence: normalize(row.cadence).slice(0, 40),
          tone: ["weekly", "monthly", "always", "campaign"].includes(row.tone) ? row.tone : "weekly",
          title: normalize(row.title).slice(0, 140),
          detail: normalize(row.detail).slice(0, 300)
        })).filter((row) => row.title || row.detail)
      : [];
    const storyDays = Array.isArray(entry.storyDays)
      ? [...new Set(entry.storyDays.filter(onlyDate))].sort()
      : [];
    if (owner || summary || items.length || storyDays.length) out[cleanBrand] = { owner, summary, items, storyDays };
  }
  return out;
}
function readSocialGoals() {
  const stored = localStorage.getItem(socialGoalStorageKey);
  return stored ? sanitizeSocialGoals(JSON.parse(stored)) : {};
}
function readLegacyAd(row) {
  if (row.account !== "Meta") return row;
  const note = row.note || "";
  const market = /^Meta · [^\n]+? - (Türkiye|Yurtdışı)(?=[.: ·]|$)/u.exec(note)?.[1];
  if (!Object.hasOwn(row, "market") && market) row.market = market;
  if (!Object.hasOwn(row, "purpose")) {
    if (row.service === "İşe alım") row.purpose = "İş ilanı";
    else if (/Meta form lead’i|form sonucu Meta’da/u.test(note)) row.purpose = "Lead toplama";
  }
  const messages = /(?:^|:\s+)(\d+) mesajlaşma başlangıcı/u.exec(note)?.[1];
  if (row.purpose === "İş ilanı" && messages && !Object.hasOwn(row, "resultType") && !Object.hasOwn(row, "results")) {
    row.resultType = "Mesajlaşma başlangıcı";
    row.results = messages;
  }
  if (!Object.hasOwn(row, "forms") && row.purpose === "Lead toplama" && isSet(row.leads) && /Meta form lead’i|form sonucu Meta’da|UK Satış Formu/iu.test(`${note} ${row.ad || ""}`)) row.forms = row.leads;
  return row;
}
function cleanRows(key, input) {
  const fields = groups[key].fields;
  if (!Array.isArray(input)) return [];
  return input.filter((row) => row && typeof row === "object").map((row) => Object.fromEntries(
    fields.filter((field) => ["string", "number"].includes(typeof row[field.key])).map((field) => {
      const value = normalize(row[field.key]);
      if (field.key === "site" && channelKey(value) === "cosmoscinic") return [field.key, "cosmosclinic"];
      if (field.type === "number" && value && (!Number.isFinite(Number(value)) || Number(value) < 0 || (field.step === "1" && !Number.isInteger(Number(value))))) return [field.key, ""];
      if (field.type === "select" && value && !field.values.includes(value)) return [field.key, ""];
      if (field.type === "url" && value && !validLink(value)) return [field.key, ""];
      return [field.key, value];
    })
  )).filter(hasText).map((row) => key === "ads" ? readLegacyAd(row) : row);
}
function cleanGroupLeads(input) {
  if (!Array.isArray(input)) return [];
  return input.filter((row) => row && typeof row === "object" && isSet(row.company) && isSet(row.account) && isSet(row.adGroup) && isSet(row.leads) && Number.isInteger(Number(row.leads)) && Number(row.leads) >= 0)
    .map((row) => ({ company: normalize(row.company), account: normalize(row.account), market: normalize(row.market || "Yurtdışı"), adGroup: normalize(row.adGroup), leads: String(Number(row.leads)) }));
}
const leadSourceGroups = { meta: "Meta’dan gelenler", message: "Instagram ve Facebook mesajları", other: "Meta dışından gelenler" };
function cleanLeadSources(input) {
  if (!Array.isArray(input)) return [];
  return input.filter((row) => row && typeof row === "object" && isSet(row.company) && isSet(row.source) && Object.hasOwn(leadSourceGroups, row.group) && isSet(row.leads) && Number.isInteger(Number(row.leads)) && Number(row.leads) >= 0)
    .map((row) => ({ company: normalize(row.company), group: row.group, source: normalize(row.source), leads: String(Number(row.leads)) }));
}
function sanitizeReports(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Geçersiz kayıt dosyası.");
  return Object.fromEntries(Object.entries(input).filter(([key, row]) => onlyDate(key) && row && typeof row === "object" && !Array.isArray(row)).map(([key, row]) => [key, {
    ...blankReport(), ...Object.fromEntries(rowKeys.map((section) => [section, cleanRows(section, row[section])])),
    adGroupLeads: cleanGroupLeads(row.adGroupLeads),
    leadSources: cleanLeadSources(row.leadSources),
    summary: cleanRows("summary", [row.summary])[0] || {}, savedAt: typeof row.savedAt === "string" ? row.savedAt : "",
    dataDate: onlyDate(row.dataDate) ? row.dataDate : ""
  }]));
}
function readReports() {
  const stored = localStorage.getItem(storageKey);
  return stored ? sanitizeReports(JSON.parse(stored)) : {};
}
const supplementKeys = {
  accounts: ["company", "account", "market"], ads: ["company", "account", "market", "ad"],
  social: ["company", "account", "platform"], sites: ["company", "site"], seo: ["company", "site", "keyword", "window"]
};
function supplementReport(current, incoming, date) {
  if (current?.dataDate && incoming.dataDate && current.dataDate !== incoming.dataDate) return null;
  const next = structuredClone(current || blankReport());
  let changes = 0;
  for (const [section, fields] of Object.entries(supplementKeys)) {
    const key = (row) => fields.map((field) => ["ad", "keyword"].includes(field) ? normalize(row[field]).toLocaleLowerCase("tr-TR") : channelKey(row[field])).join("\0");
    for (const row of groupRows(incoming, section)) {
      if (groups[section].fields.some((field) => field.required && !isSet(row[field.key]))) continue;
      const matches = next[section].filter((item) => key(item) === key(row));
      if (!matches.length) {
        next[section].push({ ...row });
        changes++;
      } else if (matches.length === 1) {
        const missing = Object.entries(row).filter(([field, value]) => isSet(value) && !isSet(matches[0][field]));
        if (missing.length) {
          Object.assign(matches[0], Object.fromEntries(missing));
          changes++;
        }
      }
    }
  }
  if (!changes) return null;
  return { changes, report: { ...next, dataDate: next.dataDate || incoming.dataDate || measurementDate(next, date), savedAt: new Date().toISOString() } };
}
function validateReport(report) {
  for (const key of Object.keys(groups)) {
    const rows = key === "summary" ? [report.summary] : groupRows(report, key);
    for (const row of rows) {
      for (const field of groups[key].fields) {
        const value = normalize(row[field.key]);
        if (field.required && !value) return { key, row, message: `${groups[key].label} bölümünde “${field.label}” alanını doldurun.` };
        if (value && field.type === "number" && (!Number.isFinite(Number(value)) || Number(value) < 0 || (field.step === "1" && !Number.isInteger(Number(value))))) return { key, row, message: `${groups[key].label} bölümünde “${field.label}” için geçerli bir sayı girin.` };
        if (value && field.type === "url" && !validLink(value)) return { key, row, message: `${groups[key].label} bölümünde “${field.label}” için geçerli bir web bağlantısı girin.` };
      }
    }
  }
  const usedAccounts = new Set();
  for (const row of groupRows(report, "accounts")) {
    const key = adAccountKey(row);
    if (usedAccounts.has(key)) return { key: "accounts", row, message: "Aynı şirket, mecra ve hesap pazarı için tek bir hesap toplamı girin." };
    usedAccounts.add(key);
  }
  for (const row of groupRows(report, "ads")) {
    if (isSet(row.results) && !row.resultType) return { key: "ads", row, message: "Sonuç adedi girilen kampanyalarda sonuç türünü seçin." };
  }
  for (const row of groupRows(report, "kommo")) {
    const n = crmMetrics([row]);
    const classified = sumValues(["meta", "google", "organic", "unknown"].map((key) => rowNumber(row, key)));
    if (isSet(row.leads) && classified > Number(row.leads)) return { key: "kommo", row, message: `${row.company} için kaynaklardan gelen lead toplamı, girilen toplam lead sayısını aşıyor.` };
    if (n.leads !== null && n.converted > n.leads) return { key: "kommo", row, message: `${row.company} için bugün gelenlerden satışa dönen lead sayısı, gelen lead miktarını aşıyor.` };
  }
  return null;
}
