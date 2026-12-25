import type { LiveEvent, LiveMessage } from "@devidian/shared";
import { act } from "@testing-library/react";
import { vi } from "vitest";

// Stands in for the line to the server, to say what others do.
export function installFakeLive() {
  const sockets: FakeSocket[] = [];
  const sent: LiveMessage[] = [];

  class FakeSocket {
    static OPEN = 1;
    static CLOSED = 3;
    readyState = 1;
    onmessage: ((event: { data: string }) => void) | undefined;
    onclose: (() => void) | undefined;
    constructor() {
      sockets.push(this);
    }
    send(data: string) {
      sent.push(JSON.parse(data) as LiveMessage);
    }
    close() {
      this.readyState = 3;
    }
  }

  vi.stubGlobal("WebSocket", FakeSocket);
  return {
    sockets,
    sent,
    watched: () => sent.filter((message) => message.type === "watch").at(-1)?.places ?? [],
    say: (event: LiveEvent) => {
      act(() => {
        sockets.at(-1)?.onmessage?.({ data: JSON.stringify(event) });
      });
    },
    drop: () => {
      act(() => {
        sockets.at(-1)?.onclose?.();
      });
    },
  };
}
