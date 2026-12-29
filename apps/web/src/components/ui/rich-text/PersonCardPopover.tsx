import { Popover } from "radix-ui";
import { useMemo, type ReactNode } from "react";

interface PersonCardPopoverProps {
  place: DOMRect;
  children: ReactNode;
  onEnter: () => void;
  onLeave: () => void;
  onClose: () => void;
}

export function PersonCardPopover(props: PersonCardPopoverProps) {
  const { place, children, onEnter, onLeave, onClose } = props;
  const anchor = useMemo(() => ({ current: { getBoundingClientRect: () => place } }), [place]);
  function keepFocus(event: Event) {
    event.preventDefault();
  }
  return (
    <Popover.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Popover.Anchor virtualRef={anchor} />
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-label="Profile"
          onOpenAutoFocus={keepFocus}
          onCloseAutoFocus={keepFocus}
          onFocusOutside={keepFocus}
          // What happens in here isn't meant for the text around the name.
          onPointerOver={(event) => {
            event.stopPropagation();
            onEnter();
          }}
          onPointerLeave={onLeave}
          onPointerDown={(event) => {
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.stopPropagation();
            if (event.target instanceof Element && event.target.closest("a, button")) {
              onClose();
            }
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
          }}
          className="z-50 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-panel-raised p-4 text-sm text-text shadow-xl shadow-black/40"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
