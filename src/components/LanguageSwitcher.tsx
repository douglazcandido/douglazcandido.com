import { LANGS, LANG_META, useI18n } from "../i18n/context";
import PillGroup from "./PillGroup";

/** EN / ES / PT selector, as a capsule with a sliding pill under the active language (like the career tabs). */
export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <PillGroup activeKey={lang} role="group" aria-label={t.a11y.language} introDelay={220}>
      {LANGS.map((code) => {
        const isActive = lang === code;
        return (
          <button
            key={code}
            type="button"
            lang={LANG_META[code].htmlLang}
            title={LANG_META[code].name}
            aria-label={LANG_META[code].name}
            aria-pressed={isActive}
            data-pill-active={isActive}
            onClick={() => setLang(code)}
            className={`relative inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-3 text-[13px] leading-none font-medium tracking-[0.01em] transition-colors duration-300 motion-reduce:transition-none text-neutral-400 hover:bg-accent/10 hover:text-neutral-100 data-[under=true]:text-on-accent data-[under=true]:hover:bg-transparent data-[under=true]:hover:text-on-accent`}
          >
            {LANG_META[code].label}
          </button>
        );
      })}
    </PillGroup>
  );
}
