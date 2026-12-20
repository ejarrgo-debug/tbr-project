/* Lightweight runtime translation.
   The app is written in English. When another language is chosen, every
   English UI string on screen (text, placeholders, labels, toasts) is swapped
   for its translation from the dictionary, and new text React renders is
   translated as it appears. Unknown strings (names, posts people write) stay
   as they are. Changing language reloads the app so everything starts clean. */
import ar from './ar.json';

export type Lang = 'en' | 'ar';
export const LANGS: { v: Lang; l: string; dir: 'ltr' | 'rtl' }[] = [
  { v: 'en', l: 'English', dir: 'ltr' },
  { v: 'ar', l: 'العربية', dir: 'rtl' },
];
const DICTS: Partial<Record<Lang, Record<string, string>>> = { ar };
const KEY = 'tbr-lang';

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY) as Lang | null;
    if (saved && LANGS.some((l) => l.v === saved)) return saved;
  } catch { /* storage blocked */ }
  return 'en';
}

export const lang: Lang = initial();

export function setLang(next: Lang) {
  if (next === lang) return;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  location.reload();
}

const EM: Record<string, string> = { 'Abu Dhabi': 'أبوظبي', Dubai: 'دبي', Sharjah: 'الشارقة', Ajman: 'عجمان', 'Umm Al Quwain': 'أم القيوين', 'Ras Al Khaimah': 'رأس الخيمة', Fujairah: 'الفجيرة', 'Al Ain': 'العين' };

/* Patterns for strings that carry a name or number inside them. */
const PATTERNS: Partial<Record<Lang, [RegExp, (m: RegExpMatchArray) => string][]>> = {
  ar: [
    [/^Following (.+)$/, (m) => `تتابع ${m[1]}`],
    [/^Pin placed at (.+)\. Tap the map to move it onto the exact court\.$/, (m) => `تم وضع الدبوس عند ${m[1]}. اضغط على الخريطة لنقله إلى الملعب بالضبط.`],
    [/^TBR court · (.+)$/, (m) => `ملعب TBR · ${m[1]}`],
    [/^New event: (.+)$/, (m) => `فعالية جديدة: ${m[1]}`],
    [/^New group: (.+)$/, (m) => `مجموعة جديدة: ${m[1]}`],
    [/^New (\S*) ?run at (.+)$/, (m) => `مباراة ${m[1]} جديدة في ${m[2]}`],
    [/^Notifications, (\d+\+?) new$/, (m) => `الإشعارات، ${m[1]} جديدة`],
    [/^Challenge sent to (.+)$/, (m) => `تم إرسال التحدي إلى ${m[1]}`],
    [/^Provisional · (\d+)\/5$/, (m) => `مؤقت · ${m[1]}/5`],
    [/^Provisional ·$/, () => 'مؤقت ·'],
    [/^(\d+) of (\d+) done$/, (m) => `${m[1]} من ${m[2]} مكتملة`],
    [/^My posts · (\d+)$/, (m) => `منشوراتي · ${m[1]}`],
    [/^Shortlist · (\d+)$/, (m) => `القائمة المختصرة · ${m[1]}`],
    [/^(Challenges|Results)(?: \((\d+)\))?$/, (m) => `${m[1] === 'Challenges' ? 'التحديات' : 'النتائج'}${m[2] ? ` (${m[2]})` : ''}`],
    [/^(Abu Dhabi|Dubai|Sharjah|Ajman|Umm Al Quwain|Ras Al Khaimah|Fujairah|Al Ain) academy$/, (m) => `أكاديمية في ${EM[m[1]]}`],
    [/^(.+) · (\d+)y · (.+)$/, (m) => `${m[1]} · ${m[2]} سنة · ${EM[m[3]] ?? m[3]}`],
    [/^Posting as (.+)\. Promotions are free while TBR is launching, and you only see how many people saw it, never who\.$/, (m) => `تنشر باسم ${m[1]}. الترويج مجاني خلال فترة الإطلاق، وترى فقط عدد من شاهدوه، لا هوياتهم.`],
    [/^Built from your weakest coach-scored skills: (.+)\. About (\d+) minutes\.$/, (m) => `مبنية على أضعف مهاراتك حسب تقييم المدرب: ${m[1].split(', ').map((x) => dict?.[x] ?? x).join('، ')}. حوالي ${m[2]} دقيقة.`],
    [/^(.+) challenged (.+) to a 1v1$/, (m) => `${m[1]} تحدى ${m[2]} في 1 ضد 1`],
    [/^(.+) accepted your challenge\. Play it!$/, (m) => `${m[1]} قبل تحديك. العبها!`],
    [/^Confirm the result: (.+)$/, (m) => `أكّد النتيجة: ${m[1]}`],
    [/^(.+) wants to be friends$/, (m) => `${m[1]} يريد أن يكون صديقك`],
    [/^(.+) requested a trial: (.+)$/, (m) => `${m[1]} طلب تجربة: ${m[2]}`],
    [/^(.+) confirmed your trial: (.+)$/, (m) => `${m[1]} أكد تجربتك: ${m[2]}`],
    [/^(.+) requested a session: (.+)$/, (m) => `${m[1]} طلب حصة: ${m[2]}`],
    [/^(.+) (confirmed|declined|completed) your session: (.+)$/, (m) => `${m[1]} ${m[2] === 'confirmed' ? 'أكد' : m[2] === 'declined' ? 'رفض' : 'أنهى'} حصتك: ${m[3]}`],
    [/^(.+) says they train at your academy$/, (m) => `${m[1]} يقول إنه يتدرب في أكاديميتك`],
    [/^(\d+)\/(\d+) (joined|entered)(.*)$/, (m) => `${m[1]}/${m[2]} ${m[3] === 'joined' ? 'منضم' : 'مسجّل'}${m[4].replace(' rating', ' تصنيف')}`],
    [/^Step (\d+) of (\d+)$/i, (m) => `الخطوة ${m[1]} من ${m[2]}`],
    [/^(\d+) spots? left$/, (m) => `${m[1]} أماكن متبقية`],
    [/^Host (.+)$/, (m) => `المضيف ${m[1]}`],
    [/^Watch on (.+)$/, (m) => `شاهد على ${m[1]}`],
    [/^Win ([+-]?\d+), lose ([+-]?\d+) rating points against (.+)\.$/, (m) => `الفوز ${m[1]}، الخسارة ${m[2]} نقطة تصنيف أمام ${m[3]}.`],
  ],
};

const dict = DICTS[lang];
const pats = PATTERNS[lang] ?? [];

export function t(s: string): string {
  if (!dict) return s;
  const k = s.trim();
  if (!k) return s;
  let v = dict[k];
  if (v === undefined) for (const [re, f] of pats) { const m = k.match(re); if (m) { v = f(m); break; } }
  if (v === undefined) return s;
  return s.replace(k, v);
}

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const written = new WeakMap<Node, string>();
const writtenAttr = new WeakMap<Element, Record<string, string>>();
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'svg']);

function skip(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.hasAttribute('data-no-tr') || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function doText(n: Text) {
  const cur = n.nodeValue ?? '';
  if (written.get(n) === cur) return;
  if (skip(n.parentElement)) return;
  const next = t(cur);
  written.set(n, next);
  if (next !== cur) n.nodeValue = next;
}

function doAttrs(el: Element) {
  const mine = writtenAttr.get(el) ?? {};
  for (const a of ATTRS) {
    const cur = el.getAttribute(a);
    if (cur == null || mine[a] === cur) continue;
    const next = t(cur);
    mine[a] = next;
    if (next !== cur) el.setAttribute(a, next);
  }
  if (el instanceof HTMLInputElement && (el.type === 'submit' || el.type === 'button') && el.value) {
    const next = t(el.value); if (next !== el.value) el.value = next;
  }
  writtenAttr.set(el, mine);
}

function walk(root: Node) {
  if (root.nodeType === 3) return doText(root as Text);
  if (root.nodeType !== 1) return;
  const el = root as Element;
  if (skip(el)) return;
  doAttrs(el);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) doText(n as Text); else doAttrs(n as Element);
  }
}

export function startTranslation() {
  const meta = LANGS.find((l) => l.v === lang)!;
  document.documentElement.lang = lang;
  document.documentElement.dir = meta.dir;
  if (!dict) return;
  walk(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target as Text);
      else if (m.type === 'attributes') doAttrs(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

/* Locale for dates and times: Arabic month and day names, Western digits. */
export const LOCALE = lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB';
