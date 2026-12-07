import { createContext, useContext } from 'react';
import type { Mode } from './types';

/** The service's mode, provided by App once `/api/status` answered. Sections read it; they never decide it. */
export const ModeContext = createContext<Mode>('production');
export const useMode = (): Mode => useContext(ModeContext);
