// A small drawn screen: one step of how a product works. The desk (three's CSS3D layer) and the work
// pages both render it from this one function, so the two can't drift apart.
export type Item =
  | { row: [string, string]; bad?: boolean }
  | { say: string; me?: boolean; bad?: boolean; mark?: boolean }
  | { add: string }
  | { del: string }
  | { code: string };

/** `key` is the last screen of a set: filled with the work's colour. */
export type Screen = { title: string; key?: boolean; items: Item[] };

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const screenHtml = ({ title, items }: Screen) =>
  `<h3>${esc(title)}</h3>` +
  items
    .map(i => {
      if ('row' in i) return `<p class="r${i.bad ? ' bad' : ''}"><b>${esc(i.row[0])}</b><span>${esc(i.row[1])}</span></p>`;
      if ('say' in i) return `<p class="q${i.me ? ' me' : ''}${i.bad ? ' bad' : ''}${i.mark ? ' mark' : ''}">${esc(i.say)}</p>`;
      if ('add' in i) return `<p class="add">${esc(i.add)}</p>`;
      if ('del' in i) return `<p class="del">${esc(i.del)}</p>`;
      return `<p class="code">${esc(i.code)}</p>`;
    })
    .join('');
