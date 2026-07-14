'use client';

import { Suspense, useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Text, Image as DreiImage, useTexture } from '@react-three/drei';
import { useGalleryStore, Artwork } from '../../store/useGalleryStore';
import Player from './Player';

// ==========================================
// MÖBEL (Reagiert auf Performance-Modus)
// ==========================================
function MuseumBench({ position, lowPerf }: { position: [number, number, number]; lowPerf: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]} castShadow={!lowPerf}>
        <boxGeometry args={[4.0, 0.3, 1.6]} />
        <meshStandardMaterial color="#C5A059" metalness={lowPerf ? 0 : 0.6} roughness={lowPerf ? 1.0 : 0.3} />
      </mesh>
      <mesh position={[0, 0.45, 0]} castShadow={!lowPerf} receiveShadow={!lowPerf}>
        <boxGeometry args={[4.2, 0.3, 1.8]} />
        <meshStandardMaterial color="#1A1F2B" roughness={1.0} />
      </mesh>
    </group>
  );
}

// ==========================================
// ARCHITEKTUR: Decke (Reagiert auf Performance-Modus)
// ==========================================
function FloatingCeiling({ lowPerf }: { lowPerf: boolean }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.2, -10]} receiveShadow={!lowPerf}>
        <planeGeometry args={[20, 60]} />
        <meshStandardMaterial color="#050404" roughness={1.0} />
      </mesh>
      
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 8.0, -10]} receiveShadow={!lowPerf}>
        <planeGeometry args={[19.5, 59.5]} />
        <meshStandardMaterial 
          color="#2a2420" 
          roughness={1.0} 
          emissive="#1a120c"        
          emissiveIntensity={lowPerf ? 0.2 : 0.6}   
        />
      </mesh>
    </group>
  );
}

function Floor({ lowPerf }: { lowPerf: boolean }) {
  const texture = useTexture('/fischgraet.jpg');
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 30);
  texture.colorSpace = THREE.SRGBColorSpace;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow={!lowPerf}>
      <planeGeometry args={[20, 60]} />
      <meshStandardMaterial map={texture} roughness={lowPerf ? 1.0 : 0.65} metalness={0.0} />
    </mesh>
  );
}

function ArtworkItem({ 
  artwork, 
  index, 
  setHoveredArt,
  lowPerf
}: { 
  artwork: Artwork;
  index: number;
  setHoveredArt: (idx: number | null) => void;
  lowPerf: boolean;
}) {
  const lightRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);

  useEffect(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current;
    }
  }, []);

  const texture = useTexture(artwork.imageUrl);
  const imgData = texture.image as { width: number, height: number };
  const aspectRatio = imgData.width / imgData.height;
  
  const imageHeight = 2.7;
  const imageWidth = imageHeight * aspectRatio;

  const frameWidth = imageWidth + 0.7;
  const frameHeight = imageHeight + 0.7;
  
  const passepartoutWidth = imageWidth + 0.3;
  const passepartoutHeight = imageHeight + 0.3;

  const infoBoardXPosition = (frameWidth / 2) + 1.0; 

  const isLeftWall = index % 2 === 0;
  const zPosition = 5 - Math.floor(index / 2) * 12;
  const xPosition = isLeftWall ? -9.9 : 9.9;
  const yRotation = isLeftWall ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group position={[xPosition, 3.5, zPosition]} rotation={[0, yRotation, 0]}>
      
      <object3D ref={targetRef} position={[0, 0, 0]} />

      <mesh 
        position={[0, 0, 0.2]} 
        onPointerOver={(e) => { e.stopPropagation(); setHoveredArt(index); }}
        onPointerOut={(e) => { e.stopPropagation(); setHoveredArt(null); }}
      >
        <boxGeometry args={[frameWidth + 0.6, frameHeight + 0.6, 0.2]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <mesh position={[0, 0, -0.05]} castShadow={!lowPerf} receiveShadow={!lowPerf}>
        <boxGeometry args={[frameWidth, frameHeight, 0.1]} />
        <meshStandardMaterial color="#8c6a43" roughness={lowPerf ? 1.0 : 0.4} metalness={lowPerf ? 0 : 0.2} />
      </mesh>

      <mesh position={[0, 0, 0]} castShadow={!lowPerf} receiveShadow={!lowPerf}>
        <boxGeometry args={[passepartoutWidth, passepartoutHeight, 0.1]} />
        <meshStandardMaterial color="#f7f3e8" roughness={1.0} />
      </mesh>

      <DreiImage 
        url={artwork.imageUrl} 
        scale={[imageWidth, imageHeight]} 
        position={[0, 0, 0.06]}
      />

      <group position={[0, 3.6, 1.9]}>
        <mesh rotation={[-Math.PI / 3.5, 0, 0]} castShadow={!lowPerf}>
          <cylinderGeometry args={[0.06, 0.06, 0.25]} />
          <meshStandardMaterial color="#222222" roughness={0.5} />
        </mesh>

        <spotLight 
          ref={lightRef}
          position={[0, 0, 0]} 
          angle={0.9}       
          penumbra={1.0}     
          intensity={160}    
          color="#ffdaa6"    
          distance={15} 
          decay={1.5}
          castShadow={!lowPerf} 
          shadow-mapSize={[1024, 1024]} 
          shadow-bias={-0.0001} 
        />
      </group>

      <group position={[infoBoardXPosition, -0.8, -0.07]}>
        <mesh position={[0, 0, 0]} castShadow={!lowPerf}>
          <boxGeometry args={[1.2, 0.6, 0.05]} />
          <meshStandardMaterial color="#f2efe9" roughness={1.0} />
        </mesh>
        <Text position={[0, 0.2, 0.03]} fontSize={0.075} color="#2c251e" maxWidth={1.0} textAlign="center">
          {artwork.title}
        </Text>
        <Text position={[0, 0.09, 0.03]} fontSize={0.06} color="#8b5a2b" letterSpacing={0.05}>
          {artwork.year}
        </Text>
        <Text position={[0, -0.01, 0.03]} fontSize={0.04} color="#5c534c" maxWidth={1.1} textAlign="center">
          Material: {artwork.medium}
        </Text>
        <Text position={[0, -0.1, 0.03]} fontSize={0.04} color="#5c534c" maxWidth={1.1} textAlign="center">
          Größe: {artwork.dimensions}
        </Text>
        <Text position={[0, -0.19, 0.03]} fontSize={0.04} color="#5c534c" maxWidth={1.1} textAlign="center">
          Ort: {artwork.location}
        </Text>
      </group>

    </group>
  );
}

export default function GalleryScene() {
  const { currentArtist, viewingArtwork, setViewingArtwork, isFetchingWikidata } = useGalleryStore();
  const [hoveredArt, setHoveredArt] = useState<number | null>(null);
  
  const [lowPerformance, setLowPerformance] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewingArtwork) return; 
      if (e.key === 'Enter') {
        if (hoveredArt !== null && currentArtist?.artworks) {
          const art = currentArtist.artworks[hoveredArt % currentArtist.artworks.length];
          setViewingArtwork({ ...art, uniqueKey: `${art.id}-${hoveredArt}` });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hoveredArt, viewingArtwork, currentArtist, setViewingArtwork]);

  if (!currentArtist || !currentArtist.artworks) return null;

  const displayArtworks: any[] = [];
  for (let i = 0; i < 6; i++) {
    const art = currentArtist.artworks[i % currentArtist.artworks.length];
    if (art) displayArtworks.push({ ...art, uniqueKey: `${art.id}-${i}` });
  }

  return (
    <div className="absolute inset-0 bg-stone-100 z-0">
      
      {/* 🛠️ PERFORMANCE TOGGLE BUTTON */}
      <div className="absolute bottom-6 right-6 z-50 pointer-events-auto">
        <button 
          onClick={() => setLowPerformance(!lowPerformance)}
          className={`px-4 py-2 text-xs font-mono border rounded tracking-wider transition-all shadow-sm ${
            lowPerformance 
              ? 'bg-amber-600 text-white border-amber-500 hover:bg-amber-700' 
              : 'bg-white/80 text-neutral-800 border-neutral-300 hover:bg-white'
          }`}
        >
          {lowPerformance ? '🚀 MODUS: LOW-PERF (AN)' : '✨ MODUS: HIGH-QUALITY'}
        </button>
      </div>

      {!viewingArtwork && (
        <div className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-neutral-800/50 rounded-full -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none"></div>
      )}

      {hoveredArt !== null && !viewingArtwork && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 text-neutral-800 font-mono tracking-widest z-40 pointer-events-none bg-white/80 px-6 py-3 border border-neutral-300 rounded shadow-sm animate-fade-in">
          [ENTER] BILD BETRACHTEN
        </div>
      )}

      {isFetchingWikidata && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 text-amber-800 font-mono tracking-widest z-40 bg-white/90 px-6 py-2 border border-amber-200 rounded-full text-xs animate-pulse pointer-events-none shadow-sm">
          Lade Live-Kunstwerke aus Wikidata...
        </div>
      )}

      {/* HIER WURDE DER DPR-TRICK UND DIE KANTENGLÄTTUNG EINGEBAUT */}
      <Canvas 
        shadows={!lowPerformance} 
        camera={{ position: [0, 1.5, 12], fov: 50 }}
        dpr={lowPerformance ? 1 : [1, 2]} 
        gl={{ antialias: !lowPerformance }}
      >
        <Suspense fallback={null}>
          
          <hemisphereLight color="#ffdfb8" groundColor="#4a3728" intensity={0.5} />
          <ambientLight intensity={0.25} color="#ffce99" />
          <directionalLight position={[0, 20, 10]} intensity={0.4} color="#ffecd6" castShadow={!lowPerformance} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />

          <pointLight position={[0, 4, -10]} intensity={35} color="#ffdfb8" distance={25} decay={2} />
          <pointLight position={[0, 4, -25]} intensity={35} color="#ffdfb8" distance={25} decay={2} />

          <Floor lowPerf={lowPerformance} />
          <FloatingCeiling lowPerf={lowPerformance} />

          <mesh position={[-9.85, 7.9, -10]}><boxGeometry args={[0.08, 0.05, 60]} /><meshBasicMaterial color="#cc905c" /></mesh>
          <mesh position={[9.85, 7.9, -10]}><boxGeometry args={[0.08, 0.05, 60]} /><meshBasicMaterial color="#cc905c" /></mesh>

          <mesh position={[-10, 4, -10]} rotation={[0, Math.PI / 2, 0]} receiveShadow={!lowPerformance}>
            <planeGeometry args={[60, 8]} />
            <meshStandardMaterial color="#d4c8b8" roughness={1.0} />
          </mesh>

          <mesh position={[10, 4, -10]} rotation={[0, -Math.PI / 2, 0]} receiveShadow={!lowPerformance}>
            <planeGeometry args={[60, 8]} />
            <meshStandardMaterial color="#d4c8b8" roughness={1.0} />
          </mesh>

          <mesh position={[0, 4, 19.9]} rotation={[0, Math.PI, 0]} receiveShadow={!lowPerformance}>
            <planeGeometry args={[20, 8]} />
            <meshStandardMaterial color="#d4c8b8" roughness={1.0} />
          </mesh>

          <group position={[0, 0, -39.9]}>
            <mesh position={[0, 4, 0]} receiveShadow={!lowPerformance}>
              <planeGeometry args={[20, 8]} />
              <meshStandardMaterial color="#d4c8b8" roughness={1.0} />
            </mesh>
            
            <pointLight position={[0, 4.5, 3]} intensity={80} color="#ffdaa6" distance={15} decay={2} />
            
            <Text position={[0, 4.5, 0.1]} fontSize={1.2} color="#2c251e" letterSpacing={0.15}>
              {currentArtist.name.toUpperCase()}
            </Text>
            <Text position={[0, 3.5, 0.1]} fontSize={0.3} color="#8b5a2b" letterSpacing={0.2}>
              {currentArtist.epoch.toUpperCase()} | {currentArtist.activeYears}
            </Text>
          </group>

          <MuseumBench position={[0, 0, -5]} lowPerf={lowPerformance} />
          <MuseumBench position={[0, 0, -20]} lowPerf={lowPerformance} />

          {displayArtworks.map((artwork, index) => (
            <ArtworkItem 
              key={artwork.uniqueKey} 
              artwork={artwork} 
              index={index} 
              setHoveredArt={setHoveredArt} 
              lowPerf={lowPerformance}
            />
          ))}

          <Player />

        </Suspense>
      </Canvas>
    </div>
  );
}