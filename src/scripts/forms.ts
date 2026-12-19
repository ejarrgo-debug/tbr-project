/**
 * Progressive form handler for every <form data-tbr-form>.
 * - Validates with native constraint validation and shows inline messages.
 * - POSTs JSON to data-endpoint when configured (Formspree-compatible).
 * - Otherwise falls back to a pre-filled email to data-mailto.
 * - Drops submissions that fill the hidden honeypot field.
 */
type Status = 'success' | 'error' | 'info';

function setStatus(form: HTMLFormElement, type: Status, msg: string) {
  const el = form.querySelector<HTMLElement>('[data-status]');
  if (!el) return;
  el.hidden = false;
  el.dataset.type = type;
  el.textContent = msg;
  el.focus?.();
}

function serialize(form: HTMLFormElement) {
  const data: Record<string, string> = {};
  const fd = new FormData(form);
  for (const [k, v] of fd.entries()) {
    if (k === '_hp') continue;
    data[k] = data[k] ? `${data[k]}, ${v}` : String(v);
  }
  return data;
}

const M = {
  en: { req: 'This field is required.', invalid: 'Please enter a valid value.', thanks: 'Thank you.', touch: 'Thank you. We will be in touch.', sending: 'Sending…', mail: (to: string) => `Your email app should open with your message ready to send to ${to}.`, fail: (to: string) => `Something went wrong. Please try again or email ${to}.` },
  ar: { req: 'هذا الحقل مطلوب.', invalid: 'يرجى إدخال قيمة صحيحة.', thanks: 'شكرًا لك.', touch: 'شكرًا لك. سنتواصل معك قريبًا.', sending: 'جارٍ الإرسال…', mail: (to: string) => `سيُفتح تطبيق البريد ورسالتك جاهزة للإرسال إلى ${to}.`, fail: (to: string) => `حدث خطأ ما. حاول مرة أخرى أو راسلنا على ${to}.` },
};
const msg = () => (document.documentElement.lang === 'ar' ? M.ar : M.en);

function showErrors(form: HTMLFormElement) {
  let first: HTMLElement | null = null;
  form.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((input) => {
    const err = form.querySelector<HTMLElement>(`[data-error-for="${input.name}"]`);
    if (!err) return;
    if (!input.validity.valid) {
      err.textContent = input.validity.valueMissing
        ? msg().req
        : input.validity.typeMismatch
          ? msg().invalid
          : input.validationMessage;
      input.setAttribute('aria-invalid', 'true');
      first ??= input;
    } else {
      err.textContent = '';
      input.removeAttribute('aria-invalid');
    }
  });
  (first as HTMLElement | null)?.focus();
}

export function initForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-tbr-form]').forEach((form) => {
    form.noValidate = true;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) return showErrors(form);
      showErrors(form);

      const hp = form.querySelector<HTMLInputElement>('input[name="_hp"]');
      if (hp && hp.value) return setStatus(form, 'success', form.dataset.success || msg().thanks);

      const data = serialize(form);
      const endpoint = form.dataset.endpoint;
      const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');

      if (!endpoint) {
        const to = form.dataset.mailto || '';
        const subject = `[TBR] ${form.dataset.subject || 'Website enquiry'}`;
        const body = Object.entries(data)
          .map(([k, v]) => `${k.replace(/_/g, ' ').toUpperCase()}: ${v}`)
          .join('\n');
        window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        return setStatus(form, 'info', msg().mail(to));
      }

      try {
        if (btn) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.textContent = msg().sending; }
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...data, _form: form.dataset.subject || form.id, _page: location.pathname }),
        });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        setStatus(form, 'success', form.dataset.success || msg().touch);
      } catch {
        setStatus(form, 'error', msg().fail(form.dataset.mailto || ''));
      } finally {
        if (btn) { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
      }
    });
  });
}
