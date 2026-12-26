import Link from 'next/link';
import Desk from '@/components/desk/Desk';
import { experience, offClock } from '@/content/experience';
import { profile } from '@/content/profile';
import { papers, products } from '@/content/works';
import { posts } from '@/content/writing';
import s from './home.module.css';

const month = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const places = [...new Set(products.map(w => w.place))];

// The desk, then the same works as plain links, the papers, the writing, and who made all this.
export default function Home() {
  const [user, domain] = profile.email.split('@');
  return (
    <main id="main">
      <Desk />
      <div className={s.page}>
        <section id="work" className={s.section} aria-labelledby="work-h">
          <h2 id="work-h">Work</h2>
          <div>
            {places.map(p => (
              <div key={p} className={s.group}>
                <h3>{p}</h3>
                <ul className={s.rows}>
                  {products
                    .filter(w => w.place === p)
                    .map(w => (
                      <li key={w.id}>
                        <Link href={w.href} transitionTypes={['nav-forward']}>
                          <b>{w.name}</b>
                          <span>{w.short}</span>
                          <time>{w.year}</time>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="papers" className={s.section} aria-labelledby="papers-h">
          <h2 id="papers-h">Papers and a patent</h2>
          <ul className={s.papers}>
            {papers.map(w => (
              <li key={w.id}>
                <Link href={w.href} transitionTypes={['nav-forward']}>
                  <b>{w.paper!.title}</b>
                </Link>
                <span>{w.short}</span>
                <small>
                  {w.paper!.venue}. {w.paper!.authors.split(',')[0]}.
                </small>
              </li>
            ))}
          </ul>
        </section>

        <section id="writing" className={s.section} aria-labelledby="writing-h">
          <h2 id="writing-h">Writing</h2>
          <div>
            <ul className={s.posts}>
              {posts.slice(0, 5).map(p => (
                <li key={p.slug}>
                  <Link href={`/writing/${p.slug}/`} transitionTypes={['nav-forward']}>
                    <b>{p.title}</b>
                    <time dateTime={p.date}>{month(p.date)}</time>
                  </Link>
                </li>
              ))}
            </ul>
            <p className={s.more}>
              <Link href="/writing/">All {posts.length} posts</Link>
            </p>
          </div>
        </section>

        <section id="about" className={s.section} aria-labelledby="about-h">
          <h2 id="about-h">About</h2>
          <div>
            <div className={s.words}>
              {profile.about.map(t => (
                <p key={t}>{t}</p>
              ))}
            </div>
            <ul className={s.jobs}>
              {experience.map(e => (
                <li key={e.place}>
                  <h3>{e.place}</h3>
                  <p>
                    <b>{e.role}</b>
                    <time>{e.when}</time>
                    <span>{e.what}</span>
                  </p>
                </li>
              ))}
            </ul>
            <h3 className={s.holes}>Rabbit holes, not hobbies</h3>
            <dl className={s.off}>
              {offClock.map(([field, poke]) => (
                <div key={field}>
                  <dt>{field}</dt>
                  <dd>{poke}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contact" className={s.section} aria-labelledby="contact-h">
          <h2 id="contact-h">Contact</h2>
          <div>
            <a className={s.mail} href={`mailto:${profile.email}`}>
              {user}
              <wbr />@{domain}
            </a>
            <p className={s.links}>
              {profile.links.map(([label, href]) => (
                <a key={href} href={href} target="_blank" rel="noreferrer me">
                  {label}
                </a>
              ))}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
