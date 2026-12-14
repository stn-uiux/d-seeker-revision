import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
export {
  FOUNDATION_TOKENS,
  COMPONENT_TOKENS,
  SPATIAL_DESIGN_THEMES,
} from '../../styles/designSystem';

export type DSButtonVariant = 'accent' | 'solid' | 'soft' | 'ghost' | 'danger';
export type DSButtonSize = 'xs' | 'sm' | 'md';

interface DSButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: DSButtonVariant;
  size?: DSButtonSize;
  pill?: boolean;
}

const VARIANT_CLASSES: Record<DSButtonVariant, string> = {
  accent: 'ds-btn-accent font-bold shadow-sm',
  solid: 'ds-btn-solid font-bold shadow-sm',
  soft: 'ds-btn-soft font-semibold',
  ghost: 'ds-btn-ghost font-medium',
  danger: 'ds-btn-danger font-semibold',
};

const SIZE_CLASSES: Record<DSButtonSize, string> = {
  xs: 'px-2.5 py-1 text-[11px] gap-1',
  sm: 'px-3.5 py-1.5 text-xs gap-1.5',
  md: 'px-5 py-2.5 text-xs sm:text-sm gap-2',
};

export const DSButton: React.FC<DSButtonProps> = ({
  variant = 'ghost',
  size = 'sm',
  pill = false,
  className = '',
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap active:scale-[0.98] ${
      pill ? 'rounded-full' : 'rounded-xl'
    } ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    {...rest}
  />
);

interface DSCardProps extends React.HTMLAttributes<HTMLDivElement> {
  selected?: boolean;
  glass?: boolean;
}

export const DSCard: React.FC<DSCardProps> = ({
  selected = false,
  glass = false,
  className = '',
  ...rest
}) => (
  <div
    className={`rounded-2xl transition-all ${
      glass
        ? 'mr-glass-card'
        : selected
          ? 'ds-surface-card-active'
          : 'ds-surface-card'
    } ${className}`}
    {...rest}
  />
);

interface DSBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: 'accent' | 'neutral';
}

export const DSBadge: React.FC<DSBadgeProps> = ({
  tone = 'accent',
  className = '',
  ...rest
}) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold tabular-nums ${
      tone === 'accent'
        ? 'ds-accent-badge'
        : 'bg-ds-ink/10 border border-ds-ink/12 text-ds-ink/85'
    } ${className}`}
    {...rest}
  />
);

export const DSInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...rest }, ref) => (
  <input
    ref={ref}
    className={`ds-input rounded-xl px-3 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none ${className}`}
    {...rest}
  />
));
DSInput.displayName = 'DSInput';

export interface DSDropdownOption<T extends string | number = string> {
  value: T;
  label: string;
}

export interface DSDropdownProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<DSDropdownOption<T>>;
  ariaLabel?: string;
  placeholder?: string;
  pill?: boolean;
  size?: 'xs' | 'sm' | 'md';
  align?: 'left' | 'right';
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
}

const DROPDOWN_SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-7 px-2.5 text-[11px] gap-1.5',
  sm: 'h-8 px-3 text-[11.5px] gap-2',
  md: 'h-9 px-3 text-xs gap-2',
};

export function DSDropdown<T extends string | number = string>({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder,
  pill = false,
  size = 'md',
  align = 'left',
  disabled = false,
  className = '',
  menuClassName = '',
}: DSDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuPos, setMenuPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    minWidth: number;
    maxHeight: number;
  } | null>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const margin = 10;
    const estimatedHeight = Math.min(264, options.length * 34 + 10);
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const minWidth = Math.max(rect.width, 136);
    let left = align === 'right' ? rect.right - minWidth : rect.left;
    if (left + minWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - minWidth - margin);
    }
    if (left < margin) {
      left = margin;
    }

    if (openUpward) {
      setMenuPos({
        bottom: window.innerHeight - rect.top + gap,
        left,
        minWidth,
        maxHeight: Math.min(264, Math.max(120, spaceAbove - gap)),
      });
    } else {
      setMenuPos({
        top: rect.bottom + gap,
        left,
        minWidth,
        maxHeight: Math.min(264, Math.max(120, spaceBelow - gap)),
      });
    }
  }, [align, options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        (triggerRef.current && triggerRef.current.contains(target)) ||
        (menuRef.current && menuRef.current.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current && menuRef.current.contains(target)) {
        return;
      }
      updatePosition();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          options.length === 0 ? -1 : (prev + 1) % options.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIdx((prev) =>
          options.length === 0
            ? -1
            : (prev - 1 + options.length) % options.length
        );
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (highlightedIdx >= 0 && highlightedIdx < options.length) {
          e.preventDefault();
          onChange(options[highlightedIdx].value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, highlightedIdx, options, onChange, updatePosition]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        onKeyDown={(e) => {
          if (disabled || open) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`ds-select inline-flex items-center justify-between text-left text-ds-ink/90 hover:text-ds-ink focus:outline-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed select-none ${
          pill ? 'rounded-full' : 'rounded-xl'
        } ${DROPDOWN_SIZE_CLASSES[size]} ${className}`}
      >
        <span className="truncate leading-none">
          {selectedOption?.label ?? placeholder ?? String(value)}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 ds-accent-icon' : 'text-ds-ink/55'
          }`}
        />
      </button>

      {open &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-ui-chrome
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom:
                menuPos.bottom !== undefined ? `${menuPos.bottom}px` : undefined,
              left: `${menuPos.left}px`,
              minWidth: `${menuPos.minWidth}px`,
              maxHeight: `${menuPos.maxHeight}px`,
            }}
            className={`z-[320] ds-dropdown-menu p-1.5 overflow-y-auto mr-scroll flex flex-col gap-0.5 ${menuClassName}`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'ds-dropdown-option-selected font-semibold'
                      : isHighlighted
                        ? 'bg-ds-ink/10 text-ds-ink'
                        : 'text-ds-ink/82 hover:bg-ds-ink/10 hover:text-ds-ink'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}

export const DSSelect: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  ...rest
}) => (
  <select
    className={`ds-select rounded-xl px-2.5 text-xs text-ds-ink focus:outline-none cursor-pointer ${className}`}
    {...rest}
  />
);
