import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { constrained, touchDevice } from '../game/engine/GraphicsConfig';
import { checkWebGL } from './Renderer';

export function MenuBackdrop3D({ fail }: { fail: (reason: unknown) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const vehicle = useGameStore((s) => s.selectedVehicleId);
  useEffect(() => {
    let active = true;
    let cleanup = () => {};
    async function show() {
      const [T, { VehicleFactory }, { EnvironmentFactory }, { AssetLoader }] = await Promise.all([
        import('three'),
        import('../game/entities/VehicleFactory'),
        import('../game/entities/EnvironmentFactory'),
        import('../game/engine/AssetLoader'),
      ]);
      const el = ref.current;
      if (!active || !el) return;
      checkWebGL();
      const assets = new AssetLoader();
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(43, 1, 0.1, 140);
      const renderer = new T.WebGLRenderer({ antialias: !touchDevice && !constrained, powerPreference: 'low-power' });
      const lost = (event: Event) => {
        event.preventDefault();
        fail(Error('WebGL context lost'));
      };
      let raf = 0;
      const resize = () => {
        const w = el.clientWidth,
          h = el.clientHeight;
        renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, 1.5, Math.sqrt((constrained ? 580000 : 1600000)/(w*h))));
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        camera.aspect = w / h;
        camera.setViewOffset(w, h, -w * (w < h ? 0 : 0.16), h * (w < h ? 0.1 : 0), w, h);
      };
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        renderer.domElement.removeEventListener('webglcontextlost', lost);
        scene.traverse((obj) => {
          if (obj instanceof T.Mesh) {
            obj.geometry.dispose();
            for (const m of [obj.material].flat()) m.dispose();
          }
        });
        if (scene.background instanceof T.Texture) scene.background.dispose();
        assets.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      renderer.domElement.addEventListener('webglcontextlost', lost);
      el.append(renderer.domElement);
      resize();
      window.addEventListener('resize', resize);
      const sky = document.createElement('canvas');
      sky.width = 2;
      sky.height = 256;
      const brush = sky.getContext('2d')!;
      const skyColor = brush.createLinearGradient(0, 0, 0, 256);
      skyColor.addColorStop(0, '#16304a');
      skyColor.addColorStop(0.23, '#885358');
      skyColor.addColorStop(0.38, '#ffad63');
      skyColor.addColorStop(1, '#0b1822');
      brush.fillStyle = skyColor;
      brush.fillRect(0, 0, 2, 256);
      scene.background = new T.CanvasTexture(sky);
      scene.background.colorSpace = T.SRGBColorSpace;
      scene.fog = new T.FogExp2(0xbd7465, 0.024);
      const rim = new T.DirectionalLight(0xffb461, 4);
      rim.position.set(2, 3, 5);
      scene.add(new T.HemisphereLight(0xffedd9, 0x697bad, 2.2), rim);
      const factory = new VehicleFactory(assets);
      const {loadVehicle, releaseVehicle} = await import('../game/engine/VehicleAssets');
      const model = await loadVehicle(vehicle);
      if (!active) { releaseVehicle(model ?? undefined); return; }
      const hero = factory.createPlayerVehicle(vehicle, model);
      const disposeScene = cleanup;
      cleanup = () => { hero.group.removeFromParent(); releaseVehicle(hero.group); disposeScene(); };
      const target = factory.createGetawayVehicle(false);
      target.group.position.set(-1.4, 0, 11);
      for (const car of model ? [target] : [hero, target]) {
        const shadow = new T.Mesh(
          new T.PlaneGeometry(car.halfW * 2.15, car.halfL * 2.1),
          new T.MeshBasicMaterial({ color: 0x030a14, transparent: true, opacity: 0.7 }),
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.025;
        car.group.add(shadow);
        car.group.traverse((obj) => {
          if (
            obj instanceof T.Mesh &&
            obj.geometry instanceof T.ConeGeometry &&
            obj.geometry.parameters.height > 10
          )
            obj.visible = false;
        });
      }
      scene.add(hero.group, target.group);
      for (const light of hero.headlights) {
        const lamp = new T.PointLight(0xffd06a, 1.7, 4);
        lamp.position.set(0, -0.35, -1.12);
        light.add(lamp);
      }
      const props = new EnvironmentFactory(assets);
      const tex = assets.getRoadTexture();
      tex.repeat.set(1, 8);
      const road = new T.Mesh(new T.PlaneGeometry(18, 140), new T.MeshStandardMaterial({ map: tex }));
      road.rotation.x = -Math.PI / 2;
      scene.add(road);
      const scenery = [0, 1, 2].map((i) => {
        const group = props.createChunkProps('dhaka_jam', 18, 40, 0.9);
        group.position.z = i * 40 - 20;
        scene.add(group);
        return group;
      });
      const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
      let last = 0;
      function tick(now: number) {
        if (!active) return;
        raf = requestAnimationFrame(tick);
        if (now - last < 33) return;
        last = now;
        const t = still ? 0 : now / 1000;
        camera.position.set(-4.2 + Math.sin(t * 0.33) * 0.55, 1.9, -5.4 / Math.min(1, camera.aspect));
        camera.lookAt(0, 0.9, 0);
        hero.group.position.y = 0.012 * Math.sin(t * 13);
        target.group.position.z = 10 + Math.sin(t) * 2;
        for (const wheel of [...hero.wheels, ...target.wheels]) wheel.rotation.x = -t * 19;
        tex.offset.y = t * 0.63;
        scenery.forEach((g, i) => (g.position.z = ((i * 40 + 120 - ((t * 11) % 120)) % 120) - 30));
        try {
          renderer.render(scene, camera);
        } catch (error) {
          cancelAnimationFrame(raf);
          fail(error);
        }
      }
      tick(performance.now());
    }
    show().catch((e) => {
      if (active) fail(e);
    });
    return () => {
      active = false;
      cleanup();
    };
  }, [vehicle, fail]);
  return <div className="scene" ref={ref} />;
}
