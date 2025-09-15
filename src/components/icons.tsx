import type { SVGProps } from "react";

export function PairUpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 19a4 4 0 0 0-8 0" />
      <path d="M18 19a4 4 0 0 1-8 0" />
      <circle cx="10" cy="10" r="4" />
      <path d="m18 11 2-2" />
      <path d="m20 13 2 2" />
      <circle cx="18" cy="5" r="2" />
    </svg>
  );
}
