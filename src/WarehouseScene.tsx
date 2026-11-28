import { buildEquipment } from "./warehouse-models";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ArrowLeft, RotateCcw, ShoppingBag, Box } from "lucide-react";
import {
  productById,
  zoneNames,
  type Lang,
  type Slot,
  type Warehouse,
} from "./data";
import { status } from "./inventory";
import { dictionary } from "./i18n";
import "./warehouse-scene.css";

const tones = {
  available: "#528b70",
  low: "#cf8938",
  empty: "#cb6054",
  expired: "#cb6054",
  expiring: "#cf8938",
};
export default function WarehouseScene({
  warehouse,
  slots,
  lang,
  onBack,
  onSlot,
  onOrder,
}: {
  warehouse: Warehouse;
  slots: Slot[];
  lang: Lang;
  onBack: () => void;
  onSlot: (id: string) => void;
  onOrder: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const reset = useRef(() => {});
  const focusUnit = useRef((_id: string) => {});
  const [unitId, setUnitId] = useState(warehouse.units[0]?.id ?? "");
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  const openUnitRef = useRef(openUnit);
  openUnitRef.current = openUnit;
  const [failed, setFailed] = useState(false);
  const [zone, setZone] = useState("all");
  const latest = useRef({ onSlot, slots });
  latest.current = { onSlot, slots };
  const objects = useRef<THREE.Mesh[]>([]);
  const ru = lang === "ru";
  const t = dictionary[lang];
  const selectedUnit = warehouse.units.find((unit) => unit.id === unitId);
  const visibleSlots = slots.filter((slot) => slot.unitId === unitId);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor("#eee8dc");
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      "aria-label",
      ru
        ? "Интерактивная модель склада. Содержимое доступно в списке рядом."
        : "Interaktiv ombor modeli. Tarkib yonidagi ro‘yxatda.",
    );
    const scene = new THREE.Scene();
    const { width, depth } = warehouse.dimensions;
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minDistance = 3;
    controls.maxDistance = 32;
    const home = () => {
      const halfFov = Math.atan(
        Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
          Math.min(1, camera.aspect),
      );
      const radius = Math.hypot(width / 2, depth / 2, 1.1);
      const distance = (radius / Math.sin(halfFov)) * 1.08;
      camera.position.copy(
        new THREE.Vector3(1.05, 1.1, 1.15).normalize().multiplyScalar(distance),
      );
      controls.target.set(0, 0.5, 0);
      controls.update();
    };
    focusUnit.current = (id) => {
      const unit = warehouse.units.find((value) => value.id === id);
      if (!unit) return;
      const target = new THREE.Vector3(unit.position[0], 1, unit.position[2]);
      controls.target.copy(target);
      camera.position.copy(
        target.clone().add(new THREE.Vector3(1.8, 1.25, 3.4)),
      );
      controls.update();
    };
    reset.current = home;
    home();
    scene.add(new THREE.HemisphereLight("#fff8e8", "#96846d", 2.5));
    const sun = new THREE.DirectionalLight("#fff5df", 4);
    sun.position.set(2, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const meshes: THREE.Mesh[] = [];
    function cube(
      size: number[],
      position: number[],
      color: string,
      data?: Record<string, string>,
      metal = 0,
    ) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(...(size as [number, number, number])),
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.65,
          metalness: metal,
        }),
      );
      mesh.position.set(...(position as [number, number, number]));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (data) {
        mesh.userData = data;
        meshes.push(mesh);
      }
      scene.add(mesh);
      return mesh;
    }
    cube([width + 0.25, 0.18, depth + 0.25], [0, -0.12, 0], "#d4c8af");
    cube([width, 0.03, depth], [0, -0.015, 0], "#dcd8cd");
    // Two low walls keep all storage locations visible from the default camera.
    cube([width, 1.1, 0.12], [0, 0.55, -depth / 2], "#f4eee2");
    cube([0.12, 1.1, depth], [-width / 2, 0.55, 0], "#e9e0d1");
    cube([width, 0.06, 0.16], [0, 1.12, -depth / 2], "#bda77d");
    cube([0.16, 0.06, depth], [-width / 2, 1.12, 0], "#bda77d");
    for (let x = -width / 2 + 0.5; x < width / 2; x += 0.5)
      cube([0.008, 0.006, depth], [x, 0.005, 0], "#c4c0b7");
    for (let z = -depth / 2 + 0.5; z < depth / 2; z += 0.5)
      cube([width, 0.006, 0.008], [0, 0.005, z], "#c4c0b7");
    // Door threshold and aisle guides.
    cube([1.1, 0.018, 0.22], [0, 0.02, depth / 2 - 0.12], "#ac9060");
    const equipment = buildEquipment(
      scene,
      warehouse,
      latest.current.slots,
      lang,
    );
    meshes.push(...equipment.meshes);
    objects.current = meshes;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let down = { x: 0, y: 0 };
    function pointerDown(event: PointerEvent) {
      down = { x: event.clientX, y: event.clientY };
    }
    function pointerUp(event: PointerEvent) {
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6)
        return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(
        meshes.filter((mesh) => mesh.visible),
      )[0];
      if (hit) {
        setUnitId(hit.object.userData.unitId);
        if (hit.object.userData.slotId)
          latest.current.onSlot(hit.object.userData.slotId);
      }
    }
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = el;
      if (!clientWidth || !clientHeight) return;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      home();
    });
    resize.observe(el);
    let frame = 0;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let previousTime = performance.now();
    const render = () => {
      const now = performance.now();
      const blend = reducedMotion
        ? 1
        : 1 - Math.exp(-Math.min((now - previousTime) / 1000, 0.05) * 8);
      previousTime = now;
      for (const door of equipment.doors) {
        const target = openUnitRef.current === door.unitId ? door.angle : 0;
        door.pivot.rotation[door.axis] +=
          (target - door.pivot.rotation[door.axis]) * blend;
      }
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      equipment.textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      objects.current = [];
    };
  }, [warehouse, ru]);

  useEffect(() => {
    for (const mesh of objects.current) {
      mesh.visible =
        !mesh.userData.hidden &&
        (zone === "all" || mesh.userData.zone === zone);
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.emissive.set(
        mesh.userData.unitId === unitId ? "#382b12" : "#000000",
      );
      if (mesh.userData.marker) {
        const slot = slots.find((s) => s.id === mesh.userData.slotId);
        if (slot) material.color.set(tones[status(slot)]);
      }
    }
  }, [slots, unitId, zone, ru]);
  return (
    <section className="immersive-scene">
      <div className="scene-topbar">
        <button className="secondary" onClick={onBack}>
          <ArrowLeft size={16} />
          {t.sceneBack}
        </button>
        <span>
          {warehouse.dimensions.width} × {warehouse.dimensions.depth} м ·{" "}
          <b>{warehouse.area} м²</b>
        </span>
        <button className="primary" onClick={onOrder}>
          <ShoppingBag size={16} />
          {ru ? "Заказ" : "Buyurtma"}
        </button>
      </div>
      <div className="scene-layout">
        <div className="scene-stage">
          <div className="scene-zone-tabs">
            <button
              className={zone === "all" ? "active" : ""}
              onClick={() => setZone("all")}
            >
              {ru ? "Все зоны" : "Barcha zonalar"}
            </button>
            {[...new Set(warehouse.units.map((u) => u.zone))].map((value) => (
              <button
                key={value}
                className={zone === value ? "active" : ""}
                onClick={() => {
                  setZone(value);
                  setUnitId(warehouse.units.find((u) => u.zone === value)!.id);
                }}
              >
                {zoneNames[value][lang]}
              </button>
            ))}
          </div>
          <div ref={host} className="scene-canvas" />
          {failed && (
            <p role="alert" className="scene-fallback">
              {ru
                ? "Браузер не поддерживает WebGL. Выберите зону и оборудование в списке."
                : "WebGL qo‘llab-quvvatlanmaydi. Ro‘yxatdan jihozni tanlang."}
            </p>
          )}
          <div className="scene-bottom">
            <span>
              {ru
                ? "Вращайте · приближайте · выбирайте упаковку"
                : "Aylantiring · yaqinlashtiring · qadoqni tanlang"}
            </span>
            <button
              className="secondary"
              aria-label={ru ? "Сбросить ракурс" : "Ko‘rinishni tiklash"}
              onClick={() => reset.current()}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        <aside className="scene-detail">
          <label>
            {ru ? "Оборудование" : "Jihoz"}
            <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              {warehouse.units
                .filter((u) => zone === "all" || u.zone === zone)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name[lang]}
                  </option>
                ))}
            </select>
          </label>
          <h2>{selectedUnit?.name[lang]}</h2>
          <p>
            {selectedUnit && zoneNames[selectedUnit.zone][lang]}{" "}
            {selectedUnit?.temperature !== undefined &&
              " · " + selectedUnit.temperature + " °C"}
          </p>
          <div className="scene-legend">
            <span>
              <i style={{ background: tones.available }} />
              {ru ? "Достаточно" : "Yetarli"}
            </span>
            <span>
              <i style={{ background: tones.low }} />
              {ru ? "Внимание" : "Diqqat"}
            </span>
            <span>
              <i style={{ background: tones.empty }} />
              {ru ? "Пусто / просрочено" : "Bo‘sh / muddati o‘tgan"}
            </span>
          </div>
          {(selectedUnit?.zone === "fridge" ||
            selectedUnit?.zone === "freezer") && (
            <button
              className="secondary equipment-open"
              aria-pressed={openUnit === unitId}
              onClick={() => setOpenUnit(openUnit === unitId ? null : unitId)}
            >
              {lang === "ru"
                ? openUnit === unitId
                  ? "Закрыть"
                  : "Открыть"
                : openUnit === unitId
                  ? "Yopish"
                  : "Ochish"}
              {lang === "ru"
                ? selectedUnit.zone === "freezer"
                  ? " крышку"
                  : " дверцу"
                : ""}
            </button>
          )}
          <button
            className="secondary equipment-focus"
            onClick={() => focusUnit.current(unitId)}
          >
            {lang === "ru" ? "Рассмотреть ближе" : "Yaqinroq ko‘rish"}
          </button>
          <div className="scene-stock">
            {visibleSlots.map((slot) => (
              <button key={slot.id} onClick={() => onSlot(slot.id)}>
                <Box size={18} style={{ color: tones[status(slot)] }} />
                <span>
                  <strong>{productById[slot.productId].name[lang]}</strong>
                  <small>
                    {slot.label} · {t[status(slot)]} · {ru ? "мин." : "min."}{" "}
                    {slot.minThreshold}
                  </small>
                </span>
                <b>
                  {slot.quantity}
                  <small>{t[`unit_${productById[slot.productId].unit}`]}</small>
                </b>
              </button>
            ))}
            {!visibleSlots.length && (
              <p>
                {ru
                  ? "В этой зоне пока нет товаров."
                  : "Bu zonada mahsulot yo‘q."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
