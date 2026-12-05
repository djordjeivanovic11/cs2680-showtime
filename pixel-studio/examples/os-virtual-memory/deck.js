// Operating systems study deck: virtual memory on x86-64.
// Build: node <plugin>/skills/pixel-deck/scripts/deck.mjs <this folder>
// Every slide: one idea, a picture of the mechanism (art), a heading that states the claim, a few
// short lines, vector labels on the picture, and the full explanation plus sources in the notes.

const SDM = "Intel 64 and IA-32 Architectures Software Developer's Manual, Vol. 3A, ch. 4 'Paging' (4-level paging)";
const SDM_PF = "Intel SDM Vol. 3A, 'Interrupt and Exception Handling': #PF, vector 14; faulting address in CR2";
const OSTEP = (ch, name) => `Arpaci-Dusseau, Operating Systems: Three Easy Pieces, ch. ${ch} '${name}' (ostep.org)`;

const A = "#ff8a3d"; // process A (accent)
const B = "#3fb6a8"; // process B (deck hue)
const RAM = "#4a5568";
const OS = "#b07cf0";

/** Physical RAM as a row of frames along the floor; returns the x centre of frame i. */
function ram(g, ctx, x, y, n, cw, colorAt) {
  const { art } = ctx;
  art.row(g, x, y, n, cw, 14, (i) => colorAt?.(i) || RAM, { gap: 2, d: 4 });
  return (i) => x + i * (cw + 2) + cw / 2;
}

export default {
  slug: "virtual-memory",
  title: "virtual memory",
  author: "",
  look: { hue: B, hueDeep: "#12504b", accent: A },
  slides: [
    // 1 ---------------------------------------------------------------------------------------
    {
      layout: "title",
      kicker: "operating systems · study deck",
      title: "virtual memory",
      body: ["how every program gets the whole address space to itself, on one shared RAM"],
      art(g, ctx) {
        const { art } = ctx;
        art.floor(g, 214, ctx.look, { from: 300, to: 480 });
        // two address spaces: tall columns, each topped by its process
        art.column(g, 344, 54, 26, 10, 12, (i) => (i === 7 ? A : art.shade(A, 0.62)), { onAt: (i) => i === 7 });
        art.column(g, 414, 54, 26, 10, 12, (i) => (i === 3 ? B : art.shade(B, 0.62)), { onAt: (i) => i === 3 });
        art.actor(g, 357, 36, 13, A, { mood: "happy", look: [0.4, 0.3] });
        art.actor(g, 427, 36, 13, B, { mood: "happy", look: [-0.4, 0.3] });
        // one physical RAM on the floor
        const fx = ram(g, ctx, 316, 236, 8, 18, (i) => (i === 2 ? A : i === 5 ? B : null));
        art.arrow(g, 344, 144, fx(2), 234, A, { points: [[330, 144], [330, 200], [fx(2), 200]] });
        art.arrow(g, 440, 102, fx(5), 234, B, { points: [[462, 102], [462, 210], [fx(5), 210]] });
      },
      labels: [
        { x: 357, y: 186, text: "process a", align: "center", size: 11, color: A },
        { x: 427, y: 186, text: "process b", align: "center", size: 11, color: B },
        { x: 390, y: 254, text: "one physical ram", align: "center", size: 11, color: "muted" },
      ],
      notes:
        "Virtual memory gives every process its own private address space that starts at 0 and looks huge and contiguous. " +
        "The hardware (the MMU) translates each address the program uses into a physical address in RAM, using tables the operating system keeps for that process. " +
        "This deck follows one address through x86-64's translation, then looks at the cache that makes it fast (the TLB), what happens when a page is missing (a page fault), and what the trick buys the OS.",
      sources: [OSTEP(18, "Paging: Introduction"), SDM],
    },
    // 2 ---------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "the puzzle",
      title: "same address, two different places",
      body: [
        "Both programs read address 0x4000.",
        "Each gets its own data back.",
        "So 0x4000 is not a place in RAM. The hardware translates it, per process.",
      ],
      art(g, ctx) {
        const { art } = ctx;
        art.actor(g, 70, 70, 20, A, { mood: "calm", look: [0.6, 0.5] });
        art.actor(g, 210, 70, 20, B, { mood: "calm", look: [-0.6, 0.5] });
        art.floor(g, 214, ctx.look, { from: 0, to: 292 });
        const fx = ram(g, ctx, 34, 230, 10, 20, (i) => (i === 1 ? A : i === 7 ? B : null));
        art.arrow(g, 70, 118, fx(1), 228, A, { points: [[70, 160], [fx(1), 160]] });
        art.arrow(g, 210, 118, fx(7), 228, B, { points: [[210, 160], [fx(7), 160]] });
        art.spot(g, 140, 160, 60, ctx.look.paper, 0.06);
      },
      labels: [
        { x: 70, y: 100, text: "load 0x4000", align: "center", mono: true, size: 12, color: A },
        { x: 210, y: 100, text: "load 0x4000", align: "center", mono: true, size: 12, color: B },
        { x: 140, y: 196, text: "physical ram", align: "center", size: 11, color: "muted" },
      ],
      notes:
        "Run two copies of the same program and print the address of the same global variable: both print the same number, yet changing it in one copy does not change it in the other. " +
        "The address a program uses is a virtual address. The memory management unit (MMU) in the CPU translates it to a physical address on every load, store and instruction fetch, using the running process's page table.",
      sources: [OSTEP(13, "The Abstraction: Address Spaces"), OSTEP(15, "Mechanism: Address Translation")],
    },
    // 3 ---------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "step 1",
      title: "an address is a page number plus an offset",
      body: [
        "Memory is cut into 4 KiB pages.",
        "The low 12 bits pick the byte inside a page (2^12 = 4096).",
        "Only the page number is translated. The offset passes through unchanged.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        // 48 bits in two rows of 24: page number (36) amber, offset (12) paper
        const v = "011111110011101010011100001010110101111000011000".split("");
        for (let r = 0; r < 2; r++) {
          art.bits(g, 24, 92 + r * 26, v.slice(r * 24, r * 24 + 24), {
            cell: 9, gap: 1, h: 14,
            groups: r === 0 ? [[0, 23, A]] : [[0, 11, A], [12, 23, look.paper]],
          });
        }
        // the page: a tall slab with one lit byte
        art.tile(g, 196, 166, 56, 62, art.shade(look.paper, 0.55), { d: 6 });
        art.tile(g, 214, 196, 8, 6, look.accent, { d: 1, on: true });
        art.arrow(g, 213, 136, 218, 194, look.paper, { w: 1, head: 4 });
      },
      labels: [
        { x: 24, y: 72, text: "page number: 36 bits", size: 12, color: A },
        { x: 252, y: 146, text: "offset: 12 bits", size: 12, color: "paper", align: "right" },
        { x: 24, y: 172, text: "48-bit virtual address", size: 11, color: "muted" },
        { x: 224, y: 232, text: "one 4 KiB page", size: 11, color: "muted", align: "center" },
      ],
      notes:
        "With 4 KiB pages, an address splits into a virtual page number (VPN) and an offset. 4096 = 2^12, so the low 12 bits are the offset. " +
        "On x86-64 with 4-level paging, virtual addresses are 48 bits wide, so the VPN is 48 - 12 = 36 bits. " +
        "Translation replaces the VPN with a physical frame number (PFN) and keeps the offset: physical address = PFN × 4096 + offset. " +
        "(x86-64 also supports 2 MiB and 1 GiB pages; this deck uses 4 KiB pages throughout.)",
      sources: [OSTEP(18, "Paging: Introduction"), SDM],
    },
    // 4 ---------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "step 2",
      title: "the page table maps each page to a frame",
      body: [
        "One entry per virtual page.",
        "The entry holds the physical frame number and permission bits.",
        "The OS writes the table. The MMU reads it on every access.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.tile(g, 18, 40, 46, 14, A, { d: 3, on: true });
        art.column(g, 104, 26, 70, 11, 13, (i) => (i === 6 ? A : art.shade(look.hue, 0.55)), { onAt: (i) => i === 6 });
        art.arrow(g, 68, 47, 100, 26 + 6 * 14 + 7, A, { points: [[84, 47], [84, 26 + 6 * 14 + 7]] });
        art.floor(g, 214, look, { from: 0, to: 292 });
        const fx = ram(g, ctx, 24, 230, 10, 20, (i) => (i === 4 ? A : null));
        art.arrow(g, 178, 26 + 6 * 14 + 7, fx(4), 228, A, { points: [[220, 26 + 6 * 14 + 7], [220, 200], [fx(4), 200]] });
      },
      labels: [
        { x: 41, y: 60, text: "vpn", align: "center", mono: true, size: 12, color: A },
        { x: 139, y: 186, text: "page table", align: "center", size: 11, color: "muted" },
        { x: 226, y: 104, text: "frame 4", mono: true, size: 12, color: A },
        { x: 146, y: 254, text: "physical frames", align: "center", size: 11, color: "muted" },
      ],
      notes:
        "Conceptually, a page table is an array indexed by VPN. Each page table entry (PTE) holds a physical frame number and flag bits (present, writable, user-accessible, accessed, dirty, no-execute). " +
        "The OS builds and edits page tables in memory; the MMU walks them in hardware on a TLB miss (x86 is hardware-walked; some architectures walk in software). " +
        "Each process has its own page table, which is why the same VPN can map to different frames in different processes.",
      sources: [OSTEP(18, "Paging: Introduction"), SDM],
    },
    // 5 ---------------------------------------------------------------------------------------
    {
      layout: "full",
      title: "x86-64 does it with four small tables in a row",
      art(g, ctx) {
        const { art, look } = ctx;
        const cols = [A, "#f0c24b", "#7fd18b", B];
        // the address: 9 | 9 | 9 | 9 | 12
        const x0 = 70, y0 = 62;
        let x = x0;
        const groups = [9, 9, 9, 9, 12];
        const mids = [];
        groups.forEach((n, k) => {
          const c = k < 4 ? cols[k] : look.paper;
          art.row(g, x, y0, n, 5, 12, art.shade(c, 0.1), { gap: 1, d: 2 });
          mids.push(x + (n * 6) / 2);
          x += n * 6 + 6;
        });
        // four tables, staircased, plus the page
        const tx = [40, 132, 224, 316], ty = [150, 140, 130, 120];
        art.tile(g, 4, 196, 26, 14, art.lift(look.paper, 0), { d: 3, on: true });
        tx.forEach((tX, k) => {
          art.column(g, tX, ty[k], 44, 7, 11, (i) => (i === 3 ? cols[k] : art.shade(cols[k], 0.65)), { onAt: (i) => i === 3, d: 3 });
          art.arrow(g, mids[k], y0 + 16, tX + 22, ty[k] - 6, art.shade(cols[k], 0.1), { w: 1, head: 4, dash: 3, lit: false });
        });
        art.tile(g, 410, 110, 50, 70, art.shade(look.paper, 0.5), { d: 6 });
        art.tile(g, 428, 150, 10, 8, look.accent, { d: 1, on: true });
        art.arrow(g, mids[4], y0 + 16, 433, 106, look.paper, { w: 1, head: 4, dash: 3, lit: false });
        // the walk
        art.arrow(g, 30, 203, 40, 150 + 3 * 12 + 6, look.paper, { w: 1, head: 3, points: [[34, 203], [34, 192]] });
        for (let k = 0; k < 3; k++) art.arrow(g, tx[k] + 46, ty[k] + 3 * 12 + 5, tx[k + 1] - 2, ty[k + 1] + 3 * 12 + 5, cols[k], { w: 2, head: 4 });
        art.arrow(g, tx[3] + 46, ty[3] + 3 * 12 + 5, 406, 150, cols[3], { w: 2, head: 4 });
      },
      labels: [
        { x: 97, y: 42, text: "9 bits", align: "center", mono: true, size: 11, color: A },
        { x: 157, y: 42, text: "9 bits", align: "center", mono: true, size: 11, color: "#f0c24b" },
        { x: 217, y: 42, text: "9 bits", align: "center", mono: true, size: 11, color: "#7fd18b" },
        { x: 277, y: 42, text: "9 bits", align: "center", mono: true, size: 11, color: B },
        { x: 352, y: 42, text: "12-bit offset", align: "center", mono: true, size: 11, color: "paper" },
        { x: 17, y: 214, text: "cr3", align: "center", mono: true, size: 12, color: "paper" },
        { x: 62, y: 232, text: "pml4", align: "center", mono: true, size: 12, color: A },
        { x: 154, y: 222, text: "pdpt", align: "center", mono: true, size: 12, color: "#f0c24b" },
        { x: 246, y: 212, text: "pd", align: "center", mono: true, size: 12, color: "#7fd18b" },
        { x: 338, y: 202, text: "pt", align: "center", mono: true, size: 12, color: B },
        { x: 435, y: 190, text: "the page", align: "center", size: 12, color: "paper" },
      ],
      notes:
        "With 4-level paging the 36-bit VPN is split into four 9-bit indexes. CR3 holds the physical address of the top table (PML4). " +
        "Bits 47-39 index the PML4, bits 38-30 the page-directory-pointer table (PDPT), bits 29-21 the page directory (PD), bits 20-12 the page table (PT). " +
        "Each entry gives the physical address of the next table; the PT entry gives the frame. Bits 11-0 are the offset into that frame. " +
        "Every table has 2^9 = 512 entries of 8 bytes: exactly 4096 bytes, one page. " +
        "Newer CPUs can enable 5-level paging (57-bit addresses): the same scheme with one more 9-bit level on top.",
      sources: [SDM, OSTEP(20, "Paging: Smaller Tables")],
    },
    // 6 ---------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "why a tree",
      title: "one flat table would cost 512 GiB per process",
      body: [
        "2^36 pages × 8 bytes per entry = 2^39 bytes = 512 GiB.",
        "A tree only holds tables for the parts of the address space in use.",
        "A small program needs a handful of 4 KiB tables.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        // the flat table: a wall that runs off the top of the frame
        for (let k = 0; k < 18; k++) art.tile(g, 26, 8 + k * 14, 60, 12, art.shade(look.accent, 0.55 + 0.02 * (k % 3)), { d: 4 });
        art.spot(g, 56, 0, 70, look.accent, 0.25, 0.5);
        // the tree: one root, two branches, few leaves
        const root = [196, 70];
        art.tile(g, root[0] - 14, root[1], 28, 12, B, { d: 3, on: true });
        const mids = [[156, 130], [236, 130]];
        for (const [mx, my] of mids) {
          art.arrow(g, root[0], root[1] + 16, mx, my - 4, B, { w: 1, head: 3 });
          art.tile(g, mx - 14, my, 28, 12, art.shade(B, 0.25), { d: 3 });
        }
        for (const [lx, ly, from] of [[136, 190, 0], [176, 190, 0], [236, 190, 1]]) {
          art.arrow(g, mids[from][0], 146, lx, ly - 4, art.shade(B, 0.2), { w: 1, head: 3 });
          art.tile(g, lx - 12, ly, 24, 12, art.shade(B, 0.45), { d: 3 });
        }
      },
      labels: [
        { x: 56, y: 252, text: "flat: 512 GiB", align: "center", mono: true, size: 12, color: A },
        { x: 196, y: 222, text: "tree: 6 pages = 24 KiB", align: "center", mono: true, size: 12, color: B },
      ],
      notes:
        "A single linear table for a 48-bit space with 4 KiB pages needs one 8-byte entry for each of 2^36 virtual pages: 2^36 × 2^3 = 2^39 bytes = 512 GiB, for every process, even if it uses a few megabytes. " +
        "A multi-level table allocates a lower-level table only when some address it covers is in use, so the tables grow with the memory a process actually maps. " +
        "The 6-table example in the picture is illustrative: one PML4, one PDPT, one PD, and a few PTs for code, heap and stack regions; real counts depend on the layout. " +
        "The price: a translation now reads one entry per level, four reads instead of one.",
      sources: [OSTEP(20, "Paging: Smaller Tables"), SDM],
    },
    // 7 ---------------------------------------------------------------------------------------
    {
      layout: "full",
      title: "worked example: translate 0x7f3a9c2b5e18",
      art(g, ctx) {
        const { art, look } = ctx;
        const cols = [A, "#f0c24b", "#7fd18b", B, look.paper];
        const b = "011111110011101010011100001010110101111000011000";
        const parts = [b.slice(0, 9), b.slice(9, 18), b.slice(18, 27), b.slice(27, 36), b.slice(36)];
        let x = 30;
        parts.forEach((p, k) => {
          art.bits(g, x, 84, p, { cell: 7, gap: 1, h: 13, groups: [[0, p.length - 1, cols[k]]] });
          x += p.length * 8 + 8;
        });
        // result row: frame + offset
        art.row(g, 140, 200, 6, 18, 14, art.shade(look.accent, 0.1), { gap: 2, d: 3 });
        art.row(g, 264, 200, 3, 18, 14, art.shade(look.paper, 0.15), { gap: 2, d: 3 });
        art.spot(g, 232, 206, 120, look.accent, 0.12, 0.3);
      },
      labels: [
        { x: 66, y: 66, text: "bits 47-39", align: "center", mono: true, size: 10, color: "muted" },
        { x: 66, y: 102, text: "254", align: "center", mono: true, size: 14, color: A },
        { x: 146, y: 102, text: "234", align: "center", mono: true, size: 14, color: "#f0c24b" },
        { x: 226, y: 102, text: "225", align: "center", mono: true, size: 14, color: "#7fd18b" },
        { x: 306, y: 102, text: "181", align: "center", mono: true, size: 14, color: B },
        { x: 398, y: 102, text: "0xe18", align: "center", mono: true, size: 14, color: "paper" },
        { x: 30, y: 136, text: "pml4[254] → pdpt[234] → pd[225] → pt[181] = frame 0x1a2b3   (frame value made up)", mono: true, size: 11, color: "paper" },
        { x: 30, y: 158, text: "physical address = frame × 4096 + offset", size: 12, color: "muted" },
        { x: 140, y: 222, text: "0x1a2b3", mono: true, size: 14, color: A },
        { x: 264, y: 222, text: "e18", mono: true, size: 14, color: "paper" },
        { x: 330, y: 202, text: "= 0x1a2b3e18", mono: true, size: 16, color: "paper" },
      ],
      notes:
        "0x7f3a9c2b5e18 in binary (48 bits): 011111110 011101010 011100001 010110101 111000011000. " +
        "Indexes: PML4 = 0b011111110 = 254, PDPT = 0b011101010 = 234, PD = 0b011100001 = 225, PT = 0b010110101 = 181, offset = 0xe18. " +
        "Suppose PT entry 181 holds frame number 0x1a2b3 (an invented value for the exercise). Then the physical address is 0x1a2b3 × 0x1000 + 0xe18 = 0x1a2b3e18. " +
        "Check yourself: the offset's hex digits appear unchanged at the end of the physical address, because translation never touches the low 12 bits.",
      sources: [SDM],
    },
    // 8 ---------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "making it fast",
      title: "the tlb remembers recent translations",
      body: [
        "Without it, every access first needs up to 4 table reads.",
        "The TLB is a small cache in the CPU: page number → frame.",
        "Hit: no walk. Miss: walk the tables, then fill the TLB.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.chip(g, 26, 60, 88, 70, { core: B });
        // tlb: a small bright cache stuck to the chip
        art.column(g, 122, 66, 34, 5, 9, (i) => (i === 2 ? look.accent : art.shade(look.accent, 0.5)), { onAt: (i) => i === 2, d: 2 });
        // ram and the page tables, far away
        art.floor(g, 214, look, { from: 0, to: 292 });
        art.column(g, 210, 120, 50, 6, 11, (i) => art.shade(B, 0.55), { d: 3 });
        const fx = ram(g, ctx, 20, 232, 11, 20, (i) => (i === 8 ? A : null));
        // hit: short bright path; miss: the long walk
        art.arrow(g, 160, 88, fx(8), 230, look.accent, { w: 2, head: 5, points: [[180, 88], [180, 170], [fx(8), 170]] });
        art.arrow(g, 70, 136, 206, 150, art.shade(look.paper, 0.35), { w: 1, head: 4, dash: 4, lit: false, points: [[70, 150]] });
      },
      labels: [
        { x: 70, y: 40, text: "cpu", align: "center", mono: true, size: 12, color: "paper" },
        { x: 139, y: 52, text: "tlb", align: "center", mono: true, size: 12, color: A },
        { x: 186, y: 156, text: "hit", mono: true, size: 12, color: A },
        { x: 76, y: 156, text: "miss: walk", mono: true, size: 11, color: "muted" },
        { x: 235, y: 194, text: "page tables", align: "center", size: 11, color: "muted" },
      ],
      notes:
        "The translation lookaside buffer (TLB) caches recent VPN → PFN translations with their permission bits. On a hit the MMU has the frame without touching memory; on a miss it walks the four levels (x86 CPUs also cache upper-level entries in paging-structure caches, so a miss is often cheaper than four full memory reads). " +
        "TLBs are small, but programs touch the same pages over and over (locality), so most accesses hit. " +
        "Consequence for programmers: sweeping through memory page by page with poor locality causes TLB misses; huge pages (2 MiB) cover more memory per TLB entry.",
      sources: [OSTEP(19, "Paging: Faster Translations (TLBs)"), SDM],
    },
    // 9 ---------------------------------------------------------------------------------------
    {
      layout: "full",
      title: "a page table entry: a frame number plus rules",
      art(g, ctx) {
        const { art, look } = ctx;
        // 64 bits as 2 rows of 32, bit 63 at top-left
        const flag = { 0: A, 1: "#f0c24b", 2: "#7fd18b", 5: B, 6: "#b07cf0", 63: "#ff5d73" };
        for (let r = 0; r < 2; r++) {
          for (let k = 0; k < 32; k++) {
            const bit = 63 - (r * 32 + k);
            const isFrame = bit >= 12 && bit <= 51;
            const c = flag[bit] || (isFrame ? art.shade(look.paper, 0.35) : art.shade(look.paper, 0.8));
            art.tile(g, 46 + k * 12, 92 + r * 52, 10, 16, c, { d: 2, on: !!flag[bit] });
          }
        }
      },
      labels: [
        { x: 46, y: 74, text: "63", mono: true, size: 10, color: "muted" },
        { x: 51, y: 114, text: "xd", mono: true, size: 10, color: "#ff5d73", align: "center" },
        { x: 112, y: 112, text: "← frame number, bits 51-12 →", mono: true, size: 11, color: "paper" },
        { x: 46, y: 126, text: "31", mono: true, size: 10, color: "muted" },
        { x: 46, y: 164, text: "frame number (cont.)", mono: true, size: 11, color: "paper" },
        { x: 424, y: 126, text: "0", mono: true, size: 10, color: "muted" },
        { x: 423, y: 166, text: "p", mono: true, size: 10, color: A, align: "center" },
        { x: 411, y: 166, text: "rw", mono: true, size: 10, color: "#f0c24b", align: "center" },
        { x: 399, y: 166, text: "us", mono: true, size: 10, color: "#7fd18b", align: "center" },
        { x: 363, y: 166, text: "a", mono: true, size: 10, color: B, align: "center" },
        { x: 351, y: 166, text: "d", mono: true, size: 10, color: "#b07cf0", align: "center" },
        { x: 46, y: 214, text: "p present · rw writable · us user mode may access · a accessed · d dirty (written) · xd no execute", size: 12, color: "paper" },
      ],
      notes:
        "A 4-level x86-64 page-table entry is 64 bits. The ones to know: bit 0 P (present: is there a valid translation), bit 1 R/W (writes allowed), bit 2 U/S (user-mode code may access), bit 5 A (accessed: set by hardware on use), bit 6 D (dirty: set by hardware on a write), bit 63 XD (execute-disable, when enabled). " +
        "Bits 12 up to the CPU's physical-address width (at most bit 51) hold the frame's physical address. " +
        "The OS uses A and D to choose pages to evict and to know which ones must be written back to disk first. Other bits (PWT, PCD, G, PAT, protection keys) exist; see the manual.",
      sources: [SDM],
    },
    // 10 --------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "when the page isn't there",
      title: "present = 0 means a page fault, and the os fixes it",
      body: [
        "1  The access traps to the kernel (#PF, vector 14; the address is in CR2).",
        "2  The kernel looks up what belongs there: a page on disk, or nothing yet.",
        "3  It puts the page in a free frame and sets present = 1.",
        "4  The same instruction runs again, and now it works.",
      ],
      bullets: false,
      art(g, ctx) {
        const { art, look } = ctx;
        art.actor(g, 56, 80, 18, A, { mood: "shock", look: [0.6, 0] });
        art.actor(g, 196, 72, 26, OS, { mood: "determined", look: [-0.5, 0.4] });
        art.floor(g, 214, look, { from: 0, to: 292 });
        art.disk(g, 236, 150, 30, 28, { color: "#6a5a8a", on: true });
        const fx = ram(g, ctx, 20, 232, 8, 18, (i) => (i === 3 ? A : null));
        art.arrow(g, 78, 76, 166, 72, look.paper, { w: 1, head: 4 });
        art.arrow(g, 210, 100, 230, 146, OS, { w: 1, head: 4 });
        art.arrow(g, 206, 186, fx(3), 230, OS, { w: 2, head: 5, points: [[206, 200], [fx(3), 200]] });
        art.arrow(g, 170, 92, 76, 100, A, { w: 1, head: 4, dash: 3, lit: false });
      },
      labels: [
        { x: 120, y: 58, text: "1", mono: true, size: 13, color: "paper" },
        { x: 226, y: 116, text: "2", mono: true, size: 13, color: OS },
        { x: 118, y: 186, text: "3", mono: true, size: 13, color: OS },
        { x: 116, y: 100, text: "4 retry", mono: true, size: 11, color: A },
        { x: 56, y: 104, text: "process", align: "center", size: 11, color: A },
        { x: 196, y: 30, text: "kernel", align: "center", size: 11, color: OS },
        { x: 236, y: 196, text: "disk", align: "center", size: 11, color: "muted" },
      ],
      notes:
        "If the PTE's present bit is 0 (or the access breaks a permission bit), the CPU raises a page-fault exception (#PF, vector 14) and puts the faulting linear address in CR2. " +
        "The kernel's handler decides: if the address is part of the process's address space but the page is not in RAM (swapped out, or never touched yet), it finds a free frame (evicting another page if needed, writing it back first if dirty), reads the data from disk or zero-fills it, updates the PTE, and returns. The faulting instruction is restarted. " +
        "If the address is not valid for the process, the kernel delivers a segmentation fault (SIGSEGV on Unix). " +
        "A fault that needs the disk is a major fault (milliseconds); one served from memory is a minor fault.",
      sources: [OSTEP(21, "Beyond Physical Memory: Mechanisms"), SDM_PF],
    },
    // 11 --------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "what it buys",
      title: "isolation, sharing and copy-on-write come free",
      body: [
        "Isolation: a process can only reach frames its own table points to.",
        "Sharing: two tables can point at one frame, such as a shared library's code.",
        "Copy-on-write: fork() shares every frame read-only and copies a page on its first write.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.actor(g, 60, 58, 18, A, { mood: "happy", look: [0.3, 0.6] });
        art.actor(g, 220, 58, 18, B, { mood: "happy", look: [-0.3, 0.6] });
        art.floor(g, 214, look, { from: 0, to: 292 });
        const fx = ram(g, ctx, 20, 232, 11, 20, (i) => (i === 1 ? A : i === 9 ? B : i === 5 ? "#f2e9d8" : null));
        art.arrow(g, 54, 80, fx(1), 230, A, { w: 2 });
        art.arrow(g, 226, 80, fx(9), 230, B, { w: 2 });
        art.arrow(g, 70, 80, fx(5) - 3, 230, A, { w: 1, points: [[70, 150], [fx(5) - 3, 150]] });
        art.arrow(g, 210, 80, fx(5) + 3, 230, B, { w: 1, points: [[210, 160], [fx(5) + 3, 160]] });
        art.spot(g, fx(5), 238, 30, look.paper, 0.4, 0.5);
      },
      labels: [
        { x: 140, y: 208, text: "shared: libc code", align: "center", size: 11, color: "paper" },
        { x: 34, y: 208, text: "private", size: 11, color: A },
        { x: 258, y: 208, text: "private", size: 11, color: B, align: "right" },
      ],
      notes:
        "Because every access goes through the process's own page table, a process cannot even name memory that its table does not map: that is isolation. " +
        "Mapping the same frame into two tables gives sharing: read-only code of shared libraries, shared-memory segments, and memory-mapped files. " +
        "Copy-on-write: fork() copies the parent's page tables, not its memory, marking the pages read-only in both. The first write to a page causes a protection fault; the kernel copies just that page and makes it writable. Most pages are never written before exec(), so they are never copied.",
      sources: [OSTEP(23, "Complete Virtual Memory Systems"), OSTEP(5, "Interlude: Process API")],
    },
    // 12 --------------------------------------------------------------------------------------
    {
      layout: "split",
      kicker: "between processes",
      title: "a context switch swaps the whole table by changing cr3",
      body: [
        "Writing CR3 points the MMU at the next process's PML4.",
        "The TLB still holds the old process's translations.",
        "Flush them, or tag each entry with a PCID so both sets can stay.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.tile(g, 30, 110, 40, 16, look.paper, { d: 3, on: true });
        art.column(g, 120, 40, 40, 5, 11, art.shade(A, 0.4), { d: 3 });
        art.column(g, 120, 140, 40, 5, 11, (i) => (i === 0 ? B : art.shade(B, 0.4)), { d: 3, onAt: (i) => i === 0 });
        art.arrow(g, 74, 112, 116, 70, art.shade(A, 0.5), { w: 1, head: 4, dash: 3, lit: false });
        art.arrow(g, 74, 122, 116, 160, B, { w: 2, head: 5 });
        // tlb with tagged entries
        art.column(g, 212, 80, 50, 8, 9, (i) => (i % 3 === 0 ? A : B), { d: 2, gap: 2 });
      },
      labels: [
        { x: 50, y: 132, text: "cr3", align: "center", mono: true, size: 12, color: "paper" },
        { x: 140, y: 22, text: "a's pml4", align: "center", mono: true, size: 11, color: A },
        { x: 140, y: 206, text: "b's pml4", align: "center", mono: true, size: 11, color: B },
        { x: 237, y: 62, text: "tlb + pcid", align: "center", mono: true, size: 11, color: "paper" },
      ],
      notes:
        "On a context switch the kernel loads CR3 with the physical address of the next process's PML4. From the next access on, translation uses the new process's tables. " +
        "TLB entries cached from the previous process would translate the new process's addresses wrongly. Without tags, loading CR3 invalidates the non-global TLB entries; the new process then starts with misses. " +
        "With PCIDs enabled (CR4.PCIDE), CR3 also carries a 12-bit process-context identifier and TLB entries are tagged with it, so a switch can keep both processes' entries. Kernel mappings that are the same in every process can be marked global (G bit) so they survive switches. Other architectures call the tag an ASID.",
      sources: [SDM, OSTEP(19, "Paging: Faster Translations (TLBs)")],
    },
    // 13 --------------------------------------------------------------------------------------
    {
      layout: "text",
      kicker: "recap",
      title: "the whole idea in five lines",
      body: [
        "A program's addresses are virtual. The MMU translates each one, per process.",
        "Address = page number + 12-bit offset. Only the page number changes.",
        "x86-64 walks four 512-entry tables (9 + 9 + 9 + 9 bits), starting at CR3.",
        "The TLB caches translations, so most accesses skip the walk.",
        "Present = 0 traps to the kernel (a page fault), which loads the page and retries.",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.actor(g, 440, 232, 14, A, { mood: "happy", look: [-0.5, -0.3] });
        art.actor(g, 410, 240, 9, B, { mood: "happy", look: [0.5, -0.4] });
      },
      notes: "Say each line out loud without looking. If one won't come, go back to its slide: 1 → slides 2-4, 2 → 3, 3 → 5-7, 4 → 8, 5 → 10.",
    },
    // 14 --------------------------------------------------------------------------------------
    {
      layout: "text",
      kicker: "check yourself",
      title: "answer these, then check the notes",
      body: [
        "With 2 MiB pages, how many offset bits are there, and how many levels does the walk need?",
        "Translate 0x0000400123 to indexes: PML4, PDPT, PD, PT, offset.",
        "Why does fork() not copy the parent's memory right away?",
        "A program reads one byte from each 4 KiB page of a 1 GiB array. Why is that slow?",
        "What breaks if the kernel switches CR3 but keeps old untagged TLB entries?",
      ],
      art(g, ctx) {
        const { art, look } = ctx;
        art.actor(g, 446, 232, 14, OS, { mood: "determined", look: [-0.6, -0.2] });
      },
      notes:
        "1. 2 MiB = 2^21, so 21 offset bits; the PD entry maps the page directly (PS bit set), so the walk is 3 levels: PML4, PDPT, PD.\n" +
        "2. 0x400123 = 0b 000000000 000000000 000000010 000000000 000100100011: PML4 0, PDPT 0, PD 2, PT 0, offset 0x123.\n" +
        "3. Copy-on-write: page tables are copied and pages marked read-only; only pages written later are copied, and after exec() most never are.\n" +
        "4. Each access touches a different page: 262,144 pages (1 GiB / 4 KiB), far more than the TLB holds, so nearly every access misses and walks the tables (and also misses in the data caches).\n" +
        "5. The new process's addresses would hit entries that translate to the old process's frames: it would read and write another process's memory. Hence the flush, or PCID tags.",
    },
  ],
};
