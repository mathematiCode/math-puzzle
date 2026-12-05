import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  ReactNode,
} from 'react';

/**
 * On higher levels pieces normally hide their internal grid lines (see issue
 * #57). While a piece is being cut we want the grid back so the player can see
 * exactly where the cut lands, and we keep it visible through the cut's
 * separation animation on the two resulting halves — then let it fade away once
 * they're fully apart.
 *
 * This context tracks the ids of pieces whose grid should currently be revealed
 * because of a just-made cut. `revealGridFor` adds them and schedules their
 * removal after the separation window; when they're removed the grid border
 * transitions back to transparent (the fade is a CSS transition on the cells).
 * The piece *being* cut reveals its grid directly from `cuttingPieceId`, so it
 * isn't tracked here.
 */

// How long the grid stays fully visible on the new halves after a cut — long
// enough to cover the separation glide — before it starts fading out.
export const GRID_REVEAL_HOLD_MS = 650;
// How long the grid lines take to fade from black to transparent.
export const GRID_FADE_MS = 450;

type CutGridRevealContextType = {
  revealedIds: Set<string>;
  revealGridFor: (ids: string[]) => void;
};

const CutGridRevealContext = createContext<CutGridRevealContextType | null>(
  null
);

export function CutGridRevealProvider({ children }: { children: ReactNode }) {
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const revealGridFor = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setRevealedIds(prev => {
      const next = new Set(prev);
      ids.forEach(id => next.add(id));
      return next;
    });
    const timeout = setTimeout(() => {
      setRevealedIds(prev => {
        const next = new Set(prev);
        ids.forEach(id => next.delete(id));
        return next;
      });
    }, GRID_REVEAL_HOLD_MS);
    timeoutsRef.current.push(timeout);
  }, []);

  return (
    <CutGridRevealContext.Provider value={{ revealedIds, revealGridFor }}>
      {children}
    </CutGridRevealContext.Provider>
  );
}

export const useCutGridReveal = () => {
  const context = useContext(CutGridRevealContext);
  if (!context) {
    throw new Error(
      'useCutGridReveal must be used within a CutGridRevealProvider'
    );
  }
  return context;
};
