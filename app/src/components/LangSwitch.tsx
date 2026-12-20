import { Languages } from 'lucide-react';
import { LANGS, lang, setLang } from '../i18n';

/* Language picker. Shown on the welcome screen, in the Menu and in Account. */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  return (
    <div className="row" role="radiogroup" aria-label="Language" style={{ gap: 6, flexWrap: 'wrap', alignItems: 'center' }} data-no-tr>
      {!compact && <Languages size={16} className="muted" aria-hidden="true" />}
      {LANGS.map((l) => (
        <button key={l.v} type="button" role="radio" aria-checked={lang === l.v} lang={l.v} dir={l.dir}
          className={`chip${lang === l.v ? ' on' : ''}`} style={{ minHeight: 36 }} onClick={() => setLang(l.v)}>
          {l.l}
        </button>
      ))}
    </div>
  );
}
