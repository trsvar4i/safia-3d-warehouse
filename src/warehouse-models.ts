import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { productById, type Lang, type Slot, type Warehouse } from "./data";
import { status } from "./inventory";

export const stockColors = {
  available: "#4d9878",
  low: "#e0a34b",
  empty: "#d26255",
  expired: "#d26255",
  expiring: "#e0a34b",
};
export interface Door {
  unitId: string;
  pivot: THREE.Group;
  axis: "x" | "y";
  angle: number;
}
type ObjectData = {
  unitId: string;
  zone: string;
  slotId?: string;
  marker?: string;
};

export function buildEquipment(
  scene: THREE.Scene,
  warehouse: Warehouse,
  slots: Slot[],
  lang: Lang,
) {
  const meshes: THREE.Mesh[] = [];
  const doors: Door[] = [];
  const textures: THREE.Texture[] = [];

  function box(
    parent: THREE.Object3D,
    size: [number, number, number],
    position: [number, number, number],
    color: string,
    data: ObjectData,
    metal = 0,
    radius = 0.008,
  ) {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(
        ...size,
        1,
        Math.min(radius, Math.min(...size) / 3),
      ),
      new THREE.MeshStandardMaterial({
        color,
        roughness: metal ? 0.32 : 0.76,
        metalness: metal,
      }),
    );
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { ...data };
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  }

  function label(
    parent: THREE.Object3D,
    text: string,
    position: [number, number, number],
    width: number,
    height: number,
    data: ObjectData,
    background = "#f6f0df",
    color = "#3e392c",
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = color;
    ctx.font = "600 46px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 66, 480);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(...position);
    mesh.userData = { ...data };
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  }

  function cylinder(
    parent: THREE.Object3D,
    radius: number,
    height: number,
    position: [number, number, number],
    color: string,
    data: ObjectData,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 16),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
    );
    mesh.position.set(...position);
    mesh.userData = { ...data };
    mesh.castShadow = true;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  }

  for (const unit of warehouse.units) {
    const group = new THREE.Group();
    group.position.set(...unit.position);
    group.rotation.y = unit.rotationY;
    scene.add(group);
    const data = { unitId: unit.id, zone: unit.zone };
    const fridge = unit.zone === "fridge";
    const freezer = unit.zone === "freezer";
    const packing = unit.zone === "packaging";
    const dispatch = unit.zone === "dispatch";
    const unitSlots = slots.filter((slot) => slot.unitId === unit.id);
    const width = freezer ? 1.32 : 1.18;
    const bodyHeight = freezer ? 0.93 : 2.12;

    // Levelling feet, bases, labels and status indicators stay attached to each unit.
    for (const x of [-width / 2 + 0.1, width / 2 - 0.1]) {
      for (const z of [-0.3, 0.3])
        cylinder(group, 0.045, 0.1, [x, 0.07, z], "#343a3b", data);
    }
    box(
      group,
      [width, 0.12, 0.82],
      [0, 0.18, 0],
      fridge || freezer ? "#8e9d9e" : "#45515b",
      data,
      0.7,
    );
    const plate = label(
      group,
      unit.name[lang],
      [0, bodyHeight + 0.13, 0.02],
      width,
      0.16,
      data,
    );
    plate.userData.label = "equipment";

    if (fridge) {
      box(group, [width, 1.9, 0.07], [0, 1.2, -0.38], "#becbcb", data, 0.65);
      for (const x of [-0.56, 0.56]) {
        box(group, [0.07, 1.9, 0.82], [x, 1.2, 0], "#b4c3c4", data, 0.75);
        const strip = box(
          group,
          [0.018, 1.45, 0.018],
          [x * 0.91, 1.15, 0.3],
          "#d6ffff",
          data,
        );
        (strip.material as THREE.MeshStandardMaterial).emissive.set("#90c9ce");
        (strip.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
      }
      box(group, [width, 0.2, 0.82], [0, 2.04, 0], "#a9babb", data, 0.8);
      label(
        group,
        (unit.temperature ?? 4) + " °C",
        [0.32, 2.045, 0.419],
        0.25,
        0.085,
        data,
        "#173130",
        "#b4f1c8",
      );
      label(group, "SAFIA", [-0.28, 2.045, 0.42], 0.28, 0.07, data, "#a9babb");
      for (let i = 0; i < 9; i++)
        box(
          group,
          [0.045, 0.055, 0.012],
          [-0.43 + i * 0.075, 0.185, 0.42],
          "#303b40",
          data,
        );
      const door = new THREE.Group();
      door.position.set(-0.54, 0.3, 0.43);
      group.add(door);
      doors.push({ unitId: unit.id, pivot: door, axis: "y", angle: -1.75 });
      box(door, [1.08, 1.59, 0.025], [0.54, 0.795, 0], "#394849", data, 0.2);
      const glass = box(
        door,
        [0.96, 1.46, 0.025],
        [0.54, 0.795, 0.025],
        "#a4cbd0",
        data,
      );
      const gm = glass.material as THREE.MeshStandardMaterial;
      gm.transparent = true;
      gm.opacity = 0.18;
      gm.depthWrite = false;
      glass.castShadow = false;
      // Open central area leaves the interior visible through the glass.
      const backing = door.children[0] as THREE.Mesh;
      backing.visible = false;
      backing.userData.hidden = "yes";
      for (const x of [0.025, 1.055])
        box(door, [0.05, 1.59, 0.06], [x, 0.795, 0.02], "#556a6e", data, 0.85);
      for (const y of [0.025, 1.565])
        box(door, [1.08, 0.05, 0.06], [0.54, y, 0.02], "#556a6e", data, 0.85);
      box(door, [0.035, 0.55, 0.055], [0.94, 0.81, 0.1], "#303b40", data, 0.8);
      for (const y of [0.35, 1.28])
        box(
          group,
          [0.07, 0.13, 0.08],
          [-0.575, y + 0.3, 0.45],
          "#667b7e",
          data,
          0.9,
        );
    } else if (freezer) {
      box(group, [width, 0.72, 0.08], [0, 0.56, -0.38], "#e0e9e8", data, 0.3);
      for (const x of [-0.62, 0.62])
        box(group, [0.08, 0.72, 0.82], [x, 0.56, 0], "#c9d8d8", data, 0.4);
      box(group, [width, 0.72, 0.08], [0, 0.56, 0.38], "#dbe5e4", data, 0.4);
      for (let i = 0; i < 7; i++)
        box(
          group,
          [0.13, 0.016, 0.012],
          [-0.43, 0.35 + i * 0.04, 0.426],
          "#899f9f",
          data,
        );
      label(
        group,
        (unit.temperature ?? -18) + " °C",
        [0.36, 0.72, 0.427],
        0.25,
        0.09,
        data,
        "#193a49",
        "#c2e8ff",
      );
      label(
        group,
        lang === "ru" ? "МОРОЗИЛЬНИК" : "MUZLATKICH",
        [0, 0.53, 0.43],
        0.64,
        0.1,
        data,
        "#dbe5e4",
      );
      const lid = new THREE.Group();
      lid.position.set(0, 0.95, -0.4);
      group.add(lid);
      doors.push({ unitId: unit.id, pivot: lid, axis: "x", angle: -1.1 });
      box(lid, [width, 0.075, 0.84], [0, 0, 0.4], "#a4bcbc", data, 0.6);
      box(
        lid,
        [width - 0.12, 0.014, 0.69],
        [0, 0.045, 0.4],
        "#dbe9e8",
        data,
        0.3,
      );
      box(lid, [0.38, 0.04, 0.06], [0, 0.09, 0.71], "#36494c", data, 0.6);
    } else {
      const steel = "#475963";
      for (const x of [-0.55, 0.55])
        for (const z of [-0.35, 0.35]) {
          box(group, [0.045, 1.84, 0.045], [x, 1.13, z], steel, data, 0.75);
          for (let y = 0.36; y < 1.98; y += 0.13)
            box(
              group,
              [0.013, 0.03, 0.006],
              [x, y, z + 0.026],
              "#192a34",
              data,
            );
        }
      // Rear diagonal braces and exposed shelf beams.
      for (const direction of [-1, 1]) {
        const brace = box(
          group,
          [0.025, 2.05, 0.025],
          [0, 1.12, -0.37],
          "#77858b",
          data,
          0.65,
        );
        brace.rotation.z = direction * 0.53;
      }
      if (packing)
        label(
          group,
          lang === "ru" ? "УПАКОВКА" : "QADOQLASH",
          [0, 1.99, 0.42],
          0.8,
          0.13,
          data,
          "#86724c",
          "#fff4d9",
        );
      if (dispatch)
        label(
          group,
          lang === "ru" ? "К ОТГРУЗКЕ" : "JO‘NATISH",
          [0, 1.99, 0.42],
          0.8,
          0.13,
          data,
          "#456d5d",
          "#ffffff",
        );
    }

    const levels = freezer ? [0.34] : [0.31, 0.86, 1.41];
    for (const y of levels) {
      box(
        group,
        [width - 0.12, 0.035, 0.7],
        [0, y, 0],
        fridge ? "#d5e4e4" : "#c6b38c",
        data,
        fridge ? 0.6 : 0.1,
      );
      if (!freezer)
        box(
          group,
          [width - 0.04, 0.06, 0.025],
          [0, y - 0.02, 0.37],
          fridge ? "#7e9497" : "#6a7c83",
          data,
          0.65,
        );
    }
    const perShelf = Math.max(3, Math.ceil(unitSlots.length / levels.length));
    unitSlots.forEach((slot, index) => {
      const row = Math.floor(index / perShelf);
      const bw = Math.min(0.29, (width - 0.18) / perShelf - 0.035);
      const px =
        -(width - 0.18) / 2 +
        (((index % perShelf) + 0.5) * (width - 0.18)) / perShelf;
      const py = levels[row] + 0.025;
      const product = productById[slot.productId];
      const pd = { ...data, slotId: slot.id };
      const color = product.accentColor || "#b08b5c";
      const type = product.visualType;
      if (/сироп/i.test(product.name.ru)) {
        cylinder(group, bw * 0.32, 0.27, [px, py + 0.14, 0.05], "#9e542c", pd);
        cylinder(group, bw * 0.14, 0.09, [px, py + 0.32, 0.05], "#8d5931", pd);
        cylinder(group, bw * 0.16, 0.035, [px, py + 0.38, 0.05], "#323635", pd);
        label(
          group,
          lang === "ru" ? "СИРОП" : "SIROP",
          [px, py + 0.17, 0.05 + bw * 0.33],
          bw * 0.65,
          0.1,
          pd,
        );
      } else if (/стакан/i.test(product.name.ru)) {
        for (let layer = 0; layer < 5; layer++) {
          const cup = cylinder(
            group,
            bw * 0.36,
            0.1,
            [px, py + 0.055 + layer * 0.043, 0.05],
            "#f7ecd3",
            pd,
          );
          cup.scale.z = 0.95;
          cylinder(
            group,
            bw * 0.38,
            0.009,
            [px, py + 0.1 + layer * 0.043, 0.05],
            "#bca67c",
            pd,
          );
        }
      } else if (/лента/i.test(product.name.ru)) {
        const reel = cylinder(
          group,
          bw * 0.43,
          0.09,
          [px, py + bw * 0.43, 0.05],
          "#af8c51",
          pd,
        );
        reel.rotation.x = Math.PI / 2;
        const center = cylinder(
          group,
          bw * 0.14,
          0.096,
          [px, py + bw * 0.43, 0.05],
          "#e9dcc0",
          pd,
        );
        center.rotation.x = Math.PI / 2;
      } else if (type === "flour_sack" || type === "coffee_bag") {
        const bag = box(
          group,
          [bw, 0.36, 0.22],
          [px, py + 0.18, 0.05],
          type === "flour_sack" ? "#e4d4b0" : "#796047",
          pd,
          0,
          0.035,
        );
        bag.rotation.z = -0.045;
        box(
          group,
          [bw * 0.86, 0.035, 0.08],
          [px, py + 0.36, 0.05],
          "#bba477",
          pd,
        );
        label(
          group,
          product.name[lang],
          [px, py + 0.2, 0.166],
          bw * 0.85,
          0.085,
          pd,
        );
      } else if (type === "cream_carton") {
        box(
          group,
          [bw * 0.72, 0.34, 0.19],
          [px, py + 0.17, 0.05],
          "#f5f1df",
          pd,
        );
        box(group, [bw * 0.74, 0.1, 0.195], [px, py + 0.12, 0.05], color, pd);
        cylinder(
          group,
          0.025,
          0.025,
          [px + bw * 0.15, py + 0.35, 0.05],
          "#d9e6e4",
          pd,
        );
      } else if (type === "pack_stack") {
        for (let layer = 0; layer < 4; layer++)
          box(
            group,
            [bw, 0.035, 0.31],
            [px, py + 0.025 + layer * 0.041, 0.05],
            "#c1a578",
            pd,
          );
        box(group, [0.03, 0.18, 0.32], [px, py + 0.09, 0.05], "#eee4c8", pd);
      } else if (type === "pastry_tray") {
        box(
          group,
          [bw, 0.04, 0.36],
          [px, py + 0.025, 0.05],
          "#939da0",
          pd,
          0.8,
        );
        for (const dz of [-0.06, 0.08]) {
          const pastry = cylinder(
            group,
            bw * 0.3,
            0.09,
            [px, py + 0.09, dz + 0.05],
            "#c28a48",
            pd,
          );
          pastry.scale.z = 0.7;
        }
      } else {
        box(
          group,
          [bw, 0.21, 0.32],
          [px, py + 0.105, 0.05],
          type === "cake_box" ? "#f5e9d0" : color,
          pd,
        );
        box(
          group,
          [bw + 0.012, 0.025, 0.334],
          [px, py + 0.22, 0.05],
          "#e6d4b0",
          pd,
        );
        box(group, [0.027, 0.22, 0.337], [px, py + 0.11, 0.05], "#b99c6a", pd);
        label(group, "SAFIA", [px, py + 0.13, 0.225], bw * 0.85, 0.06, pd);
      }
      label(
        group,
        slot.label,
        [px, py - 0.015, 0.39],
        Math.min(bw, 0.23),
        0.065,
        pd,
      );
      box(
        group,
        [bw * 0.78, 0.022, 0.014],
        [px, py - 0.048, 0.393],
        stockColors[status(slot)],
        { ...pd, marker: "yes" },
      );
    });
  }
  return { meshes, doors, textures };
}
