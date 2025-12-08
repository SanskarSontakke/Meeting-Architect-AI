import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button: React.FC<ButtonProps> = ({ 
  className = '', 
  variant = 'primary', 
  size = 'md', 
  children, 
  ...props 
}) => {
  const baseStyles = "inline-flex items-center justify-center rounded-sm text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50 disabled:pointer-events-none uppercase tracking-wide";
  
  const variants = {
    primary: "bg-yellow-400 text-black border-2 border-yellow-400 hover:bg-white hover:border-white hover:text-black",
    secondary: "bg-zinc-800 text-white border-2 border-zinc-800 hover:border-white hover:bg-black",
    ghost: "text-zinc-300 hover:bg-zinc-900 hover:text-white hover:underline decoration-2 underline-offset-4",
    outline: "bg-black border-2 border-white text-white hover:bg-white hover:text-black",
  };

  const sizes = {
    sm: "h-9 px-3 text-xs",
    md: "h-10 py-2 px-4",
    lg: "h-12 px-8 text-base",
    icon: "h-10 w-10",
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};