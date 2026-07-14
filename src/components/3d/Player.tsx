'use client';

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { usePlayerControls } from './usePlayerControls';
import { PointerLockControls } from '@react-three/drei';
import { useGalleryStore } from '../../store/useGalleryStore';

export default function Player() {
  const { moveForward, moveBackward, moveLeft, moveRight } = usePlayerControls();
  const { camera } = useThree();
  const { viewingArtwork } = useGalleryStore();

  const speed = 4;
  const direction = new Vector3();
  const frontVector = new Vector3();
  const sideVector = new Vector3();

  useEffect(() => {
    if (viewingArtwork) document.exitPointerLock?.();
  }, [viewingArtwork]);

  useFrame((state, delta) => {
    if (viewingArtwork) return; 
    
    frontVector.set(0, 0, Number(moveBackward) - Number(moveForward));
    sideVector.set(Number(moveLeft) - Number(moveRight), 0, 0);
    
    direction.subVectors(frontVector, sideVector).normalize().multiplyScalar(speed * delta);
    
    camera.translateX(direction.x);
    camera.translateZ(direction.z);
    
    // Höhe immer konstant halten
    camera.position.y = 1.5; 

    // --- NEU: Der unsichtbare Zaun (Collision Detection) ---
    // Passe diese Werte an die tatsächliche Größe deiner Wände an!
    const roomBounds = {
      minX: -9.5, // linke Wand
      maxX: 9.5,  // rechte Wand
      minZ: -39.5, // hintere Wand
      maxZ: 19.5  // vordere Wand
    };

    // Begrenze die Position der Kamera streng auf diese Werte
    camera.position.x = Math.max(roomBounds.minX, Math.min(roomBounds.maxX, camera.position.x));
    camera.position.z = Math.max(roomBounds.minZ, Math.min(roomBounds.maxZ, camera.position.z));
  });

  return viewingArtwork ? null : <PointerLockControls makeDefault />;
}