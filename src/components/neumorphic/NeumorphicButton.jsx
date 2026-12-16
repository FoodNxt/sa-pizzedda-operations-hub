import { useState } from 'react';

export default function NeumorphicButton({
  children,
  onClick,
  className = "",
  disabled = false,
  variant = "default",
  type = "button"
}) {
  const [pressed, setPressed] = useState(false);

  const handleClick = (e) => {
    if (!disabled && onClick) {
      setPressed(true);
      onClick(e);
      setTimeout(() => setPressed(false), 150);
    }
  };

  const getVariantStyles = () => {
    if (variant === "primary") {
      return "bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold shadow-[0_8px_20px_rgba(37,99,235,0.28)]";
    }
    return "bg-white border border-slate-200 text-slate-700 font-semibold shadow-sm";
  };

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={disabled}
      className={`${getVariantStyles()} ${className} px-4 py-2.5 rounded-2xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]`}
    >





      {children}
    </button>);

}