// The one serial number every doctor has, or "" when they differ or a doctor has none. `fallback` is the clinic's
// number, used for a doctor without one of their own.
// No imports on purpose: scripts/visiting-days.test.mjs runs this with plain Node.
export function sharedNumber(doctors, fallback = "") {
  const numbers = new Set(doctors.map((d) => d.serial_phone || fallback || ""));
  return numbers.size === 1 ? [...numbers][0] : "";
}
