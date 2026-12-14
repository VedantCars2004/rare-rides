"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useGame } from "./GameExperience";
type SceneControls = {
  rotate: (delta: number) => void;
  reset: () => void;
  refresh: () => void;
};
export default function GarageScene({ active }: { active: boolean }) {
  const { preferences, motion } = useGame();
  const host = useRef<HTMLDivElement>(null),
    api = useRef<SceneControls | null>(null),
    settings = useRef({
      active,
      motion,
      paint: preferences.paint,
      low: preferences.lowGraphics,
    }),
    drag = useRef<{ x: number; id: number } | null>(null);
  const [status, setStatus] = useState<"loading" | "webgl" | "fallback">(
    "loading",
  );
  settings.current = {
    active,
    motion,
    paint: preferences.paint,
    low: preferences.lowGraphics,
  };
  useEffect(() => {
    let disposed = false,
      cleanup = () => {};
    async function build() {
      try {
        const T = await import("three");
        if (disposed || !host.current) return;
        const element = host.current;
        const renderer = new T.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });
        renderer.setClearColor(0x080f17, 1);
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.domElement.setAttribute("aria-hidden", "true");
        element.appendChild(renderer.domElement);
        const scene = new T.Scene();
        scene.fog = new T.FogExp2(0x080f17, 0.035);
        const camera = new T.PerspectiveCamera(42, 1, 0.1, 90);
        const steel = new T.MeshStandardMaterial({
            color: 0x15252d,
            roughness: 0.55,
            metalness: 0.6,
          }),
          black = new T.MeshStandardMaterial({
            color: 0x080c10,
            roughness: 0.72,
          }),
          light = new T.MeshStandardMaterial({
            color: 0xc5faff,
            emissive: 0x91e6f3,
            emissiveIntensity: 2.5,
          }),
          accent = new T.MeshStandardMaterial({
            color: 0xc5f65b,
            emissive: 0x96c549,
            emissiveIntensity: 1.5,
          }),
          paint = new T.MeshPhysicalMaterial({
            color: settings.current.paint,
            metalness: 0.55,
            roughness: 0.27,
            clearcoat: 1,
            clearcoatRoughness: 0.22,
          });
        const mesh = (
          geometry: import("three").BufferGeometry,
          material: InstanceType<typeof T.Material>,
          x: number,
          y: number,
          z: number,
          parent: InstanceType<typeof T.Object3D> = scene,
        ) => {
          const object = new T.Mesh(geometry, material);
          object.position.set(x, y, z);
          parent.add(object);
          return object;
        };
        const box = (
          w: number,
          h: number,
          d: number,
          material: InstanceType<typeof T.Material>,
          x: number,
          y: number,
          z: number,
          parent: InstanceType<typeof T.Object3D> = scene,
        ) => mesh(new T.BoxGeometry(w, h, d), material, x, y, z, parent);
        const floor = mesh(
          new T.PlaneGeometry(40, 32),
          new T.MeshStandardMaterial({
            color: 0x0b1722,
            roughness: 0.6,
            metalness: 0.2,
          }),
          0,
          -0.09,
          0,
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        const grid = new T.GridHelper(36, 36, 0x35505d, 0x20323d);
        grid.position.y = -0.08;
        scene.add(grid);
        box(24, 7, 0.3, steel, 0, 3.4, -8);
        box(0.35, 7, 20, steel, -12, 3.4, 0);
        box(0.35, 7, 20, steel, 12, 3.4, 0);
        box(10, 4.6, 0.15, black, 0, 2.2, -7.78);
        for (let i = 0; i < 17; i++)
          box(9.8, 0.035, 0.06, steel, 0, 0.15 + i * 0.25, -7.66);
        for (const x of [-10, -6, 6, 10]) {
          box(0.3, 6.5, 0.4, steel, x, 3, -7.5);
          box(0.035, 3.4, 0.06, light, x + 0.18, 2.1, -7.24);
        }
        for (const z of [-6, -2, 2, 6]) {
          box(22, 0.16, 0.17, steel, 0, 5.9, z);
          for (const x of [-6, 6]) box(3.3, 0.035, 0.13, light, x, 5.78, z);
        }
        const platform = mesh(
          new T.CylinderGeometry(3.65, 3.8, 0.16, 64),
          new T.MeshStandardMaterial({
            color: 0x0c171e,
            metalness: 0.35,
            roughness: 0.58,
          }),
          0,
          0,
          0,
        );
        platform.receiveShadow = true;
        const ring = mesh(
          new T.TorusGeometry(3.7, 0.018, 4, 96),
          light,
          0,
          0.04,
          0,
        );
        ring.rotation.x = Math.PI / 2;
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const marker = box(
            0.11,
            0.01,
            0.35,
            i % 3 === 0 ? accent : steel,
            Math.cos(a) * 3.48,
            0.09,
            Math.sin(a) * 3.48,
          );
          marker.rotation.y = -a + Math.PI / 2;
        }
        const car = new T.Group();
        car.position.y = 0.1;
        scene.add(car);
        const shape = new T.Shape();
        [
          [-2.3, 0.28],
          [-2.26, 0.66],
          [-1.1, 0.8],
          [-0.5, 1.42],
          [0.65, 1.38],
          [1.4, 0.84],
          [2.27, 0.68],
          [2.4, 0.31],
        ].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
        shape.lineTo(2.02, 0.28);
        shape.lineTo(2, 0.46);
        shape.absarc(1.48, 0.46, 0.52, 0, Math.PI, false);
        shape.lineTo(0.96, 0.28);
        shape.lineTo(-0.96, 0.28);
        shape.lineTo(-0.96, 0.46);
        shape.absarc(-1.48, 0.46, 0.52, 0, Math.PI, false);
        shape.lineTo(-2, 0.28);
        shape.closePath();
        const body = mesh(
          new T.ExtrudeGeometry(shape, {
            depth: 1.76,
            bevelEnabled: true,
            bevelSize: 0.09,
            bevelThickness: 0.08,
            bevelSegments: 2,
            steps: 1,
          }),
          paint,
          0,
          0,
          -0.88,
          car,
        );
        body.castShadow = true;
        const glass = new T.MeshPhysicalMaterial({
          color: 0x142b3b,
          metalness: 0.75,
          roughness: 0.12,
          clearcoat: 1,
          side: T.DoubleSide,
        });
        function panel(vertices: number[]) {
          const geometry = new T.BufferGeometry();
          geometry.setAttribute(
            "position",
            new T.Float32BufferAttribute(vertices, 3),
          );
          geometry.setIndex([0, 1, 2, 0, 2, 3]);
          geometry.computeVertexNormals();
          return mesh(geometry, glass, 0, 0, 0, car);
        }
        panel([
          0.65, 1.5, -0.72, 0.65, 1.5, 0.72, 1.45, 0.96, 0.84, 1.45, 0.96,
          -0.84,
        ]);
        panel([
          -0.51, 1.44, -0.72, -0.51, 1.44, 0.72, -1.05, 0.85, 0.83, -1.05, 0.85,
          -0.83,
        ]);
        for (const s of [-1, 1]) {
          panel([
            -0.92,
            0.88,
            s * 1.005,
            -0.46,
            1.36,
            s * 1.005,
            0.58,
            1.33,
            s * 1.005,
            1.17,
            0.9,
            s * 1.005,
          ]);
          box(0.035, 0.46, 0.025, black, 0.11, 1.1, s * 0.99, car);
          box(0.62, 0.16, 0.025, black, -1, 0.63, s * 0.99, car);
          box(0.27, 0.12, 0.16, paint, 0.8, 1.02, s * 1.08, car);
          box(0.035, 0.09, 0.52, light, 2.43, 0.65, s * 0.57, car);
          box(
            0.035,
            0.07,
            0.62,
            new T.MeshStandardMaterial({
              color: 0xe85656,
              emissive: 0xcc2828,
              emissiveIntensity: 1.7,
            }),
            -2.42,
            0.62,
            s * 0.55,
            car,
          );
          for (const x of [-1.48, 1.48]) {
            const tyre = mesh(
              new T.CylinderGeometry(0.46, 0.46, 0.3, 24),
              black,
              x,
              0.46,
              s * 1.01,
              car,
            );
            tyre.rotation.x = Math.PI / 2;
            tyre.castShadow = true;
            const rimMat = new T.MeshStandardMaterial({
              color: 0x97a7b3,
              metalness: 0.92,
              roughness: 0.2,
            });
            const rim = mesh(
              new T.CylinderGeometry(0.3, 0.3, 0.32, 16),
              rimMat,
              x,
              0.46,
              s * 1.03,
              car,
            );
            rim.rotation.x = Math.PI / 2;
            const inset = mesh(
              new T.CylinderGeometry(0.24, 0.24, 0.33, 16),
              black,
              x,
              0.46,
              s * 1.035,
              car,
            );
            inset.rotation.x = Math.PI / 2;
            for (let i = 0; i < 5; i++) {
              const spoke = box(
                0.045,
                0.5,
                0.025,
                rimMat,
                x,
                0.46,
                s * 1.215,
                car,
              );
              spoke.rotation.z = (i * Math.PI) / 5;
            }
            const hub = mesh(
              new T.CylinderGeometry(0.075, 0.075, 0.04, 12),
              accent,
              x,
              0.46,
              s * 1.235,
              car,
            );
            hub.rotation.x = Math.PI / 2;
          }
        }
        box(0.04, 0.21, 1.15, black, 2.49, 0.37, 0, car);
        box(0.24, 0.06, 1.99, black, 2.48, 0.23, 0, car);
        box(4.05, 0.08, 0.09, black, 0, 0.3, 1, car);
        box(4.05, 0.08, 0.09, black, 0, 0.3, -1, car);
        for (const z of [-0.13, 0.13]) {
          const stripe = box(0.9, 0.018, 0.065, black, 1.76, 0.865, z, car);
          stripe.rotation.z = -0.12;
          box(0.11, 0.29, 0.08, black, -1.98, 0.88, z < 0 ? -0.65 : 0.65, car);
        }
        box(0.38, 0.08, 2.12, paint, -1.97, 1.06, 0, car);
        const labelCanvas = document.createElement("canvas");
        labelCanvas.width = 1024;
        labelCanvas.height = 192;
        const ctx = labelCanvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#9fb8c4";
          ctx.font = "italic 900 105px Arial";
          ctx.textAlign = "center";
          ctx.fillText("RARE / RIDES", 512, 120);
          ctx.fillStyle = "#c5f65b";
          ctx.font = "20px Arial";
          ctx.fillText("THE REAL WORLD. COLLECTED.", 512, 166);
          const texture = new T.CanvasTexture(labelCanvas);
          texture.colorSpace = T.SRGBColorSpace;
          mesh(
            new T.PlaneGeometry(6.4, 1.2),
            new T.MeshBasicMaterial({ map: texture, transparent: true }),
            0,
            4.6,
            -7.4,
          );
        }
        scene.add(new T.HemisphereLight(0xbedcf1, 0x263f37, 1.2));
        const key = new T.DirectionalLight(0xe8f6ff, 3);
        key.position.set(3, 7, 4);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -7;
        key.shadow.camera.right = 7;
        key.shadow.camera.top = 7;
        key.shadow.camera.bottom = -7;
        key.shadow.normalBias = 0.04;
        scene.add(key);
        const fill = new T.DirectionalLight(0x67d5e5, 2.5);
        fill.position.set(-5, 3, -4);
        scene.add(fill);
        const glow = new T.PointLight(0xb5f55a, 12, 10, 2);
        glow.position.set(-3, 1.5, 2);
        scene.add(glow);
        let angle = 0.78,
          frame = 0,
          last = 0,
          width = 1,
          height = 1;
        const cancel = () => {
          cancelAnimationFrame(frame);
          frame = 0;
        };
        const render = (now = performance.now()) => {
          frame = 0;
          if (disposed) return;
          const config = settings.current;
          if (now - last > 31 || !config.motion) {
            const pan =
              config.active && config.motion
                ? Math.sin(now * 0.0001) * 0.065
                : 0;
            const a = angle + pan;
            camera.position.set(
              Math.cos(a) * (width / height < 0.8 ? 16.5 : 10.2),
              width / height < 0.8 ? 5.3 : 3.8,
              Math.sin(a) * (width / height < 0.8 ? 16.5 : 10.2),
            );
            camera.lookAt(0, 0.7, 0);
            paint.color.set(config.paint);
            renderer.render(scene, camera);
            last = now;
          }
          if (config.active && config.motion && !document.hidden)
            frame = requestAnimationFrame(render);
        };
        const refresh = () => {
          cancel();
          renderer.setPixelRatio(
            settings.current.low ? 1 : Math.min(devicePixelRatio, 1.5),
          );
          width = element.clientWidth;
          height = element.clientHeight;
          if (!width || !height) return;
          renderer.setSize(width, height);
          camera.aspect = width / height;
          camera.setViewOffset(
            width,
            height,
            width > 800 ? -width * 0.13 : 0,
            width > 800 ? 0 : -height * 0.12,
            width,
            height,
          );
          camera.updateProjectionMatrix();
          last = 0;
          render();
        };
        api.current = {
          rotate: (delta) => {
            angle += delta;
            last = 0;
            if (!frame) render();
          },
          reset: () => {
            angle = 0.78;
            last = 0;
            if (!frame) render();
          },
          refresh,
        };
        const resize = new ResizeObserver(refresh);
        resize.observe(element);
        const visibility = () => (document.hidden ? cancel() : refresh());
        document.addEventListener("visibilitychange", visibility);
        const lost = (event: Event) => {
          event.preventDefault();
          cancel();
          api.current = null;
          if (!disposed) setStatus("fallback");
        };
        renderer.domElement.addEventListener("webglcontextlost", lost);
        cleanup = () => {
          cancel();
          resize.disconnect();
          document.removeEventListener("visibilitychange", visibility);
          renderer.domElement.removeEventListener("webglcontextlost", lost);
          api.current = null;
          scene.traverse((object) => {
            if (object instanceof T.Mesh || object instanceof T.LineSegments) {
              object.geometry.dispose();
              const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];
              for (const material of materials) {
                if ("map" in material && material.map instanceof T.Texture)
                  material.map.dispose();
                material.dispose();
              }
            }
          });
          renderer.dispose();
          renderer.forceContextLoss();
          renderer.domElement.remove();
        };
        setStatus("webgl");
        refresh();
      } catch {
        if (!disposed) setStatus("fallback");
      }
    }
    void build();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);
  useEffect(() => {
    api.current?.refresh();
  }, [active, motion, preferences.paint, preferences.lowGraphics]);
  return (
    <div
      className={`garage-stage ${status === "webgl" ? "scene-ready" : ""}`}
      data-renderer={status}
    >
      <div className="showroom-fallback" aria-hidden="true">
        <div className="fallback-wall">
          <span>RARE / RIDES</span>
          <small>THE GARAGE</small>
        </div>
        <div className="fallback-grid" />
        <div className="fallback-platform" />
        <svg
          viewBox="0 0 800 360"
          className="fallback-car"
          style={{ color: preferences.paint }}
        >
          <ellipse
            cx="410"
            cy="296"
            rx="290"
            ry="27"
            fill="#000"
            opacity=".5"
          />
          <path
            d="m94 205 52-73 119-16 76-65 153 18 106 77 90 41 30 62-104 39-426-27-96-56Z"
            fill="currentColor"
            stroke="#d3edf1"
            strokeWidth="2"
          />
          <path
            d="m286 121 65-59 131 19 80 62-154 20-122-42Z"
            fill="#132d3b"
            stroke="#80a0ae"
          />
          <path
            d="m407 163 155-20 38 7 90 40-201 32-82-59Z"
            fill="currentColor"
            opacity=".6"
          />
          <path d="m493 224 203-34 18 42-111 35-112-12 2-31Z" fill="#14252c" />
          <path
            d="m500 218 57-11 13 9-65 14m139-35 40-8 8 10-42 10"
            stroke="#ccf9ff"
            strokeWidth="5"
          />
          <path
            d="m104 202 263 58 116-37M253 125l152 45"
            fill="none"
            stroke="#12252b"
            strokeWidth="3"
          />
          <ellipse
            cx="220"
            cy="239"
            rx="41"
            ry="55"
            fill="#0b1118"
            stroke="#728895"
            strokeWidth="4"
          />
          <ellipse
            cx="220"
            cy="239"
            rx="24"
            ry="36"
            fill="#263c49"
            stroke="#a3c0d2"
            strokeWidth="4"
          />
          <ellipse
            cx="574"
            cy="267"
            rx="39"
            ry="51"
            fill="#0b1118"
            stroke="#728895"
            strokeWidth="4"
          />
          <ellipse
            cx="574"
            cy="267"
            rx="23"
            ry="33"
            fill="#263c49"
            stroke="#a3c0d2"
            strokeWidth="4"
          />
        </svg>
      </div>
      <div ref={host} className="garage-canvas" />
      {active && (
        <div
          className="scene-interaction"
          role="region"
          tabIndex={0}
          aria-label="Interactive showroom. Stylized vehicle illustration."
          aria-describedby="showroom-controls-help"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              api.current?.rotate(event.key === "ArrowLeft" ? -0.15 : 0.15);
            }
          }}
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, id: event.pointerId };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current || drag.current.id !== event.pointerId) return;
            api.current?.rotate((event.clientX - drag.current.x) * 0.008);
            drag.current.x = event.clientX;
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <span className="sr-only" id="showroom-controls-help">
            Drag or use the left and right arrow keys to rotate the showroom.
            The model is illustrative and not a photo of a collected car.
          </span>
        </div>
      )}
      {active && (
        <div className="scene-controls">
          <button
            className="icon-button"
            type="button"
            aria-label="Rotate showroom left"
            disabled={status !== "webgl"}
            onClick={() => api.current?.rotate(-0.3)}
          >
            <ChevronLeft size={18} />
          </button>
          <span>
            {status === "fallback"
              ? "ILLUSTRATED SHOWROOM"
              : status === "loading"
                ? "OPENING SHOWROOM"
                : "DRAG TO LOOK AROUND"}
          </span>
          <button
            className="icon-button"
            type="button"
            aria-label="Rotate showroom right"
            disabled={status !== "webgl"}
            onClick={() => api.current?.rotate(0.3)}
          >
            <ChevronRight size={18} />
          </button>
          <button
            className="icon-button scene-reset"
            type="button"
            aria-label="Reset showroom view"
            disabled={status !== "webgl"}
            onClick={() => api.current?.reset()}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
