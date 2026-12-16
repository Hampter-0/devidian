import type { SVGProps } from "react";

// A safe with a wheel on its door; drawn like the other line icons so it sits well next to them.
export function VaultIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <rect x="3" y="3" width="18" height="16" rx="2" />
      <circle cx="12" cy="11" r="4" />
      <path d="M12 7v1.5M12 13.5V15M8 11h1.5M14.5 11H16" />
      <path d="M7 19v2M17 19v2" />
    </svg>
  );
}
