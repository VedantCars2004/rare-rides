"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
export default function GameDialog({
  open,
  onClose,
  title,
  eyebrow = "RARE RIDES / FIELD TERMINAL",
  children,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    else if (!open && node.open) node.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={`game-dialog ${className}`}
      aria-labelledby={id}
      onCancel={onClose}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            onClose();
        }
      }}
    >
      <div className="game-dialog-head">
        <div>
          <p className="eyebrow text-lime">{eyebrow}</p>
          <h2 id={id}>{title}</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label={`Close ${title}`}
          onClick={onClose}
        >
          <X size={22} />
        </button>
      </div>
      <div className="game-dialog-content">{open && children}</div>
    </dialog>
  );
}
