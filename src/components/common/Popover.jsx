import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function Popover({
  isOpen,
  onClose,
  triggerRef,
  children,
  className = '',
  align = 'left',
}) {
  const popoverRef = useRef(null);
  const [shiftX, setShiftX] = useState(0);
  const [openUpwards, setOpenUpwards] = useState(false);

  useLayoutEffect(() => {
    if (!isOpen) {
      setShiftX(0);
      setOpenUpwards(false);
      return;
    }

    const el = popoverRef.current;
    const triggerEl = triggerRef?.current;
    if (!el) return;

    // Reset before measuring natural bounds
    el.style.transform = 'translateX(0px)';
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padding = 12;

    let nextShiftX = 0;
    if (rect.right > vw - padding) {
      nextShiftX = vw - padding - rect.right;
    }
    if (rect.left + nextShiftX < padding) {
      nextShiftX = padding - rect.left;
    }
    setShiftX(Math.round(nextShiftX));

    if (triggerEl) {
      const trigRect = triggerEl.getBoundingClientRect();
      const spaceBelow = vh - trigRect.bottom;
      const spaceAbove = trigRect.top;
      if (rect.bottom > vh - padding && spaceAbove > spaceBelow && spaceAbove >= rect.height) {
        setOpenUpwards(true);
      } else {
        setOpenUpwards(false);
      }
    }
  }, [isOpen, triggerRef, align]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target) &&
        triggerRef?.current &&
        !triggerRef.current.contains(event.target)
      ) {
        onClose();
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        triggerRef?.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  return (
    <div
      ref={popoverRef}
      className={`custom-popover-panel align-${align} ${openUpwards ? 'open-upwards' : ''} ${className}`}
      style={shiftX !== 0 ? { transform: `translateX(${shiftX}px)` } : undefined}
      role="dialog"
      aria-modal="false"
    >
      {children}
    </div>
  );
}
