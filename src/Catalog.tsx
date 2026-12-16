import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { catalog, kinds, type Kind, type Tool } from "./buildings";
export function Catalog({
  icons,
  tool,
  select,
  close,
}: {
  icons: Map<Kind, string>;
  tool: Tool;
  select: (kind: Kind) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [group, setGroup] = useState<string>("All");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const items =
    Object.entries(catalog).find(([label]) => label === group)?.[1] ?? kinds;
  return (
    <dialog
      className="catalog box"
      ref={ref}
      aria-label="Build catalogue"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="section">
          <h2>Build catalogue</h2>
          <button aria-label="Close catalogue" onClick={close}>
            <X />
          </button>
        </div>
        <nav>
          {["All", ...Object.keys(catalog)].map((label) => (
            <button
              key={label}
              aria-pressed={label === group}
              onClick={() => setGroup(label)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="choices" key={group}>
          {items.map((item) => (
            <button
              key={item}
              aria-pressed={tool === item}
              onClick={() => select(item)}
            >
              <img src={icons.get(item)} alt="" />
              {item}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
