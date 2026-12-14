export function browserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function timezoneOptions() {
  const automatic = { value: "", label: `Automatic (${browserTimezone()})` };
  const zones = Intl.supportedValuesOf("timeZone").map((zone) => ({
    value: zone,
    label: zone.replaceAll("_", " "),
  }));
  return [automatic, ...zones];
}
