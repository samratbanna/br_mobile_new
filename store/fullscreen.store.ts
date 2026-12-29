import {create} from 'zustand';

/** A page that wants the whole screen (landscape video on Android): app/_layout.tsx takes its safe area away */
export const useFullscreenPage = create<{on: boolean}>(() => ({on: false}));
