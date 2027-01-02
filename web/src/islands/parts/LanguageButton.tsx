// Switches the interface between English and Portuguese (REQ-CONT-09).
import { changeLanguage, getLang, LANGUAGES, type Lang } from "../../i18n";

export default function LanguageButton() {
  const other: Lang = getLang() === "pt" ? "en" : "pt";
  const label = other === "pt" ? "Ver em português" : "Read in English";
  return (
    <button
      type="button"
      lang={other}
      onClick={() => changeLanguage(other)}
      aria-label={`${other.toUpperCase()}: ${label}`}
      title={LANGUAGES[other]}
      className="grid h-11 w-11 place-items-center rounded-full text-base font-bold hover:bg-black/10"
    >
      {other.toUpperCase()}
    </button>
  );
}
