import Link from 'next/link';
import Paper from '@/components/page/Paper';
import { screenNote, works, type Work } from '@/content/works';
import { screenHtml } from '@/lib/screens';
import s from './WorkPage.module.css';

/** One work: what it is, how it works in four screens, what was hard, and Kartik's part in it. */
export default function WorkPage({ w }: { w: Work }) {
  const next = works[(works.indexOf(w) + 1) % works.length];
  return (
    <Paper>
      <article style={{ '--c': w.color } as React.CSSProperties}>
        <header className={s.head}>
          <h1>{w.name}</h1>
          <p className={s.what}>{w.what}</p>
          <p className={s.where}>{w.paper ? w.paper.venue : `${w.place}, ${w.year}`}</p>
        </header>
        <ol className={s.steps}>
          {w.steps.map(x => (
            <li key={x.line}>
              <div className={`screen${x.screen.key ? ' key' : ''}`} dangerouslySetInnerHTML={{ __html: screenHtml(x.screen) }} />
              <h2>{x.line}</h2>
              <p>{x.more}</p>
            </li>
          ))}
        </ol>
        <p className={s.note}>{screenNote(w)}.</p>
        <div className={s.about}>
          {w.paper && (
            <section>
              <h2>The {w.paper.venue.startsWith('US patent') ? 'patent' : 'paper'}</h2>
              <p>
                <strong>{w.paper.title}</strong>. {w.paper.venue}.
              </p>
              <p>{w.paper.authors}</p>
            </section>
          )}
          <section>
            <h2>The hard part</h2>
            <p>{w.hard}</p>
          </section>
          <section>
            <h2>My part</h2>
            <p>
              {w.mine} {w.by}
            </p>
            {w.links.length > 0 && (
              <p className={s.links}>
                {w.links.map(([label, href]) => (
                  <a key={href} href={href} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                ))}
              </p>
            )}
          </section>
        </div>
        <p className={s.next}>
          <Link href="/#work">All the work</Link>
          <Link href={next.href} transitionTypes={['nav-forward']}>
            Next: {next.name}
          </Link>
        </p>
      </article>
    </Paper>
  );
}
