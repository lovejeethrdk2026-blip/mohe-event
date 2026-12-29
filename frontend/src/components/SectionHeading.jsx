/** Section name, title and introduction, all edited in the admin app. */
export default function SectionHeading({ eyebrow, title, description, align = 'left' }) {
  return (
    <div className={`flex flex-col gap-5 max-w-3xl ${align === 'center' ? 'mx-auto items-center text-center' : ''}`}>
      {eyebrow && <p className="caps text-bronze">{eyebrow}</p>}
      <h2 className="heading">{title}</h2>
      {description && <p className="text-lg max-w-xl">{description}</p>}
    </div>
  )
}
