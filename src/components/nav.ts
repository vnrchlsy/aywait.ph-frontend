export const TABS = [
  { href: '/', label: 'Check', match: (p: string) => p === '/' || p.startsWith('/plate'), icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 5 5' },
  { href: '/report', label: 'Report', match: (p: string) => p.startsWith('/report'), icon: 'M5 21V4m0 0h12l-2 4 2 4H5' },
  { href: '/review', label: 'Dispute', match: (p: string) => p.startsWith('/review'), icon: 'M12 3 2 20h20L12 3Zm0 6v5m0 3v.01' },
]

/** Report and dispute flows have their own Close; main navigation steps aside so it can't skip the discard prompt. */
export function hideMainNav(pathname: string, params: { has(name: string): boolean }): boolean {
  return pathname.startsWith('/report') || (pathname.startsWith('/review') && params.has('report'))
}
