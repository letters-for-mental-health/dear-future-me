interface PartnerLogoSlotProps {
  name: string;
  className?: string;
}

export const LMHA_NAME = 'International Letters for Mental Health Alliance (LMHA)';
export const LMHA_URL = 'https://ilmha.org';

export function PartnerLogoSlot({ name, className = '' }: PartnerLogoSlotProps) {
  if (name === LMHA_NAME) {
    return (
      <a
        href={LMHA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`block text-xs font-comfortaa font-semibold text-green-deep leading-snug underline underline-offset-4 hover:text-ink max-w-[220px] ${className}`}
      >
        {LMHA_NAME}
      </a>
    );
  }

  // TODO: Add logo assets for additional partners when images are provided
  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <div className="w-20 h-12 rounded-xl border-2 border-dashed border-[#9FD89C] bg-[#F9F5ED] flex items-center justify-center">
        <span className="text-xs font-comfortaa text-[#46744F] text-center px-1 leading-tight">
          Logo Slot
        </span>
      </div>
      <span className="text-xs font-comfortaa text-[#46744F] text-center max-w-[80px] leading-tight">
        {name}
      </span>
    </div>
  );
}
