import { type ReactNode } from 'react';
import { motion } from 'framer-motion';

interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'game';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  fullWidth?: boolean;
}

// One primary action per view. secondary = outline, ghost = soft tint for low-emphasis actions.
const variants = {
  primary: 'bg-[#46744F] text-[#F9F5ED] border-[#46744F] hover:bg-[#3F6B49] hover:border-[#3F6B49] shadow-soft',
  secondary: 'bg-transparent text-[#3a5c42] border-[#46744F] hover:bg-[#46744F]/10',
  ghost: 'bg-[#9FD89C]/25 text-[#3a5c42] border-[#9FD89C] hover:bg-[#9FD89C]/40',
  game: 'bg-[#F9F5ED] text-[#3a5c42] border-[#46744F] hover:bg-[#9FD89C]/20 w-full',
};

// Heights: 44 / 48 / 56px. Every size meets the 44px touch target.
const sizeClasses = {
  sm: 'min-h-11 px-4 text-sm',
  md: 'min-h-12 px-6 text-[15px]',
  lg: 'min-h-14 px-8 text-base sm:text-lg',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  className = '',
  type = 'button',
  disabled = false,
  fullWidth = false,
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`
        inline-flex items-center justify-center gap-2 rounded-full border-2 py-2
        font-comfortaa font-bold leading-tight text-center
        transition-colors duration-150
        focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F5ED]
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
    >
      {children}
    </motion.button>
  );
}
