'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { profile } from '@/content/profile';
import { screenNote, workById, works } from '@/content/works';
import { isCompact } from './compact';
import type { Desk as Engine } from './engine';
import s from './Desk.module.css';

/**
 * The home page's first screen: every work as a chip on a desk. Hover names one; a click opens it into the
 * four screens that explain it. The list under it holds the same works as plain links, so nothing here is
 * the only way to anything: without WebGL or JavaScript the desk is simply not there.
 */
export default function Desk() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine>(null);
  const back = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const keys = useRef(false);
  const [on, setOn] = useState('epoch');
  const [open, setOpen] = useState<string | null>(null);
  const [step, setStep] = useState(-1);
  const [state, setState] = useState<'wait' | 'ready' | 'off'>('wait');

  const pick = useCallback((id: string) => {
    setOn(id);
    setOpen(id);
    setStep(isCompact() ? 0 : -1);
    // Bring the whole desk back into view first, if the page has scrolled past part of it.
    const box = section.current!.getBoundingClientRect();
    if (isCompact()) scrollBy({ top: Math.min(0, box.bottom - innerHeight), behavior: 'instant' });
    else if (box.top < -40) scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const close = useCallback(() => {
    setOpen(null);
    setStep(-1);
  }, []);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { createDesk } = await import('./engine');
        const css = getComputedStyle(document.documentElement);
        const [font, mono] = ['--font-geist', '--font-mono'].map(v => css.getPropertyValue(v).trim());
        await Promise.all([document.fonts.load(`560 40px ${font}`), document.fonts.load(`500 20px ${mono}`)]);
        if (dead) return;
        engine.current = createDesk({
          section: section.current!,
          stage: stage.current!,
          canvas: canvas.current!,
          layer: layer.current!,
          panel: panel.current!,
          intro: intro.current!,
          works,
          font,
          mono,
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onSelect: setOn,
          onOpen: pick,
          onClose: close,
          onStep: setStep,
        });
        engine.current.select('epoch');
        setState('ready');
      } catch {
        if (!dead) setState('off'); // no WebGL: the list below has everything
      }
    })();
    return () => {
      dead = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [pick, close]);

  useEffect(() => engine.current?.select(on), [on]);
  useEffect(() => {
    engine.current?.setOpen(open);
    if (!keys.current) return;
    if (open) back.current?.focus({ preventScroll: true });
    else opener.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => engine.current?.focus(step), [step]);
  // A phone's open chip covers the page: hold the scroll until it is put back.
  useEffect(() => {
    if (!open || !isCompact()) return;
    document.documentElement.style.overflow = 'hidden';
    return () => void (document.documentElement.style.overflow = '');
  }, [open]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      keys.current = true;
      if (e.key === 'Escape') close();
    };
    const mouse = () => void (keys.current = false);
    addEventListener('keydown', key, true);
    addEventListener('pointerdown', mouse, true);
    return () => {
      removeEventListener('keydown', key, true);
      removeEventListener('pointerdown', mouse, true);
    };
  }, [close]);

  const w = workById[open ?? on];
  return (
    <section ref={section} className={s.desk} data-state={state} data-open={open ? '' : undefined} aria-label="The desk">
      <div ref={stage} className={s.stage}>
        <canvas ref={canvas} aria-hidden />
        <div ref={layer} className={s.layer} aria-hidden />
        <div ref={panel} className={s.panel} style={{ '--c': w.color } as React.CSSProperties}>
          <h2>{w.name}</h2>
          <p className={s.what}>{w.what}</p>
          <p className={s.short}>{w.short}</p>
          {open ? (
            <>
              <ol onPointerLeave={e => e.pointerType !== 'touch' && !isCompact() && setStep(-1)}>
                {w.steps.map((x, i) => (
                  <li key={x.line}>
                    <button
                      aria-pressed={step === i}
                      onPointerEnter={e => e.pointerType !== 'touch' && setStep(i)}
                      onFocus={() => keys.current && setStep(i)}
                      onClick={() => setStep(i)}
                    >
                      {x.line}
                    </button>
                  </li>
                ))}
              </ol>
              <div className={s.acts}>
                <Link href={w.href}>More about it</Link>
                <button ref={back} onClick={close}>
                  Put it back
                </button>
              </div>
              <small>{screenNote}</small>
            </>
          ) : (
            <div className={s.acts}>
              <button ref={opener} onClick={() => pick(on)}>
                Open it up
              </button>
              <Link href={w.href}>More about it</Link>
            </div>
          )}
        </div>
      </div>
      <div ref={intro} className={s.intro}>
        <h1>{profile.fullName}</h1>
        <p>
          AI engineer at Future AGI in Bangalore. These are the things I’ve built and studied. <span className={s.cue}>Pick one up.</span>
        </p>
        <nav aria-label="Site">
          <a href="#work">Work</a>
          <a href="#papers">Papers</a>
          <a href="#writing">Writing</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
      <ul className={s.keys} aria-label="Open a chip">
        {works.map(x => (
          <li key={x.id}>
            <button onFocus={() => !open && setOn(x.id)} onClick={() => pick(x.id)}>
              {x.name}
            </button>
          </li>
        ))}
      </ul>
      <noscript>
        <style>{`.${s.stage},.${s.keys},.${s.cue}{display:none!important}.${s.desk}{height:auto!important;min-height:0!important}.${s.intro}{position:static!important;width:auto!important;max-width:40em;padding:48px var(--gutter) 0}`}</style>
      </noscript>
    </section>
  );
}
