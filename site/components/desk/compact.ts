/** Phones, and tablets held upright: the desk scrolls and shows one screen at a time. Desk.module.css repeats this query. */
export const isCompact = () => matchMedia('(max-width: 759px), (max-width: 999px) and (orientation: portrait)').matches;
