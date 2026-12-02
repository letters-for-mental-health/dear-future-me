interface FilterChipProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
}

export function FilterChip({ label, active, onClick }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={!!active}
      onClick={onClick}
      className={`
        min-h-11 px-4 py-2 rounded-full text-sm font-comfortaa font-semibold border-2 transition-all duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F] focus-visible:ring-offset-2
        ${active
          ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]'
          : 'bg-[#F9F5ED] text-[#3a5c42] border-[#9FD89C] hover:bg-[#9FD89C]/25'
        }
      `}
    >
      {label}
    </button>
  );
}
