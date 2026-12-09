import React, { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  showCloseButton?: boolean;
}

/**
 * Every open modal, in opening order. Escape belongs to the LAST one only, and
 * background scroll stays locked until the stack empties: two open modals
 * (a popup launched from a form) each register a document-level listener, so
 * without this one Escape closed both — discarding the form's unsaved input —
 * and closing the popup unlocked the page behind the form still on screen.
 *
 * ASSUMPTION: the inner modal OPENS LATER than the one it sits on top of.
 * React runs child effects before parent effects, so a `<Modal>` whose nested
 * `<Modal>` is already open on the very first render registers the CHILD first
 * and the parent ends up topmost — Escape would then close the wrong one. No
 * surface does that today (`ModelFormModal` renders `FormulaReferenceModal`
 * with `showReference` starting at `false`); keep it that way, or replace this
 * push-order stack with an explicit depth.
 */
const openModals: number[] = [];
let modalSequence = 0;

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
}) => {
  const { t } = useTranslation();
  /** This instance's place in the stack; null while closed. */
  const stackId = useRef<number | null>(null);

  // Membership depends on `isOpen` ALONE: an inline `onClose` changes identity
  // on every parent render, and re-registering would silently promote a
  // background modal to the top of the stack.
  useEffect(() => {
    if (!isOpen) return;
    modalSequence += 1;
    const id = modalSequence;
    stackId.current = id;
    openModals.push(id);
    document.body.style.overflow = 'hidden';

    return () => {
      stackId.current = null;
      const index = openModals.indexOf(id);
      if (index !== -1) openModals.splice(index, 1);
      if (openModals.length === 0) document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      const topmost = openModals[openModals.length - 1];
      if (e.key === 'Escape' && topmost === stackId.current) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasHeader = Boolean(title || showCloseButton);

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-6xl',
    full: 'max-w-[min(96vw,1500px)]',
  };

  // Portaled to <body>: a modal opened from inside a grid cell (the sales
  // order fulfil/void confirms) otherwise inherits the cell's
  // `whitespace-nowrap` and its text runs past the modal edge, and the
  // table's wheel handler would scroll the grid sideways under the modal.
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-2 sm:p-4 text-center">
        <div
          className="gd-modal-overlay fixed inset-0 transition-opacity"
          aria-hidden="true"
        />

        <div
          className={`gd-modal-frame relative flex flex-col w-full ${sizeClasses[size]} text-left bg-white rounded-lg shadow-xl border border-secondary-200 animate-scale-in`}
        >
          {hasHeader && (
            <div className="flex shrink-0 items-start justify-between gap-3 px-4 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
              {title && (
                <h3 className="gd-modal-title min-w-0 break-words">
                  {title}
                </h3>
              )}
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="-mr-2 -mt-1 ml-auto p-2"
                  aria-label={t('common.close')}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}

          <div className="gd-modal-body">
            <div
              className={`gd-modal-content${hasHeader ? '' : ' gd-modal-content--untitled'}`}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
