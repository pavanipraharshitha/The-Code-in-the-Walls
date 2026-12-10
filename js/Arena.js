// Arena.js — lightweight 2D collision / line-of-sight world used by the player AND the AI players.
// Everything is axis-aligned boxes in the XZ plane (desk, server racks, cover cabinets).

class Arena {
    constructor() {
        this.bounds = { minX: -4.2, maxX: 4.2, minZ: -4.2, maxZ: 4.2 };
        this.boxes = [];
        this.waypoints = [];
        this.coverSpots = [];
    }

    reset() {
        this.boxes = [];
        this.waypoints = [];
        this.coverSpots = [];
        this._grid = null;
    }

    addBox(cx, cz, w, d, tag = 'cover') {
        this.boxes.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, tag });
    }

    // Pre-compute patrol waypoints and hiding spots once all boxes are registered.
    build() {
        this.waypoints = [];
        const b = this.bounds;
        const step = 2.4;
        for (let x = b.minX + 0.4; x <= b.maxX - 0.39; x += step) {
            for (let z = b.minZ + 0.4; z <= b.maxZ - 0.39; z += step) {
                if (this.isFree(x, z, 0.6)) this.waypoints.push({ x, z });
            }
        }

        this.coverSpots = [];
        const off = 0.75;
        this.boxes.filter(bx => bx.tag === 'cover').forEach(bx => {
            const cx = (bx.minX + bx.maxX) / 2, cz = (bx.minZ + bx.maxZ) / 2;
            const pts = [
                [cx, bx.minZ - off], [cx, bx.maxZ + off], [bx.minX - off, cz], [bx.maxX + off, cz],
                [bx.minX - off, bx.minZ - off], [bx.maxX + off, bx.minZ - off],
                [bx.minX - off, bx.maxZ + off], [bx.maxX + off, bx.maxZ + off]
            ];
            pts.forEach(([x, z]) => {
                if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && this.isFree(x, z, 0.4)) {
                    this.coverSpots.push({ x, z });
                }
            });
        });
    }

    // ---- Grid A* pathfinding (the room is small, so a 0.3 m grid is plenty) ----
    _buildGrid(r) {
        const cell = 0.4, b = this.bounds;
        const W = Math.floor((b.maxX - b.minX) / cell) + 1;
        const H = Math.floor((b.maxZ - b.minZ) / cell) + 1;
        const blocked = new Uint8Array(W * H);
        for (let iz = 0; iz < H; iz++) {
            for (let ix = 0; ix < W; ix++) {
                const x = b.minX + ix * cell, z = b.minZ + iz * cell;
                if (!this.isFree(x, z, r)) blocked[iz * W + ix] = 1;
            }
        }
        this._grid = { cell, W, H, blocked, r };
    }

    // Returns [{x,z}, ...] ending at the goal (or nearest reachable free point). Empty array if no path.
    findPath(sx, sz, gx, gz, r = 0.4) {
        if (!this._grid || this._grid.r !== r) this._buildGrid(r);
        const { cell, W, H, blocked } = this._grid;
        const b = this.bounds;
        const toCell = (x, z) => [
            Math.max(0, Math.min(W - 1, Math.round((x - b.minX) / cell))),
            Math.max(0, Math.min(H - 1, Math.round((z - b.minZ) / cell)))
        ];
        const nearestFree = (ix, iz) => {
            if (!blocked[iz * W + ix]) return [ix, iz];
            for (let rad = 1; rad < 8; rad++) {
                let best = null, bd = Infinity;
                for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
                    const nx = ix + dx, nz = iz + dz;
                    if (nx < 0 || nz < 0 || nx >= W || nz >= H || blocked[nz * W + nx]) continue;
                    const d = dx * dx + dz * dz;
                    if (d < bd) { bd = d; best = [nx, nz]; }
                }
                if (best) return best;
            }
            return null;
        };
        let [six, siz] = toCell(sx, sz);
        let [gix, giz] = toCell(gx, gz);
        const sc = nearestFree(six, siz), gc = nearestFree(gix, giz);
        if (!sc || !gc) return [];
        [six, siz] = sc; [gix, giz] = gc;

        const N = W * H;
        const g = new Float32Array(N).fill(Infinity);
        const f = new Float32Array(N).fill(Infinity);
        const came = new Int32Array(N).fill(-1);
        const closed = new Uint8Array(N);
        const inOpen = new Uint8Array(N);
        const si = siz * W + six, gi = giz * W + gix;
        const hFn = (i) => { const ix = i % W, iz = (i / W) | 0; return Math.hypot(ix - gix, iz - giz); };

        // binary min-heap keyed on f[]
        const heap = [];
        const push = (i) => {
            heap.push(i);
            let c = heap.length - 1;
            while (c > 0) {
                const p = (c - 1) >> 1;
                if (f[heap[p]] <= f[heap[c]]) break;
                [heap[p], heap[c]] = [heap[c], heap[p]];
                c = p;
            }
        };
        const pop = () => {
            const top = heap[0], last = heap.pop();
            if (heap.length) {
                heap[0] = last;
                let c = 0;
                for (;;) {
                    const l = c * 2 + 1, r = l + 1;
                    let m = c;
                    if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l;
                    if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r;
                    if (m === c) break;
                    [heap[m], heap[c]] = [heap[c], heap[m]];
                    c = m;
                }
            }
            return top;
        };

        g[si] = 0;
        f[si] = hFn(si);
        push(si);
        inOpen[si] = 1;
        const nbrs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
        let found = false;
        while (heap.length) {
            const cur = pop();
            inOpen[cur] = 0;
            if (cur === gi) { found = true; break; }
            if (closed[cur]) continue;
            closed[cur] = 1;
            const cx = cur % W, cz = (cur / W) | 0;
            for (const [dx, dz, cost] of nbrs) {
                const nx = cx + dx, nz = cz + dz;
                if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
                const ni = nz * W + nx;
                if (blocked[ni] || closed[ni]) continue;
                if (dx !== 0 && dz !== 0 && (blocked[cz * W + nx] || blocked[nz * W + cx])) continue; // no corner cutting
                const ng = g[cur] + cost;
                if (ng < g[ni]) {
                    g[ni] = ng;
                    f[ni] = ng + hFn(ni);
                    came[ni] = cur;
                    push(ni);
                    inOpen[ni] = 1;
                }
            }
        }
        if (!found) return [];
        const cells = [];
        for (let c = gi; c !== -1; c = came[c]) cells.push(c);
        cells.reverse();
        let pts = cells.map(c => ({ x: b.minX + (c % W) * cell, z: b.minZ + ((c / W) | 0) * cell }));
        // final point: the true goal if it is itself reachable
        if (this.isFree(gx, gz, r)) pts.push({ x: gx, z: gz });
        // string-pulling: skip waypoints we can already see
        const out = [];
        let anchor = { x: sx, z: sz };
        let i = 0;
        while (i < pts.length) {
            let far = i;
            for (let j = pts.length - 1; j > i; j--) {
                if (this.hasLOS(anchor.x, anchor.z, pts[j].x, pts[j].z, r - 0.02)) { far = j; break; }
            }
            out.push(pts[far]);
            anchor = pts[far];
            i = far + 1;
        }
        return out;
    }

    isFree(x, z, r = 0.35) {
        const b = this.bounds;
        if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return false;
        for (const bx of this.boxes) {
            if (x > bx.minX - r && x < bx.maxX + r && z > bx.minZ - r && z < bx.maxZ + r) return false;
        }
        return true;
    }

    // Keep a circle (radius r) inside the room and out of every box. Mutates p.x / p.z.
    resolve(p, r = 0.35) {
        const b = this.bounds;
        p.x = Math.max(b.minX, Math.min(b.maxX, p.x));
        p.z = Math.max(b.minZ, Math.min(b.maxZ, p.z));
        for (let it = 0; it < 2; it++) {
            for (const bx of this.boxes) {
                const cx = Math.max(bx.minX, Math.min(p.x, bx.maxX));
                const cz = Math.max(bx.minZ, Math.min(p.z, bx.maxZ));
                const dx = p.x - cx, dz = p.z - cz;
                const d2 = dx * dx + dz * dz;
                if (d2 >= r * r) continue;
                if (d2 > 1e-8) {
                    const d = Math.sqrt(d2);
                    p.x = cx + (dx / d) * r;
                    p.z = cz + (dz / d) * r;
                } else {
                    const l = p.x - bx.minX, rt = bx.maxX - p.x, t = p.z - bx.minZ, bt = bx.maxZ - p.z;
                    const m = Math.min(l, rt, t, bt);
                    if (m === l) p.x = bx.minX - r;
                    else if (m === rt) p.x = bx.maxX + r;
                    else if (m === t) p.z = bx.minZ - r;
                    else p.z = bx.maxZ + r;
                }
            }
        }
        p.x = Math.max(b.minX, Math.min(b.maxX, p.x));
        p.z = Math.max(b.minZ, Math.min(b.maxZ, p.z));
    }

    // Segment vs inflated boxes (2D slab test). Used for sight lines and steering probes.
    hasLOS(ax, az, bx2, bz2, inflate = 0) {
        return !this.segmentBlocked(ax, az, bx2, bz2, inflate);
    }

    segmentBlocked(ax, az, bx2, bz2, inflate = 0) {
        const dx = bx2 - ax, dz = bz2 - az;
        for (const bx of this.boxes) {
            let tmin = 0, tmax = 1;
            const minX = bx.minX - inflate, maxX = bx.maxX + inflate;
            const minZ = bx.minZ - inflate, maxZ = bx.maxZ + inflate;
            let hit = true;
            for (const [o, d, lo, hi] of [[ax, dx, minX, maxX], [az, dz, minZ, maxZ]]) {
                if (Math.abs(d) < 1e-9) {
                    if (o < lo || o > hi) { hit = false; break; }
                } else {
                    let t1 = (lo - o) / d, t2 = (hi - o) / d;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
                    tmin = Math.max(tmin, t1);
                    tmax = Math.min(tmax, t2);
                    if (tmin > tmax) { hit = false; break; }
                }
            }
            if (hit) return true;
        }
        return false;
    }

    // Horizontal distance along a unit XZ ray to the first box (or maxDist).
    rayDistance(ox, oz, dx, dz, maxDist) {
        let best = maxDist;
        for (const bx of this.boxes) {
            let tmin = 0, tmax = maxDist;
            let hit = true;
            for (const [o, d, lo, hi] of [[ox, dx, bx.minX, bx.maxX], [oz, dz, bx.minZ, bx.maxZ]]) {
                if (Math.abs(d) < 1e-9) {
                    if (o < lo || o > hi) { hit = false; break; }
                } else {
                    let t1 = (lo - o) / d, t2 = (hi - o) / d;
                    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
                    tmin = Math.max(tmin, t1);
                    tmax = Math.min(tmax, t2);
                    if (tmin > tmax) { hit = false; break; }
                }
            }
            if (hit && tmin < best) best = tmin;
        }
        // room walls
        const b = this.bounds;
        const wall = Math.max(Math.abs(b.minX), Math.abs(b.maxX)) + 0.75; // visual wall planes sit 0.8 m outside the bounds
        for (const [o, d, lo, hi] of [[ox, dx, -wall, wall], [oz, dz, -wall, wall]]) {
            if (Math.abs(d) < 1e-9) continue;
            const t = d > 0 ? (hi - o) / d : (lo - o) / d;
            if (t >= 0 && t < best) best = t;
        }
        return best;
    }
}

export default Arena;
