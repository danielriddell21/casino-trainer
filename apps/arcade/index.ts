/* After hours: the arcade in the closed casino. The app loads this the first time the player goes in, and reaches it as app.Arcade.
   A machine is a folder here with a machine.ts of its own (what is in it: machine.ts beside this file). The room finds it by itself */
import { app } from '@casino/state';
import { enter, keys } from './room.ts';
import { room } from './standing.svelte.ts';

app.Arcade = { enter, keys, room, playing: () => !!room.run };
