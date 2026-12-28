/* What the type check (tsconfig.json) can't see for itself. Only the check reads this file. */

// Elements are read by id and selector everywhere, so what they hold isn't checked: the check is for the app's own values
interface EventTarget {
  [key: string]: any;
}
// The browser turns these into words by itself
interface Element {
  setAttribute(name: string, value: string | boolean): void;
}
interface CSSStyleDeclaration {
  setProperty(name: string, value: string | number): void;
}

// Only on iPhone
interface Navigator {
  standalone?: boolean;
  audioSession?: {type: string; readonly state?: string; onstatechange?: (() => void) | null};
}
interface Window {
  DeviceMotionEvent: any;
}
