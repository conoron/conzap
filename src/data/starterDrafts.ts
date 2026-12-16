import type { PoemDraft, PoemFolder } from '../types/poetry';

export const DEFAULT_FOLDERS: PoemFolder[] = [
  { id: 'folder-notebooks', name: 'Notebooks', createdAt: 1730000000000 },
  { id: 'folder-sonnets', name: 'Sonnets & Forms', createdAt: 1730000001000 },
  { id: 'folder-haiku', name: 'Haiku & Sketches', createdAt: 1730000002000 },
];

export const STARTER_DRAFTS: PoemDraft[] = [
  {
    id: 'poem-1',
    title: 'Before the First Frost',
    fileName: 'before-the-first-frost.txt',
    folderId: 'folder-notebooks',
    status: 'revising',
    pinned: true,
    createdAt: 1730000100000,
    updatedAt: 1730000500000,
    content: `Along the orchard fence the lanterns sway,
Beneath a quiet sky of weathered slate;
The silver grass remembers summer's weight,
And shadows lengthen at the close of day.

A single crow ascends into the blue,
Where mist gathers softly round the hill,
And every breathless branch is standing still,
As twilight turns the meadow cold with dew.`,
  },
  {
    id: 'poem-2',
    title: 'Letter to the Tide',
    fileName: 'letter-to-the-tide.txt',
    folderId: 'folder-sonnets',
    status: 'draft',
    pinned: false,
    createdAt: 1730000200000,
    updatedAt: 1730000400000,
    content: `You carry salt and amber to the shore,
And leave the broken shells along the sand,
Yet never keep the promise that you swore
When moonlight washed across the quiet land.

Wait by the pier until the lanterns gleam,
And listen for the cadence of the night;
Perhaps the harbor holds a gentler dream
Before the morning brings its harsher light.`,
  },
  {
    id: 'poem-3',
    title: 'Station Platform, 6:10 AM',
    fileName: 'station-platform-610-am.txt',
    folderId: 'folder-haiku',
    status: 'final',
    pinned: false,
    createdAt: 1730000300000,
    updatedAt: 1730000300000,
    content: `Steam curls past the rail,
Cold brass bells along the track,
First train breaks the fog.`,
  },
];
