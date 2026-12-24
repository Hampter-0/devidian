// Office files may put any prefix before the names of their elements, so only the names count.
export function all(parent: Document | Element | undefined, name: string) {
  return [...(parent?.getElementsByTagNameNS("*", name) ?? [])];
}

export function first(parent: Document | Element | undefined, name: string) {
  return all(parent, name)[0];
}

export function numberOf(element: Element | undefined, attribute: string) {
  const value = element?.getAttribute(attribute);
  if (value === null || value === undefined || value === "") {
    return undefined;
  }
  return Number(value);
}

export function isOn(element: Element | undefined, attribute: string) {
  return ["1", "true"].includes(element?.getAttribute(attribute) ?? "");
}

export function parseXml(text: string) {
  return new DOMParser().parseFromString(text, "application/xml");
}
