// Abfallkalender 2027, Zornheim (KAW Mainz-Bingen, Stand 11.12.2026). Daten: MMTT je Tonne.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
const WHITE = "#FFFFFF";
const KINDS = {
  R: { name: "Restmüll", short: "Restmüll", bg: P("#4B5563", "#3B424C"), ink: WHITE,
    raw: "0105 0119 0202 0216 0302 0316 0331 0413 0427 0511 0525 0608 0622 0706 0720 0803 0817 0831 0914 0928 1012 1026 1109 1123 1207 1221" },
  B: { name: "Bio", short: "Bio", bg: P("#7A4A21", "#5E3818"), ink: WHITE,
    raw: "0112 0126 0209 0223 0309 0322 0406 0420 0504 0519 0602 0615 0629 0713 0727 0810 0824 0907 0921 1005 1019 1102 1116 1130 1214 1228" },
  G: { name: "Gelb + Papier", short: "Gelb + Papier", bg: P("#F5C400", "#7A6200"), ink: P("#2B2200", WHITE),
    raw: "0102 0115 0129 0212 0226 0312 0325 0409 0423 0508 0522 0605 0618 0702 0716 0730 0813 0827 0910 0924 1008 1022 1105 1119 1203 1217 1231" },
  S: { name: "Problemmüllbus", short: "Problemmüll", bg: P("#D92B3A", "#8F1D28"), ink: WHITE,
    raw: "0107 0109 0204 0213 0304 0320 0408 0424 0513 0605 0610 0708 0710 0805 0814 0909 0918 1007 1023 1111 1127 1209" },
};
const ORDER = ["R", "B", "G", "S"], WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const ALL = ORDER.flatMap(k => KINDS[k].raw.split(" ").map(s => ({ k, day: dayAt(2027, +s.slice(0, 2), +s.slice(2)) })))
  .sort((a, b) => a.day - b.day || ORDER.indexOf(a.k) - ORDER.indexOf(b.k));

const GROUND = P("#FFFFFF", "#1C1C1E"), INK = P("#1A1A1A", "#F2F2F2"), GRAY = P("#1A1A1AB3", "#F2F2F2B3");
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, lineLimit: 1, ...o });
const root = (bg = GROUND, ink = INK) => ({ containerBackground: { linear: [bg, bg] }, tint: ink, color: ink, lineGap: 3, padding: 4, ...FULL });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const view = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone);
  const events = ALL.filter(e => e.day >= today).map(e => ({ ...e, n: e.day - today, kind: KINDS[e.k] }));
  const per = ORDER.map(k => events.find(e => e.k === k)).filter(Boolean).sort((a, b) => a.day - b.day);
  return { events, per, next: events[0] };
};
const dateText = day => { const p = partsOf(day); return WD[p.weekday] + " " + p.n + "." + p.month + "."; };
const heroText = n => (n === 0 ? "Heute" : n === 1 ? "Morgen" : n + " Tage");
const relText = n => (n === 0 ? "heute" : n === 1 ? "morgen" : n + " T.");
const dim = ink => ({ color: ink, opacity: 0.8 });

// Das Schild: die nächste Tonne in ihrer Farbe.
const sign = (e, o = {}) => VStack({ align: "leading", spacing: 0, padding: 12, background: e.kind.bg, cornerRadius: "concentric", ...o },
  t(e.kind.short, 13, "semibold", { color: e.kind.ink, minScale: 0.8 }),
  Spacer(),
  t(heroText(e.n), 28, "bold", { color: e.kind.ink, accentable: true, contentTransition: "numericText", minScale: 0.8 }),
  t(dateText(e.day), 15, "regular", { color: dim(e.kind.ink) }));
const band = (e, o = {}) => HStack({ spacing: 12, padding: 12, height: 72, background: e.kind.bg, cornerRadius: "concentric", maxWidth: "infinity", ...o },
  VStack({ align: "leading", spacing: 8, ...LEFT }, t(e.kind.name, 15, "semibold", { color: e.kind.ink }), t(dateText(e.day), 15, "regular", { color: dim(e.kind.ink) })),
  t(heroText(e.n), 28, "bold", { color: e.kind.ink, accentable: true, contentTransition: "numericText" }));
const row = (e, h) => HStack({ spacing: 12, height: h, maxWidth: "infinity", frameAlign: "bottom" },
  Circle({ fill: e.kind.bg, width: 12, height: 12 }),
  t(e.kind.name, 13, "semibold", LEFT),
  t(dateText(e.day) + " · " + relText(e.n), 13, "regular", { color: GRAY, monospacedDigit: true, width: 116, frameAlign: "trailing", textAlign: "trailing" }));
const list = (title, rows, h) => List({ id: "termine", spacing: 0 }, Header({ height: 32 }, t(title, 17, "semibold", LEFT)), rows.map(e => row(e, h)));
const fitRows = room => room / Math.min(7, Math.max(1, Math.floor(room / 34)));
const empty = () => VStack({ ...root(), spacing: 8, align: "center" }, Icon("calendar", { font: 28, style: "duotone", color: GRAY }), t("Kalender 2027 abgelaufen", 15, "semibold", { minScale: 0.8 }));

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const { next } = view(ctx); return !!next && next.n <= 1; },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, { events, per, next } = view(ctx);
    if (!next) return empty();
    const k = next.kind;
    if (f === "small") return VStack({ ...root(k.bg, k.ink), align: "leading", spacing: 0 },
      t("Müllabfuhr", 13, "regular", { color: dim(k.ink) }), t(k.short, 15, "semibold", { color: k.ink }), Spacer(),
      t(heroText(next.n), 28, "bold", { color: k.ink, accentable: true, contentTransition: "numericText", minScale: 0.8 }),
      t(dateText(next.day), 15, "regular", { color: dim(k.ink) }));
    if (f === "medium") return HStack({ ...root(), spacing: 12, align: "top" }, sign(next, { width: 128, maxHeight: "infinity" }),
      VStack({ align: "leading", spacing: 14, ...LEFT }, per.filter(e => e !== next).slice(0, 2).map(e => HStack({ spacing: 8, ...LEFT },
        Circle({ fill: e.kind.bg, width: 10, height: 10 }),
        VStack({ align: "leading", spacing: 6, ...LEFT }, t(e.kind.short, 13, "semibold", LEFT), t(dateText(e.day) + " · " + relText(e.n), 13, "regular", { color: GRAY, monospacedDigit: true }))))));
    const bins = [t("Nächster Termin je Tonne", 13, "regular", { color: GRAY, height: 24, ...LEFT }), ...per.map(e => row(e, 32))];
    const binsH = 24 + per.length * 32;
    if (f === "extraWide") {
      const col = (W - 72) / 2, Hc = H - 40, rest = events.slice(1, 15);
      return HStack({ ...root(), spacing: 32, align: "top" },
        VStack({ align: "leading", spacing: 12, width: col }, band(next), VStack({ align: "leading", spacing: 0, ...LEFT }, bins)),
        VStack({ align: "leading", spacing: 0, width: col, height: Hc }, list("Danach", rest, fitRows(Hc - 32))));
    }
    const Hc = H - 40, top = 84, extra = f === "extraLarge" ? binsH + 12 : 0;
    const rh = fitRows(Hc - top - extra - 32);
    return VStack({ ...root(), spacing: 0, align: "leading" }, band(next), VStack({ height: 12 }),
      extra ? VStack({ align: "leading", spacing: 0, height: binsH, margin: { bottom: 12 }, ...LEFT }, bins) : null,
      list("Danach", events.slice(1, 15), rh));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const { next } = view(ctx); return next ? VStack({ spacing: 0 }, Icon("trash", { font: 17 }), t(next.n === 0 ? "heute" : next.n === 1 ? "morgen" : next.n + " T.", 13, "semibold", { minScale: 0.6 })) : Icon("calendar", { font: 20 }); },
    rectangular: ctx => { const { next, events } = view(ctx); if (!next) return t("Kalender abgelaufen", 15, "semibold"); const s = events.find(e => e.k !== next.k && e.day > next.day) ?? events[1];
      return VStack({ align: "leading", spacing: 0, ...LEFT }, t(next.kind.name, 15, "semibold"), t(dateText(next.day) + " · " + relText(next.n), 15, "regular"), s ? t("Dann: " + s.kind.short, 15, "regular", { color: "secondary" }) : null); },
    inline: ctx => { const { next } = view(ctx); return t(next ? next.kind.short.replace(" + ", "+") + " " + (next.n < 2 ? relText(next.n) : "in " + next.n + " T.") : "Kein Termin", 15, "regular", { minScale: 0.6 }); },
  },
};
