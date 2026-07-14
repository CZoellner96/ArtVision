import { useEffect, useState } from 'react';
import { useGalleryStore } from '../../store/useGalleryStore';

export const usePlayerControls = () => {
  const [movement, setMovement] = useState({
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
  });

  const { viewingArtwork } = useGalleryStore();

  useEffect(() => {
    // WICHTIG: Wenn das Bild offen ist, ignorieren wir Tasten komplett.
    if (viewingArtwork) {
      setMovement({ moveForward: false, moveBackward: false, moveLeft: false, moveRight: false });
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': setMovement((m) => ({ ...m, moveForward: true })); break;
        case 'KeyS': setMovement((m) => ({ ...m, moveBackward: true })); break;
        case 'KeyA': setMovement((m) => ({ ...m, moveLeft: true })); break;
        case 'KeyD': setMovement((m) => ({ ...m, moveRight: true })); break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': setMovement((m) => ({ ...m, moveForward: false })); break;
        case 'KeyS': setMovement((m) => ({ ...m, moveBackward: false })); break;
        case 'KeyA': setMovement((m) => ({ ...m, moveLeft: false })); break;
        case 'KeyD': setMovement((m) => ({ ...m, moveRight: false })); break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [viewingArtwork]); // Hook reagiert auf Änderung des Overlay-Status

  return movement;
};