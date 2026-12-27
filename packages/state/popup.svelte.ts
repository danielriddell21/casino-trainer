/* The popup in the middle of the page. There is one, and it holds one thing at a time: xmod(what, props) shows a snippet from one of the Popups.svelte files.
   What it shows is made once, when it opens; something that changes while it is open keeps that in $state of its own */
import type { Snippet } from 'svelte';
import { Screen } from './screen.svelte.ts';

export const popup = new Screen();
let what: Snippet<[any]> | null = null;
let props: any = null;

export function popupShow(snippet: Snippet<[any]>, given = {}) {
  what = snippet;
  props = given;
  popup.redraw();
}
export const popupNow = () => (what ? { what, props } : null);
