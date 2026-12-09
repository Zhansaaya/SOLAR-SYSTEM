import { Link } from 'react-router-dom'
import Reveal from './Reveal'
import { ArrowRightIcon } from './Icons'

export default function SectionHeading({ eyebrow, title, ru, text, link, linkLabel = 'View all' }: { eyebrow: string; title: string; ru?: string; text?: string; link?: string; linkLabel?: string }) {
  return (
    <Reveal className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow mb-4">{eyebrow}</p>
        <h2 className="font-display text-3xl font-light tracking-tight text-starlight sm:text-4xl lg:text-5xl">
          {title}
          {ru && <span className="ml-3 font-serif text-2xl italic text-muted/80 sm:text-3xl">{ru}</span>}
        </h2>
        {text && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{text}</p>}
      </div>
      {link && (
        <Link to={link} className="group inline-flex shrink-0 items-center gap-2 font-display text-sm text-ice">
          {linkLabel}
          <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  )
}
