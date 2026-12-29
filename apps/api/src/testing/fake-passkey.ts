import { createHash, createSign, generateKeyPairSync, randomBytes } from "node:crypto";

const text = (value: string) =>
  Buffer.concat([Buffer.from([0x60 + value.length]), Buffer.from(value)]);
const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest();

const bytes = (value: Buffer) => Buffer.concat([Buffer.from([0x58, value.length]), value]);

// What a phone or security key does, for one passkey.
export function fakePasskey(origin: string) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const id = randomBytes(16);
  const { x = "", y = "" } = publicKey.export({ format: "jwk" });
  const device = { origin, checksPerson: true };
  let counter = 0;

  function authData(more: Buffer, flags: number) {
    counter += 1;
    const count = Buffer.alloc(4);
    count.writeUInt32BE(counter);
    let checked = 0;
    if (device.checksPerson) {
      checked = 0x04;
    }
    const rpId = sha256(new URL(origin).hostname);
    return Buffer.concat([rpId, Buffer.from([0x01 + checked + flags]), count, more]);
  }

  const clientData = (type: string, challenge: string) =>
    Buffer.from(JSON.stringify({ type, challenge, origin: device.origin, crossOrigin: false }));

  const envelope = (response: object) => ({
    id: id.toString("base64url"),
    rawId: id.toString("base64url"),
    type: "public-key",
    clientExtensionResults: {},
    response,
  });

  function create(challenge: string) {
    // An elliptic curve key in COSE: {1: 2, 3: -7, -1: 1, -2: x, -3: y}
    const key = Buffer.concat([
      Buffer.from([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21]),
      bytes(Buffer.from(x, "base64url")),
      Buffer.from([0x22]),
      bytes(Buffer.from(y, "base64url")),
    ]);
    const credential = Buffer.concat([Buffer.alloc(16), Buffer.from([0, id.length]), id, key]);
    const attestation = Buffer.concat([
      Buffer.from([0xa3]),
      text("fmt"),
      text("none"),
      text("attStmt"),
      Buffer.from([0xa0]),
      text("authData"),
      bytes(authData(credential, 0x40)),
    ]);
    return envelope({
      clientDataJSON: clientData("webauthn.create", challenge).toString("base64url"),
      attestationObject: attestation.toString("base64url"),
      transports: ["internal"],
    });
  }

  function get(challenge: string) {
    const client = clientData("webauthn.get", challenge);
    const data = authData(Buffer.alloc(0), 0);
    const signature = createSign("sha256")
      .update(Buffer.concat([data, sha256(client)]))
      .sign(privateKey);
    return envelope({
      clientDataJSON: client.toString("base64url"),
      authenticatorData: data.toString("base64url"),
      signature: signature.toString("base64url"),
    });
  }

  return Object.assign(device, { create, get });
}
