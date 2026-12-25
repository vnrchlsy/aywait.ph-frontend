/** The AyWait logo: a plate with a pause sign, and an "I" that is also an exclamation mark ("Ay!"). Letters take the text color. Drawn for small sizes; the full artwork is in docs/logo in the project folder. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 766 160" role="img" aria-label="AyWait PH" className={className}>
      <g transform="scale(.3125)">
        <path fill="#ffd23f" d="M0 0h512v512H0z"/>
        <rect x="52" y="116" width="408" height="280" rx="28" fill="#ffffff" stroke="#111111" strokeWidth="48"/>
        <path fill="#111111" d="M168 180h64v152h-64zM280 180h64v152h-64z"/>
      </g>
      <g transform="translate(192 30)" fill="currentColor" fillRule="evenodd">
        <path transform="translate(0)" d="M0 100 34 0H70L104 100H74L68 80H36L30 100zM43 58H61L52 28z"/>
        <path transform="translate(91)" d="M0 0H31L50 36 69 0H100L64.5 64V100H35.5V64z"/>
        <path transform="translate(194)" d="M0 0H29L42 60 57 0H87L102 60 115 0H144L119 100H87L72 42 57 100H25z"/>
        <path transform="translate(329)" d="M0 100 34 0H70L104 100H74L68 80H36L30 100zM43 58H61L52 28z"/>
        <path transform="translate(444)" d="M0 0H29V64H0zM0 75H29V100H0z"/>
        <path transform="translate(486)" d="M0 0H88V26H58.5V100H29.5V26H0z"/>
      </g>
    </svg>
  )
}
