import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

interface EditorSplitProps {
  editor: ReactNode;
  quiet: boolean;
  children: ReactNode;
}

export default function EditorSplit({ editor, quiet, children }: EditorSplitProps) {
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<{ pointerId: number; y: number; height: number } | null>(null);
  const [requestedHeight, setRequestedHeight] = useState<number>();
  const [layout, setLayout] = useState({ available: 0, panelHeight: 0 });

  useEffect(() => {
    const area = container.current;
    const section = panel.current;
    if (!area || !section) return;
    const observer = new ResizeObserver(() => {
      const available = area.clientHeight;
      const panelHeight = Math.round(section.getBoundingClientRect().height);
      setLayout(previous =>
        previous.available === available && previous.panelHeight === panelHeight
          ? previous
          : { available, panelHeight },
      );
    });
    observer.observe(area);
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const minimum = Math.min(84, Math.floor(layout.available * 0.4));
  const maximum = layout.available - Math.min(160, Math.floor(layout.available * 0.35));

  function resize(height: number) {
    setRequestedHeight(Math.round(Math.max(minimum, Math.min(maximum, height))));
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const height = panel.current?.getBoundingClientRect().height ?? layout.panelHeight;
    switch (event.key) {
      case "ArrowUp": resize(height + 24); break;
      case "ArrowDown": resize(height - 24); break;
      case "Home": resize(minimum); break;
      case "End": resize(maximum); break;
      default: return;
    }
    event.preventDefault();
  }

  return (
    <div className="editor-split" ref={container}>
      <div className="code-editor">{editor}</div>
      <section
        className={`bottom-panel${quiet ? " quiet-panel" : ""}`}
        id="analysis-panel"
        aria-label="Analysis and evaluation panels"
        ref={panel}
        style={layout.available ? {
          minHeight: requestedHeight === undefined ? Math.min(quiet ? 0 : 210, maximum) : minimum,
          maxHeight: maximum,
          height: requestedHeight,
        } : undefined}
      >
        <div
          className="panel-splitter"
          role="separator"
          tabIndex={0}
          aria-orientation="horizontal"
          aria-label="Resize analysis panel"
          aria-controls="analysis-panel"
          aria-valuemin={Math.min(minimum, layout.panelHeight)}
          aria-valuemax={Math.max(maximum, layout.panelHeight)}
          aria-valuenow={layout.panelHeight}
          aria-valuetext={`${layout.panelHeight} pixels high`}
          title="Drag to resize the panel"
          onKeyDown={resizeWithKeyboard}
          onPointerDown={event => {
            if (event.button !== 0 || drag.current || !panel.current) return;
            drag.current = {
              pointerId: event.pointerId,
              y: event.clientY,
              height: panel.current.getBoundingClientRect().height,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const start = drag.current;
            if (start?.pointerId === event.pointerId) resize(start.height + start.y - event.clientY);
          }}
          onLostPointerCapture={event => {
            if (drag.current?.pointerId === event.pointerId) drag.current = null;
          }}
        />
        {children}
      </section>
    </div>
  );
}
