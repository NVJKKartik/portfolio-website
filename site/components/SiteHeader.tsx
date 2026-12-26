import Link from 'next/link';
import { profile } from '@/content/profile';
import s from './SiteHeader.module.css';

const NAV = [
  ['Work', '/#work'],
  ['Papers', '/#papers'],
  ['Writing', '/#writing'],
  ['About', '/#about'],
  ['Contact', '/#contact'],
] as const;

/** The header of every page but the home page, where the desk carries its own. */
export default function SiteHeader({ current }: { current?: string }) {
  return (
    <header className={s.bar}>
      <Link href="/" className={s.name}>
        {profile.fullName}
      </Link>
      <nav aria-label="Site">
        {NAV.map(([label, href]) => (
          <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
