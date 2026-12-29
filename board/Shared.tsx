import { useEffect, useRef, type ReactNode } from "react";
import { Download, X } from "lucide-react";
export function File({ value, name }: { value: string; name: string }) {
  return (
    <a
      className="secondary"
      download={name}
      href={"data:text/plain;charset=utf-8," + encodeURIComponent(value)}
    >
      <Download />
      {name}
    </a>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="modalTop">
          <strong>{title}</strong>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="inside">{children}</div>
      </section>
    </dialog>
  );
}
