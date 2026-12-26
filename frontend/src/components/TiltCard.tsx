import React, { useRef, useState, useEffect } from 'react';
import { motion, animate, spring } from 'framer-motion';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  tiltIntensity?: number;
  elevationIntensity?: number;
  disableTilt?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
  isDarkMode?: boolean;
}

export function TiltCard({
  children,
  className = '',
  tiltIntensity = 8,
  elevationIntensity = 12,
  disableTilt = false,
  onClick,
  style,
  isDarkMode = false,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disableTilt || reducedMotion || !cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * tiltIntensity;
    const rotateY = ((centerX - x) / centerX) * tiltIntensity;

    animate(cardRef.current, {
      rotateX: rotateX,
      rotateY: rotateY,
    }, {
      duration: 0.3,
      ease: 'easeOut',
    });
  };

  const handleMouseLeave = () => {
    if (disableTilt || reducedMotion || !cardRef.current) return;

    animate(cardRef.current, {
      rotateX: 0,
      rotateY: 0,
      z: 0,
    }, {
      type: 'spring',
      stiffness: 300,
      damping: 30,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (reducedMotion || !cardRef.current) return;

    animate(cardRef.current, {
      z: elevationIntensity,
      boxShadow: `
        0 ${elevationIntensity}px ${elevationIntensity * 2}px -${elevationIntensity / 2}px ${isDarkMode ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.15)'},
        0 ${elevationIntensity / 2}px ${elevationIntensity}px -${elevationIntensity / 4}px ${isDarkMode ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)'}
      `,
    }, {
      type: 'spring',
      stiffness: 400,
      damping: 25,
    });
  };

  const handleMouseDown = () => {
    if (reducedMotion || !cardRef.current) return;
    animate(cardRef.current, {
      scale: 0.98,
    }, { duration: 0.1 });
  };

  const handleMouseUp = () => {
    if (reducedMotion || !cardRef.current) return;
    animate(cardRef.current, {
      scale: 1,
    }, { type: 'spring', stiffness: 400, damping: 25 });
  };

  // Theme-aware styles
  const baseStyles = {
    transformStyle: 'preserve-3d' as const,
    transformPerspective: 1000,
    willChange: 'transform, box-shadow, background-color, border-color',
    cursor: onClick ? 'pointer' as const : 'default' as const,
    transition: 'background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
    ...style,
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onClick={onClick}
      style={baseStyles}
      className={`
        relative
        bg-white/70 dark:bg-stone-900/70
        backdrop-blur-xl
        border border-stone-200/50 dark:border-stone-800/50
        rounded-2xl
        shadow-lg
        transition-all duration-300
        ${className}
      `}
      whileHover={!disableTilt && !reducedMotion ? { z: elevationIntensity } : {}}
      whileTap={!reducedMotion ? { scale: 0.98 } : {}}
    >
      {/* Inner glow for elevation effect */}
      <div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          boxShadow: `
            inset 0 1px 0 ${isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.1)'},
            inset 0 -1px 0 ${isDarkMode ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.05)'}
          `,
        }}
      />
      {children}
    </motion.div>
  );
}

// Badge component with floating animation
interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
  float?: boolean;
  pulse?: boolean;
  isDarkMode?: boolean;
}

export function Badge({ children, className = '', icon, float = false, pulse = false, isDarkMode = false }: BadgeProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return (
    <motion.div
      className={`
        inline-flex items-center gap-2
        px-4 py-2
        bg-white/60 dark:bg-stone-900/60
        backdrop-blur-xl
        border border-stone-200/50 dark:border-stone-800/50
        rounded-full
        shadow-md
        text-stone-800 dark:text-stone-100
        font-medium text-sm
        transition-all duration-300
        ${className}
      `}
      animate={
        float && !reducedMotion
          ? {
              y: [-2, 2, -2],
              rotateZ: [-1, 1, -1],
            }
          : {}
      }
      transition={
        float && !reducedMotion
          ? { duration: 4, repeat: Infinity, ease: 'easeInOut' }
          : {}
      }
      whileHover={!reducedMotion ? { scale: 1.05 } : {}}
      whileTap={!reducedMotion ? { scale: 0.95 } : {}}
      style={{
        transition: 'background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
      }}
    >
      {icon && (
        <motion.span
          className="flex-shrink-0"
          animate={
            float && !reducedMotion
              ? {
                  rotateZ: [-3, 3, -3],
                  scale: [1, 1.1, 1],
                }
              : {}
          }
          transition={
            float && !reducedMotion
              ? { duration: 3, repeat: Infinity, ease: 'easeInOut' }
              : {}
          }
        >
          {icon}
        </motion.span>
      )}
      {children}
    </motion.div>
  );
}

// TiltButton with 3D press effect
interface TiltButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tiltIntensity?: number;
  children: React.ReactNode;
  isDarkMode?: boolean;
}

export function TiltButton({
  children,
  tiltIntensity = 5,
  className = '',
  disabled,
  onClick,
  isDarkMode = false,
  ...props
}: TiltButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || reducedMotion || !buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * tiltIntensity;
    const rotateY = ((centerX - x) / centerX) * tiltIntensity;

    animate(buttonRef.current, {
      rotateX,
      rotateY,
    }, { duration: 0.2, ease: 'easeOut' });
  };

  const handleMouseLeave = () => {
    if (reducedMotion || !buttonRef.current) return;
    animate(buttonRef.current, {
      rotateX: 0,
      rotateY: 0,
      scale: isPressed ? 0.97 : 1,
    }, { type: 'spring', stiffness: 400, damping: 25 });
  };

  const handleMouseDown = () => {
    if (disabled || reducedMotion || !buttonRef.current) return;
    setIsPressed(true);
    animate(buttonRef.current, { scale: 0.97 }, { duration: 0.1 });
  };

  const handleMouseUp = () => {
    if (reducedMotion || !buttonRef.current) return;
    setIsPressed(false);
    animate(buttonRef.current, { scale: 1 }, { type: 'spring', stiffness: 400, damping: 25 });
  };

  // Theme-aware gradient and shadow
  const gradientFrom = isDarkMode ? 'from-emerald-500' : 'from-emerald-600';
  const gradientTo = isDarkMode ? 'to-teal-500' : 'to-teal-600';
  const hoverFrom = isDarkMode ? 'hover:from-emerald-600' : 'hover:from-emerald-700';
  const hoverTo = isDarkMode ? 'hover:to-teal-600' : 'hover:to-teal-700';
  const activeFrom = isDarkMode ? 'active:from-emerald-700' : 'active:from-emerald-800';
  const activeTo = isDarkMode ? 'active:to-teal-700' : 'active:to-teal-800';
  const shadowColor = isDarkMode ? 'rgba(16, 185, 129, 0.5)' : 'rgba(16, 185, 129, 0.4)';

  return (
    <motion.button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseEnter={() => setIsHovered(true)}
      disabled={disabled}
      onClick={onClick}
      style={{
        transformStyle: 'preserve-3d',
        transformPerspective: 800,
        willChange: 'transform, box-shadow, background-color',
        transition: 'background-color 0.3s ease, box-shadow 0.3s ease',
        ...props.style,
      }}
      className={`
        relative overflow-hidden
        bg-gradient-to-r ${gradientFrom} ${gradientTo}
        ${hoverFrom} ${hoverTo}
        ${activeFrom} ${activeTo}
        text-white font-semibold
        px-8 py-4
        rounded-xl
        border-0
        shadow-lg
        shadow-emerald-500/30
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
        ${className}
      `}
      whileHover={!disabled && !reducedMotion ? { z: 8, boxShadow: `0 12px 40px -8px ${shadowColor}` } : {}}
      whileTap={!reducedMotion ? { scale: 0.97 } : {}}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
      {/* Shine effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full"
        animate={isHovered && !reducedMotion ? { x: ['-100%', '200%'] } : { x: '-100%' }}
        transition={{ duration: 1.5, ease: 'easeOut' }}
      />
    </motion.button>
  );
}

export default TiltCard;