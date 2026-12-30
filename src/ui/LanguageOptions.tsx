import { isByPeople, LANGUAGES, useT } from '../i18n'

/** The languages of a language menu, each by its own name: those people have worked on, then the machine translations. */
export function LanguageOptions() {
  const t = useT()
  const group = (label: string, byPeople: boolean) => (
    <optgroup label={label}>
      {LANGUAGES.filter((l) => isByPeople(l.code) === byPeople).map((l) => (
        <option key={l.code} value={l.code} lang={l.code}>
          {l.name}
        </option>
      ))}
    </optgroup>
  )
  return (
    <>
      {group(t('language.people'), true)}
      {group(t('language.machine'), false)}
    </>
  )
}
