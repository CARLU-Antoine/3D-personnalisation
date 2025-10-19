import React, { useState, useRef, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import "./ModelEditor.css";


function EditableModel({
  url,
  setSelectedMesh
}: {
  url: string | null;
  setSelectedMesh: (m: any) => void;
}) {
  if (!url) return null;
  const gltf = useGLTF(url) as any;
  const scene = gltf.scene;
  const groupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const meshesRef = useRef<Map<string, boolean>>(new Map());

  // Centre le modèle
  useEffect(() => {
    if (groupRef.current && controlsRef.current) {
      const box = new THREE.Box3().setFromObject(groupRef.current);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);

      groupRef.current.position.x = -center.x;
      groupRef.current.position.y = -center.y;
      groupRef.current.position.z = -center.z;

      controlsRef.current.target.set(0, 0, 0);
      camera.position.set(0, maxDim * 0.5, maxDim * 2);
      controlsRef.current.update();
    }
  }, [scene, camera]);

  // Lorsqu'on clique sur une pièce
const handleClick = (event: any) => {
    event.stopPropagation();

    const containerColorPicker = document.getElementById('container-color-picker') as HTMLDivElement;
    const buttonClosePicker = document.getElementById('button-close-container-picker') as HTMLButtonElement;

  

    // Affiche et positionne le container
    containerColorPicker.style.display = 'flex';
    containerColorPicker.style.position = 'absolute';
    containerColorPicker.style.zIndex = '9999';
    containerColorPicker.style.left = (event.clientX + 10) + 'px';
    containerColorPicker.style.top = (event.clientY + 10) + 'px';

      // Gestion du bouton de fermeture du color picker
    buttonClosePicker.onclick = () => {
        containerColorPicker.style.display = 'none';
    };

    // Gestion du mesh sélectionné
    if (event.object && event.object.isMesh) {
        const mesh = event.object as THREE.Mesh;

        // Clone le matériau si nécessaire
        if (!meshesRef.current.has(mesh.uuid)) {
            if (mesh.material) {
                mesh.material = Array.isArray(mesh.material)
                    ? mesh.material.map((m) => m.clone())
                    : mesh.material.clone();
            }
            meshesRef.current.set(mesh.uuid, true);
        }

        setSelectedMesh(mesh);
    }

};


  return (
    <group ref={groupRef}>
      <primitive object={scene} onClick={handleClick} />
      <OrbitControls ref={controlsRef} />
    </group>
  );
}

export default function ModelEditor() {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [selectedMesh, setSelectedMesh] = useState<THREE.Mesh | null>(null);
  const [color, setColor] = useState("#ffffff");

  // Charger un fichier GLB/GLTF
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFileUrl(url);
      setSelectedMesh(null);
    }
  };

  // Applique la couleur en temps réel dès qu’on modifie l’input
  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement> | any) => {

    const newColor = e.target.value;
    setColor(newColor);
    if (selectedMesh && selectedMesh.material) {
      const materials = Array.isArray(selectedMesh.material)
        ? selectedMesh.material
        : [selectedMesh.material];
      materials.forEach((mat: any) => {
        if (mat && mat.color) mat.color.set(newColor);
      });
    }
  };


  // Met à jour le color picker quand on sélectionne une pièce
  useEffect(() => {
    if (selectedMesh && selectedMesh.material) {
      const mat = Array.isArray(selectedMesh.material)
        ? selectedMesh.material[0]
        : selectedMesh.material;
      const meshMat = mat as THREE.MeshStandardMaterial;
      if (meshMat && meshMat.color) {
        const hexColor = "#" + meshMat.color.getHexString();
        setColor(hexColor);
      }
    }
  }, [selectedMesh]);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column"
      }}
    >
      {!fileUrl ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100vh",
            background: "linear-gradient(to bottom right, #1f2937, #111827)"
          }}
        >
          <div
            style={{
              background: "white",
              padding: "2rem",
              borderRadius: "1rem",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
              maxWidth: "400px",
              width: "100%"
            }}
          >
            <input
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              style={{
                width: "100%",
                padding: "0.5rem",
                borderRadius: "0.5rem",
                border: "2px dashed #d1d5db",
                cursor: "pointer",
                color: "#6b7280"
              }}
            />
            <p
              style={{
                marginTop: "1rem",
                textAlign: "center",
                color: "#6b7280",
                fontSize: "0.875rem"
              }}
            >
              Sélectionne un fichier GLB ou GLTF
            </p>
          </div>
        </div>
      ) : (
        <>
          <div
            style={{
              background: "white",
              padding: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}
          >
            <button
              onClick={() => {
                setFileUrl(null);
                setSelectedMesh(null);
              }}
            >
              ← Nouveau modèle
            </button>
            <div id="container-color-picker">
              <button id="button-close-container-picker">X</button>
              <span>Changer la couleur :</span>
              <input
                type="color"
                value={color}
                onChange={handleColorChange}
                onInput={handleColorChange}
              />
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <Canvas shadows camera={{ position: [0, 0, 5] }}>
              <color attach="background" args={["#1a1a1a"]} />
              <ambientLight intensity={0.5} />
              <directionalLight
                position={[10, 10, 10]}
                intensity={1}
                castShadow
              />
              <EditableModel
                url={fileUrl}
                setSelectedMesh={setSelectedMesh}
              />
              <gridHelper args={[20, 20, "#444", "#222"]} />
            </Canvas>
          </div>
        </>
      )}
    </div>
  );
}


