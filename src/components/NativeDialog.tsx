import React, { useEffect, useRef } from 'react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Native HTML <dialog> primitive aligned with Chrome Modern Web Guidance:
 * - Uses top-layer .showModal() (automatic inert background & focus trapping)
 * - Lets CSS [open] / :not([open]) control display so @starting-style transitions execute cleanly
 * - Supports closedby="any" + native cancel/close events and reliable focus restoration
 */
export const NativeDialog: React.FC<NativeDialogProps> = ({
  open,
  onClose,
  ariaLabel,
  className = '',
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      previousFocusRef.current?.focus?.();
      previousFocusRef.current = null;
      if (open) {
        onCloseRef.current();
      }
    };

    dialog.addEventListener('close', handleNativeClose);
    return () => {
      dialog.removeEventListener('close', handleNativeClose);
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={ariaLabel}
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`spora-dialog ${className}`.trim()}
    >
      {open ? children : null}
    </dialog>
  );
};
