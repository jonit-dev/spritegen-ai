import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: React.ReactNode;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  icon, 
  loading,
  className = '',
  disabled,
  ...props 
}) => {
  // Aseprite / Retro Style Buttons
  // Boxy, heavy borders, click offset
  
  const baseStyle = `
    group relative flex items-center justify-center gap-2 px-3 py-2 
    text-sm font-bold tracking-wider uppercase transition-none
    border-2 border-black
    active:translate-y-[2px] active:shadow-none
    disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 disabled:active:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]
  `;

  const variants = {
    primary: "bg-[#5b6ee1] hover:bg-[#6b7ef1] text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]",
    secondary: "bg-[#9e9e9e] hover:bg-[#b0b0b0] text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]",
    danger: "bg-[#ac3232] hover:bg-[#c44545] text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${className}`}
      disabled={loading || disabled}
      {...props}
    >
      {loading && (
        <span className="animate-pulse">...</span>
      )}
      {!loading && icon}
      <span className="relative top-[1px]">{children}</span>
    </button>
  );
};