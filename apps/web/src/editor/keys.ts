/**
 * The key that toggles CodeMirror's "Tab moves focus" mode: Ctrl+M everywhere but on macOS, where Ctrl+M
 * is a text-editing key and CodeMirror uses Shift+Alt+M instead. `platform` is the browser's platform
 * string ("MacIntel", "macOS", "Win32", ...); an unknown one gets the common label.
 */
export function tabFocusKeyLabel(platform: string): string {
  return platform.startsWith('Mac') || platform === 'macOS' ? 'Shift+Alt+M' : 'Ctrl+M';
}

interface NavigatorWithUserAgentData {
  userAgentData?: { platform?: string };
  platform?: string;
}

/** The running browser's platform string, preferring the newer userAgentData when it is there. */
export function currentPlatform(nav: NavigatorWithUserAgentData = navigator): string {
  return nav.userAgentData?.platform ?? nav.platform ?? '';
}
