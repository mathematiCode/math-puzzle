import { createContext, useState, useContext } from 'react';
import useLocalStorageState from 'use-local-storage-state';
import {
  CurrentLevelContext,
  CurrentLevelContextType,
} from './CurrentLevel';
import { Piece } from '../types/piece';
import {
  createInitialPieces,
  createSamplePiece,
  isSample,
} from '../Game/utils/piece';
import Hotjar from '@hotjar/browser';

export interface PiecesInPlayContextType {
  piecesInPlay: Piece[];
  movePiece: (pieceId: string, newLocation: string | null) => void;
  updateDimensions: (pieceId: string, width: number, height: number) => void;
  splitPiece: (parentId: string, childA: Piece, childB: Piece) => void;
  combinePieces: (
    stationaryId: string,
    draggedId: string,
    combined: Piece
  ) => void;
  resetPieces: () => void;
  resetSamplePiece: () => void;
  setPiecesForNewLevel: (newPieces?: Piece[]) => void;
  setPieceStability: (pieceId: string, isStable: boolean) => void;
  resetStabilityOfAllPieces: () => void;
}

export const PiecesInPlayContext =
  createContext<PiecesInPlayContextType | null>(null);

export function PiecesInPlayProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { initialPieces, currentLevel } =
    useContext<CurrentLevelContextType>(CurrentLevelContext);
  const [piecesInPlay, setPiecesInPlay] = useLocalStorageState<Piece[]>(
    'piecesInPlay', {
    defaultValue: initialPieces
  });

  // All mutators use the functional update form of setPiecesInPlay. A single
  // event handler (e.g. a drag drop) fires several of these in a row, so each
  // must build on the latest state rather than the stale `piecesInPlay` closure,
  // otherwise later updates clobber earlier ones (e.g. stability overwriting a
  // just-applied location).
  function movePiece(pieceId: string, newLocation: string | null) {
    const piece = piecesInPlay.find(piece => piece.id === pieceId);
    if (!piece) {
      console.error('Piece not found');
      return;
    }
    const oldLocation = piece.location;
    setPiecesInPlay(prevPieces =>
      prevPieces.map(piece =>
        piece.id === pieceId ? { ...piece, location: newLocation } : piece
      )
    );
    if (newLocation == null && oldLocation !== null) {
      Hotjar.event('move off of board');
    }
  }

  function updateDimensions(pieceId: string, newWidth: number, newHeight: number) {
    if (piecesInPlay.findIndex(piece => piece.id === pieceId) === -1) {
      console.error('Piece not found');
      return;
    }
    setPiecesInPlay(prevPieces =>
      prevPieces.map(piece =>
        piece.id === pieceId
          ? { ...piece, width: newWidth, height: newHeight }
          : piece
      )
    );
  }

  // Replace a parent piece with its two split children, inserting them at the
  // parent's position so the pair keeps the parent's place in the tray/array
  // (their dewey-decimal order paths also sort them adjacent there) rather than
  // being appended to the end. The children are precomputed by createSplitPieces
  // so the caller can also register their board squares with the same objects.
  function splitPiece(parentId: string, childA: Piece, childB: Piece) {
    setPiecesInPlay(prevPieces => {
      const index = prevPieces.findIndex(piece => piece.id === parentId);
      if (index === -1) {
        console.error('Piece not found');
        return prevPieces;
      }
      const nextPieces = [...prevPieces];
      nextPieces.splice(index, 1, childA, childB);
      return nextPieces;
    });
  }

  // Merge two tray pieces into one: replace the stationary (target) piece in
  // place with the combined piece so it keeps that slot in the tray, and drop
  // the dragged piece. The combined piece is precomputed by createCombinedPiece.
  // Inverse of splitPiece. Functional update form so it composes with the other
  // mutators fired in the same drag-end handler.
  function combinePieces(
    stationaryId: string,
    draggedId: string,
    combined: Piece
  ) {
    setPiecesInPlay(prevPieces => {
      const index = prevPieces.findIndex(piece => piece.id === stationaryId);
      if (index === -1) {
        console.error('Piece not found');
        return prevPieces;
      }
      return prevPieces
        .map(piece => (piece.id === stationaryId ? combined : piece))
        .filter(piece => piece.id !== draggedId);
    });
  }

  function resetPieces() {
    try {
      setPiecesInPlay(createInitialPieces(currentLevel));
    } catch (error) {
      console.error('Error resetting pieces:', error);
    }
  }


  function setPiecesForNewLevel(newPieces?: Piece[]) {
    setPiecesInPlay(newPieces || initialPieces);
  }

  // Restore the How to Play sample piece to a single fresh 3x2 piece, discarding
  // any changes made while trying out the tools (rotate/cut can leave it resized
  // or split into several sample-kind pieces). Leaves the real puzzle pieces
  // untouched. Called when the instructions modal closes.
  function resetSamplePiece() {
    setPiecesInPlay(prevPieces => [
      createSamplePiece(),
      ...prevPieces.filter(piece => !isSample(piece)),
    ]);
  }

  function setPieceStability(pieceId: string, isStable: boolean) {
    const piece = piecesInPlay.find(piece => piece.id === pieceId);
    if (!piece) {
      console.error('Piece not found');
      return;
    }
    if (isSample(piece)) {
      return;
    }
    setPiecesInPlay(prevPieces =>
      prevPieces.map(piece =>
        piece.id === pieceId ? { ...piece, isStable } : piece
      )
    );
  }


  function resetStabilityOfAllPieces() {
    setPiecesInPlay(prevPieces =>
      prevPieces.map(piece => ({ ...piece, isStable: true }))
    );
  }
   
    
  return (
    <PiecesInPlayContext.Provider
      value={{
        piecesInPlay,
        movePiece,
        updateDimensions,
        splitPiece,
        combinePieces,
        resetPieces,
        resetSamplePiece,
        setPiecesForNewLevel,
        setPieceStability,
        resetStabilityOfAllPieces,
      }}
    >
      {children}
    </PiecesInPlayContext.Provider>
  );
}

export const usePiecesInPlay = () => {
  const context = useContext<PiecesInPlayContextType | null>(PiecesInPlayContext);
  if (!context) {
    throw new Error('usePiecesInPlay must be used within a PiecesInPlayProvider');
  }
  return context;
};