// Natural structures for VoxelCraft.
// Every structure is deterministic per chunk and is placed only after checking terrain height.
export function createNaturalStructureGenerator(api) {
  const { put, del, get, heightAt, hash } = api;

  function prepareSite(cx, cz, x, z, rx, rz, clearHeight, options = {}) {
    let minH = Infinity, maxH = -Infinity;
    const points = [];
    for (let dx = -rx; dx <= rx; dx++) {
      for (let dz = -rz; dz <= rz; dz++) {
        const gx = x + dx, gz = z + dz, h = heightAt(gx, gz);
        if ((!options.stilted && h < 6) || (options.stilted && h < 3)) return null;
        minH = Math.min(minH, h);
        maxH = Math.max(maxH, h);
        points.push({ x: gx, z: gz, h });
      }
    }
    if (maxH - minH > (options.maxSlope ?? 2)) return null;
    const floorY = options.stilted ? Math.max(maxH + 2, 8) : maxH + 1;

    // Clear trees, grass and water above the natural ground, then make a level foundation.
    for (const p of points) {
      for (let y = p.h + 1; y <= floorY + clearHeight; y++) {
        if (get(p.x, y, p.z)) del(p.x, y, p.z);
      }
      if (options.stilted) {
        for (let y = p.h + 1; y < floorY; y++) put(p.x, y, p.z, options.support || 'dark_oak_log');
      } else {
        for (let y = p.h + 1; y < floorY; y++) put(p.x, y, p.z, options.foundation || 'cobble');
      }
      put(p.x, floorY, p.z, options.floor || 'planks');
    }
    return floorY;
  }

  function cabin(x, z, y, wood = 'oak_log', boards = 'planks', roof = 'spruce_planks', snowy = false) {
    for (let yy = 1; yy <= 3; yy++) {
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) !== 3 && Math.abs(dz) !== 3) continue;
        const corner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
        const frontDoor = dz === 3 && dx === 0 && yy <= 2;
        const window = yy === 2 && ((Math.abs(dx) === 3 && Math.abs(dz) === 1) || (Math.abs(dz) === 3 && Math.abs(dx) === 2));
        if (frontDoor) continue;
        put(x + dx, y + yy, z + dz, window ? 'glass' : corner ? wood : boards);
      }
    }
    put(x, y + 1, z + 3, 'door');
    put(x - 1, y + 1, z - 1, 'crafting_table');
    put(x + 1, y + 1, z - 1, 'chest');
    put(x + 1, y + 1, z + 1, 'furnace');
    for (let layer = 0; layer < 3; layer++) {
      const edge = 3 - layer, yy = y + 4 + layer;
      for (let dz = -3; dz <= 3; dz++) {
        put(x - edge, yy, z + dz, roof);
        put(x + edge, yy, z + dz, roof);
      }
      for (let dx = -edge; dx <= edge; dx++) {
        put(x + dx, yy, z - 3, roof);
        put(x + dx, yy, z + 3, roof);
      }
    }
    for (let dz = -2; dz <= 2; dz++) put(x, y + 6, z + dz, wood);
    // A chimney and a little covered entrance make the silhouette easier to recognize.
    for (let yy = y + 3; yy <= y + 7; yy++) put(x + 2, yy, z - 2, 'cobble');
    put(x + 2, y + 8, z - 2, 'torch');
    for (let dx = -2; dx <= 2; dx++) put(x + dx, y, z + 4, boards);
    for (const dx of [-2, 2]) {
      put(x + dx, y + 1, z + 4, 'fence');
      put(x + dx, y + 2, z + 4, 'fence');
    }
    put(x, y + 2, z + 1, 'torch');
    if (snowy) {
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= 4) put(x + dx, y + 7, z + dz, 'snow');
      }
      for (let dz = -2; dz <= 2; dz++) put(x - 3, y + 8, z + dz, 'snow');
    }
  }

  function desertTemple(x, z, y) {
    for (let yy = 1; yy <= 4; yy++) {
      for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) {
        if (Math.abs(dx) === 5 || Math.abs(dz) === 5) {
          if (!(dz === 5 && dx === 0 && yy <= 2)) put(x + dx, y + yy, z + dz, 'sandstone');
        }
      }
    }
    // Four stepped corner towers and a layered central roof.
    for (const dx of [-4, 4]) for (const dz of [-4, 4]) {
      for (let yy = 1; yy <= 6; yy++) {
        put(x + dx, y + yy, z + dz, 'sandstone');
        put(x + dx + Math.sign(dx), y + yy, z + dz, 'sandstone');
        put(x + dx, y + yy, z + dz + Math.sign(dz), 'sandstone');
        put(x + dx + Math.sign(dx), y + yy, z + dz + Math.sign(dz), 'sandstone');
      }
      put(x + dx, y + 7, z + dz, 'sandstone');
    }
    for (let layer = 0; layer < 4; layer++) {
      const edge = 4 - layer;
      for (let dx = -edge; dx <= edge; dx++) for (let dz = -edge; dz <= edge; dz++) {
        if (Math.abs(dx) === edge || Math.abs(dz) === edge) put(x + dx, y + 5 + layer, z + dz, 'sandstone');
      }
    }
    // Decorative floor mosaic, altar and guarded treasure chamber.
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 || Math.abs(dz) === 2) put(x + dx, y, z + dz, 'terracotta');
    }
    put(x, y, z, 'lapis_block');
    put(x, y + 1, z, 'chest');
    put(x - 2, y + 1, z - 2, 'chest');
    put(x + 2, y + 1, z - 2, 'chest');
    put(x - 2, y + 1, z + 2, 'torch');
    put(x + 2, y + 1, z + 2, 'torch');
    for (let dz = 4; dz <= 5; dz++) {
      put(x, y, z + dz, 'sandstone');
      put(x - 1, y, z + dz, 'sandstone');
      put(x + 1, y, z + dz, 'sandstone');
    }
  }

  function swampHut(x, z, y) {
    // The raised floor and visible stilts intentionally sit above marsh water.
    for (const dx of [-3, 3]) for (const dz of [-3, 3]) {
      for (let yy = y - 6; yy < y; yy++) put(x + dx, yy, z + dz, 'dark_oak_log');
    }
    for (let yy = 1; yy <= 3; yy++) {
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) === 3 || Math.abs(dz) === 3) {
          const window = yy === 2 && ((Math.abs(dx) === 3 && Math.abs(dz) === 1) || (Math.abs(dz) === 3 && Math.abs(dx) === 1));
          if (!(dz === 3 && dx === 0 && yy <= 2)) put(x + dx, y + yy, z + dz, window ? 'glass' : 'dark_oak_log');
        }
      }
    }
    put(x, y + 1, z + 3, 'door');
    put(x - 1, y + 1, z - 1, 'furnace');
    put(x + 1, y + 1, z - 1, 'chest');
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
      if (Math.abs(dx) === 4 || Math.abs(dz) === 4) put(x + dx, y + 4, z + dz, 'dark_oak_planks');
    }
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) put(x + dx, y + 5, z + dz, 'dark_oak_planks');
    for (let yy = y + 1; yy <= y + 5; yy++) put(x + 2, yy, z - 2, 'cobble');
    put(x + 2, y + 6, z - 2, 'torch');
    for (let dx = -1; dx <= 1; dx++) put(x + dx, y, z + 4, 'dark_oak_planks');
  }

  function windmill(x, z, y) {
    for (let yy = 1; yy <= 7; yy++) {
      const radius = yy < 3 ? 2 : yy < 6 ? 1 : 0;
      for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
        if (Math.abs(dx) === radius || Math.abs(dz) === radius) {
          const opening = dz === 2 && dx === 0 && yy <= 2;
          if (!opening) put(x + dx, y + yy, z + dz, yy < 3 ? 'cobble' : 'oak_log');
        }
      }
    }
    put(x, y + 1, z + 2, 'door');
    for (let yy = 2; yy <= 6; yy += 2) put(x + 1, y + yy, z + 1, 'glass');
    put(x, y + 1, z, 'crafting_table');
    put(x + 1, y + 1, z, 'chest');
    // Four-blade rotor on the front face.
    const hubY = y + 9, hubZ = z + 3;
    put(x, hubY, hubZ, 'oak_log');
    for (let n = 1; n <= 3; n++) {
      put(x, hubY + n, hubZ, 'wool_white');
      put(x, hubY - n, hubZ, 'wool_white');
      put(x - n, hubY, hubZ, 'wool_white');
      put(x + n, hubY, hubZ, 'wool_white');
    }
    put(x, y + 8, z - 2, 'oak_log');
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (dx === 0 || dz === 0) continue;
      if (Math.abs(dx) === 2 || Math.abs(dz) === 2) put(x + dx, y, z + dz, 'farmland');
    }
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(x + dx, y + 1, z + dz, 'wheat');
  }

  function watchtower(x, z, y) {
    for (let yy = 1; yy <= 8; yy++) {
      for (const dx of [-2, 2]) for (const dz of [-2, 2]) put(x + dx, y + yy, z + dz, yy <= 2 ? 'stone_bricks' : 'spruce_log');
      if (yy <= 2) {
        for (let p = -2; p <= 2; p++) {
          put(x + p, y + yy, z - 2, 'stone_bricks');
          put(x + p, y + yy, z + 2, 'stone_bricks');
          put(x - 2, y + yy, z + p, 'stone_bricks');
          put(x + 2, y + yy, z + p, 'stone_bricks');
        }
      }
    }
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) put(x + dx, y + 7, z + dz, 'spruce_planks');
    for (let yy = 3; yy <= 6; yy++) for (const side of [-2, 2]) {
      put(x + side, y + yy, z, 'spruce_planks');
      put(x, y + yy, z + side, 'spruce_planks');
    }
    for (let dx = -3; dx <= 3; dx++) {
      put(x + dx, y + 8, z - 3, 'stairs');
      put(x + dx, y + 8, z + 3, 'stairs');
    }
    for (let dz = -3; dz <= 3; dz++) {
      put(x - 3, y + 8, z + dz, 'stairs');
      put(x + 3, y + 8, z + dz, 'stairs');
    }
    put(x, y + 8, z, 'chest');
    put(x, y + 9, z, 'torch');
  }

  function shrine(x, z, y) {
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      if (Math.abs(dx) === 3 || Math.abs(dz) === 3) put(x + dx, y + 1, z + dz, 'stone_bricks');
    }
    for (const dx of [-3, 3]) for (const dz of [-3, 3]) {
      for (let yy = 2; yy <= 5; yy++) put(x + dx, y + yy, z + dz, 'cherry_log');
      put(x + dx, y + 6, z + dz, 'glowstone');
    }
    for (let layer = 0; layer < 3; layer++) {
      const edge = 4 - layer;
      for (let dx = -edge; dx <= edge; dx++) for (let dz = -edge; dz <= edge; dz++) {
        if (Math.abs(dx) === edge || Math.abs(dz) === edge) put(x + dx, y + 6 + layer, z + dz, layer === 0 ? 'cherry_leaves' : 'planks');
      }
    }
    put(x, y + 2, z, 'chest');
    put(x, y + 2, z + 2, 'torch');
    put(x, y + 2, z - 2, 'torch');
    // A short lantern path leading to the shrine.
    for (let dz = 4; dz <= 5; dz++) put(x, y, z + dz, 'stone_bricks');
    put(x - 1, y + 2, z + 5, 'glowstone');
    put(x + 1, y + 2, z + 5, 'glowstone');
  }

  function campsite(x, z, y) {
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) + Math.abs(dz) <= 3) put(x + dx, y + 1, z + dz, 'wool_white');
    }
    for (let dz = -2; dz <= 2; dz++) {
      put(x - 2, y + 2, z + dz, 'wool_red');
      put(x + 2, y + 2, z + dz, 'wool_red');
    }
    for (let dz = -1; dz <= 1; dz++) put(x, y + 3, z + dz, 'wool_white');
    put(x, y + 1, z + 3, 'cobble');
    put(x, y + 2, z + 3, 'fire');
    for (const dx of [-3, 3]) {
      put(x + dx, y + 1, z + 2, 'oak_log');
      put(x + dx, y + 1, z - 2, 'oak_log');
    }
    put(x - 3, y + 1, z, 'chest');
    put(x + 3, y + 1, z, 'crafting_table');
    put(x, y + 1, z - 3, 'torch');
  }

  function ruinedTower(x, z, y) {
    for (let yy = 1; yy <= 6; yy++) {
      for (const dx of [-2, 2]) for (const dz of [-2, 2]) {
        if (!(yy > 4 && dx === 2 && dz === 2)) put(x + dx, y + yy, z + dz, 'stone_bricks');
      }
      for (let p = -2; p <= 2; p++) {
        if (!(yy > 3 && p > 0)) put(x + p, y + yy, z - 2, 'mossy_cobble');
        if (yy <= 3) put(x + p, y + yy, z + 2, 'stone_bricks');
      }
    }
    for (let dx = -2; dx <= 2; dx++) {
      put(x + dx, y + 7, z - 2, 'mossy_cobble');
      if (dx < 1) put(x + dx, y + 6, z + 2, 'stone_bricks');
    }
    put(x, y + 1, z, 'chest');
    put(x - 1, y + 2, z - 1, 'web');
    put(x + 1, y + 2, z + 1, 'torch');
    put(x, y + 1, z + 3, 'stone_bricks');
  }

  return function generateNaturalStructures(cx, cz, biome) {
    // Let villages and the fixed stronghold keep their own footprints.
    if ((cx === 5 && cz === 5) || hash(cx + 73, cz - 41) > 0.965) return;
    const density = hash(cx * 71 + 19, cz * 53 - 7);
    if (density > 0.34) return;

    const x = cx * 16 + 8 + Math.floor(hash(cx * 13 + 2, cz * 17 - 9) * 3) - 1;
    const z = cz * 16 + 8 + Math.floor(hash(cx * 19 - 4, cz * 11 + 6) * 3) - 1;
    const kind = hash(cx * 37 - 5, cz * 83 + 17);

    if (biome > 0.88 && biome < 0.94) {
      const y = prepareSite(cx, cz, x, z, 5, 5, 9, { foundation: 'sandstone', floor: 'sandstone', maxSlope: 2 });
      if (y !== null) desertTemple(x, z, y);
    } else if (biome < 0.08) {
      const y = prepareSite(cx, cz, x, z, 4, 4, 10, { foundation: 'cobble', floor: 'spruce_planks', maxSlope: 2 });
      if (y !== null) cabin(x, z, y, 'spruce_log', 'spruce_planks', 'spruce_planks', true);
    } else if (biome < 0.16) {
      const y = prepareSite(cx, cz, x, z, 4, 4, 9, { stilted: true, support: 'dark_oak_log', floor: 'dark_oak_planks', maxSlope: 2 });
      if (y !== null) swampHut(x, z, y);
    } else if (kind < 0.19) {
      const y = prepareSite(cx, cz, x, z, 5, 5, 12, { foundation: 'cobble', floor: 'cobble', maxSlope: 2 });
      if (y !== null) windmill(x, z, y);
    } else if (kind < 0.43) {
      const y = prepareSite(cx, cz, x, z, 4, 4, 10, { foundation: 'stone_bricks', floor: 'stone_bricks', maxSlope: 2 });
      if (y !== null) shrine(x, z, y);
    } else if (kind < 0.66) {
      const y = prepareSite(cx, cz, x, z, 3, 3, 12, { foundation: 'stone_bricks', floor: 'cobble', maxSlope: 2 });
      if (y !== null) watchtower(x, z, y);
    } else if (kind < 0.84) {
      const y = prepareSite(cx, cz, x, z, 3, 3, 5, { foundation: 'dirt', floor: 'dirt', maxSlope: 2 });
      if (y !== null) campsite(x, z, y);
    } else {
      const y = prepareSite(cx, cz, x, z, 3, 3, 9, { foundation: 'stone_bricks', floor: 'cobble', maxSlope: 3 });
      if (y !== null) ruinedTower(x, z, y);
    }
  };
}
