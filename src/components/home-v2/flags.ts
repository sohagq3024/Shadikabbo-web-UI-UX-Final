// Real national flags as inline SVG (no external images).
let fid = 0;
const star = (cx: number, cy: number, r: number, n = 5, k = .4, fill = '#fff') => { const p: string[] = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, rr = i % 2 ? r * k : r; p.push((cx + Math.cos(a) * rr).toFixed(2) + ',' + (cy + Math.sin(a) * rr).toFixed(2)); } return `<polygon points="${p.join(' ')}" fill="${fill}"/>`; };
const ujack = (id: number) => `<clipPath id="hv2fa${id}"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="hv2fb${id}"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#hv2fa${id})"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#hv2fb${id})" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g>`;
export const FLAGS: Record<string, (id: number) => [string, string]> = {
    bd: () => ['0 0 20 12', '<rect width="20" height="12" fill="#006A4E"/><circle cx="9" cy="6" r="4" fill="#F42A41"/>'],
    gb: (id: number) => ['0 0 60 30', ujack(id)],
    us: () => { let s = '<rect width="19" height="10" fill="#B22234"/>'; for (let i = 1; i < 13; i += 2) s += `<rect y="${(i * 10 / 13).toFixed(3)}" width="19" height="${(10 / 13).toFixed(3)}" fill="#fff"/>`; s += '<rect width="7.6" height="5.385" fill="#3C3B6E"/>'; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) s += `<circle cx="${(.63 + c * 1.27 + (r % 2 ? .63 : 0)).toFixed(2)}" cy="${(.3 + r * .54).toFixed(2)}" r=".17" fill="#fff"/>`; return ['0 0 19 10', s]; },
    ca: () => ['0 0 20 10', '<rect width="20" height="10" fill="#fff"/><rect width="5" height="10" fill="#D52B1E"/><rect x="15" width="5" height="10" fill="#D52B1E"/><polygon fill="#D52B1E" points="10,1.2 10.9,2.9 11.9,2.5 11.4,4.6 12.9,3.4 13.3,4.2 14.6,3.9 14.1,5.3 14.8,5.7 12.3,7.5 12.6,8.3 10.2,7.9 10.25,9.4 9.75,9.4 9.8,7.9 7.4,8.3 7.7,7.5 5.2,5.7 5.9,5.3 5.4,3.9 6.7,4.2 7.1,3.4 8.6,4.6 8.1,2.5 9.1,2.9"/>'],
    au: (id: number) => ['0 0 20 10', `<rect width="20" height="10" fill="#012169"/><g transform="scale(.1667)">${ujack(id)}</g>${star(5, 7.5, 1.1, 7, .45)}${star(15, 8.4, .6, 7, .45)}${star(12.7, 4.9, .55, 7, .45)}${star(15, 1.9, .55, 7, .45)}${star(17.3, 4.1, .55, 7, .45)}${star(16.2, 5.6, .3, 5, .45)}`],
    ae: () => ['0 0 12 6', '<rect width="12" height="2" fill="#00732F"/><rect y="2" width="12" height="2" fill="#fff"/><rect y="4" width="12" height="2" fill="#000"/><rect width="3" height="6" fill="#FF0000"/>'],
    my: () => { let s = ''; for (let i = 0; i < 14; i++) s += `<rect y="${i}" width="28" height="1" fill="${i % 2 ? '#fff' : '#CC0001'}"/>`; return ['0 0 28 14', s + `<rect width="14" height="8" fill="#010066"/><circle cx="5.6" cy="4" r="3" fill="#FC0"/><circle cx="6.5" cy="4" r="2.5" fill="#010066"/>${star(10.6, 4, 1.7, 14, .45, '#FC0')}`]; },
    sa: () => ['0 0 15 10', '<rect width="15" height="10" fill="#006C35"/><path d="M4 3.6h7M4.3 4.4h6.4M4.8 3v1.8M6 3v1.8M7.5 2.8v2M9 3v1.8M10.2 3v1.8" stroke="#fff" stroke-width=".35"/><path d="M4 6.6h6.8l.6-.4" stroke="#fff" stroke-width=".45" fill="none"/>'],
    qa: () => { let p = 'M0 0H5.5'; for (let i = 0; i < 9; i++) { const y = i * 10 / 9; p += `L7.5 ${(y + 10 / 18).toFixed(2)}L5.5 ${(y + 10 / 9).toFixed(2)}`; } return ['0 0 25 10', `<rect width="25" height="10" fill="#8D1B3D"/><path d="${p}H0z" fill="#fff"/>`]; },
    it: () => ['0 0 3 2', '<rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#CE2B37"/>'],
    fr: () => ['0 0 3 2', '<rect width="1" height="2" fill="#002395"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ED2939"/>'],
    de: () => ['0 0 5 3', '<rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/>'],
    jp: () => ['0 0 3 2', '<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r=".6" fill="#BC002D"/>'],
    sg: () => ['0 0 18 12', `<rect width="18" height="12" fill="#fff"/><rect width="18" height="6" fill="#EF3340"/><circle cx="4.1" cy="3" r="2.2" fill="#fff"/><circle cx="5" cy="3" r="2.2" fill="#EF3340"/>${star(6.2, 1.7, .5)}${star(7.9, 2.9, .5)}${star(7.3, 4.6, .5)}${star(5.1, 4.6, .5)}${star(4.5, 2.9, .5)}`],
    kw: () => ['0 0 12 6', '<rect width="12" height="2" fill="#007A3D"/><rect y="2" width="12" height="2" fill="#fff"/><rect y="4" width="12" height="2" fill="#CE1126"/><path d="M0 0l3 2v2l-3 2z" fill="#000"/>'],
    om: () => ['0 0 6 3', '<rect width="6" height="1" fill="#fff"/><rect y="1" width="6" height="1" fill="#DB161B"/><rect y="2" width="6" height="1" fill="#008000"/><rect width="1.5" height="3" fill="#DB161B"/>'],
    mv: () => ['0 0 3 2', '<rect width="3" height="2" fill="#D21034"/><rect x=".5" y=".5" width="2" height="1" fill="#007E3A"/><circle cx="1.55" cy="1" r=".32" fill="#fff"/><circle cx="1.67" cy="1" r=".28" fill="#007E3A"/>'],
    se: () => ['0 0 16 10', '<rect width="16" height="10" fill="#006AA7"/><rect x="5" width="2" height="10" fill="#FECC00"/><rect y="4" width="16" height="2" fill="#FECC00"/>'],
    ie: () => ['0 0 3 2', '<rect width="1" height="2" fill="#169B62"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#FF883E"/>'],
    nl: () => ['0 0 3 2', '<rect width="3" height=".67" fill="#AE1C28"/><rect y=".67" width="3" height=".67" fill="#fff"/><rect y="1.33" width="3" height=".67" fill="#21468B"/>'],
    nz: (id: number) => ['0 0 20 10', `<rect width="20" height="10" fill="#012169"/><g transform="scale(.1667)">${ujack(id)}</g>${star(15, 8.3, .75, 5, .4, '#fff')}${star(15, 8.3, .5, 5, .4, '#C8102E')}${star(13, 4.6, .65, 5, .4, '#fff')}${star(13, 4.6, .42, 5, .4, '#C8102E')}${star(15, 1.8, .6, 5, .4, '#fff')}${star(15, 1.8, .38, 5, .4, '#C8102E')}${star(17, 4, .55, 5, .4, '#fff')}${star(17, 4, .35, 5, .4, '#C8102E')}`]
  };

export function flagSvg(code: string): string {
  const [vb, s] = FLAGS[code](++fid);
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}
