import type { AddPushDeviceInput, PushDevice } from "@devidian/shared";

export interface FakePushState {
  pushDevice: AddPushDeviceInput | null;
  otherPushDevices: PushDevice[];
}

export function fakePushState(): FakePushState {
  return { pushDevice: null, otherPushDevices: [] };
}

export function pushResponse(state: FakePushState, url: string, method: string, body: unknown) {
  if (url === "/api/push") {
    const devices = [...state.otherPushDevices];
    if (state.pushDevice) {
      devices.push({ id: "push-here", device: "Chrome on Windows", mobile: false, current: true });
    }
    return Response.json({ publicKey: "BPublicKey", devices });
  }
  if (url === "/api/push/device") {
    state.pushDevice = null;
    if (method === "PUT") {
      state.pushDevice = body as AddPushDeviceInput;
    }
    return new Response(null, { status: 204 });
  }
  if (url === "/api/push/test") {
    return new Response(null, { status: 204 });
  }
  return undefined;
}
