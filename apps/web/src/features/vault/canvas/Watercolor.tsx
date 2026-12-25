// Makes an even colour look like it was painted.
export function Watercolor({ id }: { id: string }) {
  return (
    <svg aria-hidden className="absolute size-0">
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.018"
          numOctaves="3"
          seed="4"
          result="cloud"
        />
        <feColorMatrix
          in="cloud"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 0"
          result="wash"
        />
        <feDisplacementMap in="SourceGraphic" in2="cloud" scale="6" result="edge" />
        <feComposite in="edge" in2="wash" operator="in" />
      </filter>
    </svg>
  );
}
