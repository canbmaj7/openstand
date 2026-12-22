import { useT } from '../i18n'
import { STYLES, type StyleDefinition } from '../styles'

const GROUPS = [
  { label: 'styles.jazz', families: ['jazz'] },
  { label: 'styles.latin', families: ['latin'] },
  { label: 'styles.pop', families: ['pop', 'funk'] },
  { label: 'styles.world', families: ['world'] },
] as const

/** The options of a style menu, by the kind of music; the player's own styles come last. */
export function StyleOptions({ extra = [] }: { extra?: Pick<StyleDefinition, 'id' | 'name'>[] }) {
  const t = useT()
  const option = (s: Pick<StyleDefinition, 'id' | 'name'>) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  )
  return (
    <>
      {GROUPS.map(({ label, families }) => (
        <optgroup key={label} label={t(label)}>
          {STYLES.filter((s) => (families as readonly string[]).includes(s.family)).map(option)}
        </optgroup>
      ))}
      {extra.length > 0 && <optgroup label={t('styleLab.myStylesGroup')}>{extra.map(option)}</optgroup>}
    </>
  )
}
