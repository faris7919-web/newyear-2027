export const SKINS = [['#e4553f', '#ffcf7d', '#a9302f'], ['#0f8a8a', '#fff0cf', '#0a5a63'], ['#f0a02c', '#c93f3c', '#b86a16'], ['#cf4569', '#ffd9a8', '#8e2a4c'], ['#2f6f9e', '#ffcf7d', '#1d4a72']];

/** A paper lantern, lit from inside. */
export const LANTERN = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="152" viewBox="0 0 60 76"><path d="M12 8Q30-2 48 8l6 54q-24 12-48 0z" fill="#ffb35a"/><path d="M20 6q10-4 20 0l3 60q-13 3-26 0z" fill="#ffd98f"/><ellipse cx="30" cy="64" rx="20" ry="5" fill="#fff3c9"/></svg>';

export function balloonSvg([a, b, dark], label = '') {
  const id = `c${a.slice(1)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="292" viewBox="0 0 100 146" aria-hidden="true"><defs><clipPath id="${id}"><path d="M50 2C20 2 3 24 3 48c0 26 22 42 34 62h26c12-20 34-36 34-62C97 24 80 2 50 2z"/></clipPath></defs>
<g clip-path="url(#${id})"><path fill="${a}" d="M0 0h100v112H0z"/><g fill="${b}"><path d="M50 0C34 10 26 30 27 50s10 42 16 62h5C44 90 38 70 38 50S42 12 50 0z"/><path d="M50 0c16 10 24 30 23 50s-10 42-16 62h-5c4-22 10-42 10-62S58 12 50 0z"/></g>
<path fill="${a}" d="M0 40h100v31H0z"/><path d="M0 38.500h100M0 72.500h100" stroke="${b}" stroke-width="3"/><path fill="${dark}" opacity=".34" d="M100 0H66c16 16 20 36 14 58s-18 36-24 54h44z"/><path fill="#fff" opacity=".28" d="M10 46C10 26 22 12 36 8 24 20 18 34 19 52s8 30 16 44C22 82 10 66 10 46z"/></g>
<path class="burner" d="M50 108c-7 7-4 12 0 15 4-3 7-8 0-15z" fill="#ffd27a"/>
<path d="M38 110l4 17m20-17-4 17" stroke="#6b3a2c" stroke-width="1.200"/><path fill="#8c4f33" d="M40 126h20l-2 15q-8 3-16 0z"/><path fill="#c98a52" d="M39 125h22v4H39z"/>${label && `<text x="50" y="64">${label}</text>`}</svg>`;
}
