import "detox"

export const COMMON_TIMEOUT = 10_000

/** Waits until the matched element is visible, then returns it. */
export async function waitUntilVisible(
  matcher: Detox.NativeMatcher,
  timeout: number = COMMON_TIMEOUT,
): Promise<Detox.IndexableNativeElement> {
  await waitFor(element(matcher)).toBeVisible().withTimeout(timeout)
  return element(matcher)
}

export async function tapOn(
  matcher: Detox.NativeMatcher,
  timeout: number = COMMON_TIMEOUT,
): Promise<void> {
  const target = await waitUntilVisible(matcher, timeout)
  await target.tap()
}
