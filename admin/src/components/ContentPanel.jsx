// Text & lists editor, built entirely from the backend schema.
import { useEffect, useState } from 'react'
import { confirmDiscard } from '../lib/unsaved.js'
import SettingsForm from './SettingsForm.jsx'
import CollectionEditor from './CollectionEditor.jsx'

export default function ContentPanel({ tab, title, intro, schema, content, onSettingsSaved, onListChanged, call }) {
  const pages = schema.pages.filter((p) => p.tab === tab)
  const [pageId, setPageId] = useState(() => {
    const fromHash = location.hash.split('/')[1]
    return pages.some((p) => p.id === fromHash) ? fromHash : pages[0]?.id
  })
  const page = pages.find((p) => p.id === pageId) ?? pages[0]

  useEffect(() => {
    if (pages.length > 1 && page) history.replaceState(null, '', `#${tab}/${page.id}`)
  }, [tab, page, pages.length])

  if (!page) return <p className="text-ivory/50">Nothing to edit here.</p>

  const groups = Object.entries(schema.settings).filter(([, g]) => g.page === page.id)
  const lists = Object.entries(schema.collections).filter(([, c]) => c.page === page.id)

  const goTo = (id) => {
    if (id === page.id || !confirmDiscard()) return
    setPageId(id)
    window.scrollTo(0, 0)
  }

  const editors = (
    <div className="flex flex-col gap-8 min-w-0">
      <div>
        <h1 className="text-3xl text-ivory">{pages.length > 1 ? page.label : title}</h1>
        {(page.help || intro) && (
          <p className="text-ivory/55 mt-2 text-sm leading-relaxed max-w-2xl">{page.help || intro}</p>
        )}
      </div>
      {groups.map(([key, group]) => (
        <SettingsForm
          key={key}
          groupKey={key}
          group={group}
          showTitle={group.label !== (pages.length > 1 ? page.label : title)}
          values={content.settings[key]}
          onSaved={onSettingsSaved}
          call={call}
        />
      ))}
      {lists.map(([key, def]) => (
        <CollectionEditor
          key={key}
          name={key}
          def={def}
          items={content.collections[key] || []}
          onChange={onListChanged}
          call={call}
        />
      ))}
    </div>
  )

  if (pages.length === 1) return <div className="max-w-4xl">{editors}</div>

  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_1fr]">
      <nav aria-label={`${title} sections`} className="lg:sticky lg:top-24 self-start">
        <p className="text-[10px] uppercase tracking-[0.25em] text-gold mb-3 hidden lg:block">{title}</p>
        <ul className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-1 px-1">
          {pages.map((p) => (
            <li key={p.id} className="shrink-0">
              <button
                onClick={() => goTo(p.id)}
                aria-current={p.id === page.id ? 'page' : undefined}
                className={`w-full text-left px-3 py-2 text-sm border-l-2 transition-colors gold-ring whitespace-nowrap ${
                  p.id === page.id
                    ? 'border-gold text-gold bg-gold/5'
                    : 'border-transparent text-ivory/60 hover:text-ivory hover:border-gold/30'
                }`}
              >
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="max-w-4xl min-w-0">{editors}</div>
    </div>
  )
}
