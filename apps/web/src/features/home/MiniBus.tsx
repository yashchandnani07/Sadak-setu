export function MiniBus({ className }: { className: string }) {
  return (
    <svg className={`mini-bus ${className}`} viewBox="0 0 46 30" aria-hidden="true">
      <path className="b" d="M4 3h34q6 0 6 7v13H2V6q0-3 2-3Z" />
      <path className="w" d="M7 7h7v7H7ZM17 7h7v7h-7ZM27 7h12q2 0 2 3v4H27Z" />
      <circle cx="12" cy="24" r="5" /><circle cx="34" cy="24" r="5" />
    </svg>
  );
}
