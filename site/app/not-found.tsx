import Link from 'next/link';
import Paper from '@/components/page/Paper';
import p from '@/components/page/page.module.css';

export default function NotFound() {
  return (
    <Paper>
      <header className={p.head}>
        <h1>That page isn’t here.</h1>
        <p className={p.lede}>
          Try <Link href="/">the home page</Link>, or the <Link href="/#work">list of everything I’ve worked on</Link>.
        </p>
      </header>
    </Paper>
  );
}
