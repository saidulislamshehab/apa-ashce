import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lightweight animated 3D Dhaka twilight highway backdrop for the Main Menu.
 */
export function MenuBackdrop3D() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071510);
    scene.fog = new THREE.FogExp2(0x071510, 0.022);

    const camera = new THREE.PerspectiveCamera(58, el.clientWidth / el.clientHeight, 0.5, 160);
    camera.position.set(0, 5.2, 16);
    camera.lookAt(0, 1.5, -35);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0x34d399, 0x052e16, 0.9);
    const dir = new THREE.DirectionalLight(0xfde047, 1.1);
    dir.position.set(12, 24, 15);
    scene.add(hemi, dir);

    // Highway strip
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 220),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -70;
    scene.add(road);

    // Animated lane dashes
    const dashes: THREE.Mesh[] = [];
    const dashGeo = new THREE.BoxGeometry(0.32, 0.06, 4.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(dashGeo, dashMat);
      m.position.set(0, 0.03, 12 - i * 11);
      scene.add(m);
      dashes.push(m);
    }

    // Stylized silhouette skyline
    const towers: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 8 + (i % 5) * 5;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, h, 5.5),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0x0f2920 : 0x172554, roughness: 0.85 })
      );
      box.position.set(side * (14 + (i % 3) * 5), h / 2, 10 - i * 6.5);
      scene.add(box);
      towers.push(box);
    }

    // Red-and-green taillight / street glow orbs
    const lights: THREE.Mesh[] = [];
    const rMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const gMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), i % 2 === 0 ? rMat : gMat);
      lamp.position.set(side * 9.8, 5.6, 10 - i * 12);
      scene.add(lamp);
      lights.push(lamp);
    }

    // Hero getaway SUV cruising smoothly in distance
    const hero = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.0, 4.6),
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.75, roughness: 0.25 })
    );
    body.position.y = 0.85;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.75, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 })
    );
    cabin.position.set(0, 1.65, 0.1);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.12), rMat);
    tailL.position.set(-0.78, 0.9, 2.32);
    const tailR = tailL.clone();
    tailR.position.x = 0.78;
    hero.add(body, cabin, tailL, tailR);
    hero.position.set(-2.5, 0, -14);
    scene.add(hero);

    let raf = 0;
    const start = performance.now();

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = (now - start) / 1000;
      const spd = 28;
      for (const d of dashes) {
        d.position.z += spd * 0.016;
        if (d.position.z > 20) d.position.z -= 176;
      }
      for (const tw of towers) {
        tw.position.z += spd * 0.016;
        if (tw.position.z > 24) tw.position.z -= 156;
      }
      for (const l of lights) {
        l.position.z += spd * 0.016;
        if (l.position.z > 20) l.position.z -= 168;
      }
      hero.position.x = Math.sin(t * 0.9) * 3.8;
      hero.rotation.y = Math.cos(t * 0.9) * 0.09;
      camera.position.x = Math.sin(t * 0.35) * 1.6;
      camera.lookAt(hero.position.x * 0.35, 1.5, -32);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={ref} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />;
}
