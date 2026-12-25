const KEY = "devidian.last-chat";

// The chat you had open last, to come back to.
export const lastRoom = () => localStorage.getItem(KEY);

export function keepLastRoom(roomId: string) {
  localStorage.setItem(KEY, roomId);
}
