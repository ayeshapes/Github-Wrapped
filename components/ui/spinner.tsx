export function Spinner({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className="animate-spin motion-reduce:animate-[spin_2.4s_linear_infinite]"
      role="status"
      aria-hidden
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="var(--border)"
        strokeWidth="2.5"
      />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="var(--brand)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
