const svg = (s: number, body: string, vb = '0 0 40 40') => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="${vb}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const ICON: Record<string, string> = {
  bel: svg(34, '<path d="M20 5c-7 0-10 5-10 11v7l-4 6h28l-4-6v-7c0-6-3-11-10-11z" fill="#F2B632"/><path d="M16 33a4 4 0 0 0 8 0" stroke="#F2B632" stroke-width="3"/>'),
  daftar: svg(34, '<rect x="8" y="6" width="24" height="29" rx="3" fill="#F2B632"/><path d="M13 15l3 3 5-6M13 26l3 3 5-6" stroke="#17463A" stroke-width="3"/>'),
  jeda: svg(28, '<path d="M14 9v22M26 9v22" stroke="#F4F6F3" stroke-width="6"/>'),
  sapu: svg(46, '<path d="M31 5 19 21" stroke="#A9702F" stroke-width="3.6"/><path d="M14.5 17.5l9 7-2.5 3.5-10-7.5z" fill="#C8322B"/><path d="M11 20.5 5 30c3 4 8 6 13 6l3-8z" fill="#1B2F5E"/><path d="M10 31l3-6M15 33l2-5" stroke="#F4F6F3" stroke-width="1.6"/>'),
  kantong: svg(46, '<path d="M14 11c-7 7-9 13-8 19 1 5 27 5 28 0 1-6-1-12-8-19z" fill="#1B2F5E"/><path d="M12 6l3 5h10l3-5-4 1-4-2-4 2z" fill="#1B2F5E"/><path d="M14 12h12" stroke="#F2B632" stroke-width="3"/><path d="M13 20c-2 3-2.5 5-2.5 8" stroke="#F4F6F3" stroke-width="2"/>'),
  lap: svg(46, '<path d="M15 12h9v5l4 5v13H13V22l2-4z" fill="#4C82D3"/><path d="M13 5h13l3 4h-5v3h-9V9l-4 1z" fill="#1B2F5E"/><path d="M16 26h9" stroke="#F4F6F3" stroke-width="3"/><path d="M7 5h.1M4 9h.1M7 13h.1" stroke="#1B2F5E" stroke-width="2.6"/>'),
  tangan: svg(46, '<path d="M12 21V11a2.5 2.5 0 0 1 5 0V7a2.5 2.5 0 0 1 5 0v2a2.5 2.5 0 0 1 5 0v4a2.4 2.4 0 0 1 4.8 0V25c0 6-4 10-9.8 10-5 0-7.5-2-10-6l-5-7c-1.5-2.5 1.5-5 4-2.5z" fill="#C98B5F" stroke="#1B2F5E" stroke-width="2.2"/><path d="M17 11v8M22 9v10M27 13v7" stroke="#1B2F5E" stroke-width="2"/>'),
  kunci: svg(20, '<path d="M12 18v-5a8 8 0 0 1 16 0v5" stroke="#1B2F5E" stroke-width="4"/><rect x="8" y="17" width="24" height="18" rx="3" fill="#1B2F5E"/><path d="M20 24v5" stroke="#F4F6F3" stroke-width="3.5"/>'),
  koin: svg(26, '<circle cx="20" cy="20" r="16" fill="#F2B632" stroke="#8A5C00" stroke-width="2.5"/><path d="M16 28V12h5a5 5 0 0 1 0 10h-5" stroke="#6B4700" stroke-width="3.2"/>'),
  geser: svg(30, '<path d="M14 12l-8 8 8 8M26 12l8 8-8 8" stroke="#2B1D00" stroke-width="4"/>'),
  sikat: '<svg class="brush" aria-hidden="true" viewBox="0 0 42 102" fill="none"><path d="M21 4v52" stroke="#D08F3C" stroke-width="8" stroke-linecap="round"/><path d="M10 52h22l3 12H7z" fill="#C8322B"/><path d="M7 64h28l5 24c-10 6-28 6-38 0z" fill="#1B2F5E"/><path d="M13 70l-3 17M21 70v19M29 70l3 17" stroke="#F4F6F3" stroke-width="2"/></svg>',
  toa: svg(24, '<path d="M6 16v8h6l12 8V8L12 16z" fill="#1B2F5E"/><path d="M29 14c3 3 3 9 0 12" stroke="#1B2F5E" stroke-width="3"/>'),
};
export const stars = (n: number, s = 30) => `<span class="stars" role="img" aria-label="${n} dari 3 bintang">` + [1, 2, 3].map(i => svg(s, `<path d="M20 3.5l5 10.8 11.7 1.5-8.6 8.1 2.2 11.7L20 29.8 9.7 35.6l2.2-11.7-8.6-8.1L15 14.3z" ${i <= n ? 'fill="#F2B632" stroke="#8A5C00"' : 'fill="none" stroke="#7b8aa3"'} stroke-width="2"/>`)).join('') + '</span>';
