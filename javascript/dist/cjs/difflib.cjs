"use strict";
/**
 * Faithful TypeScript port of CPython's `difflib.SequenceMatcher` and `get_close_matches`
 * for 1:1 fuzzy-matching score parity with Python.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SequenceMatcher = void 0;
exports.getCloseMatches = getCloseMatches;
function calculateRatio(matches, length) {
    return length ? (2.0 * matches) / length : 1.0;
}
class SequenceMatcher {
    a = "";
    b = "";
    b2j = new Map();
    matchingBlocks = null;
    fullbcount = null;
    constructor(a = "", b = "") {
        this.setSeqs(a, b);
    }
    setSeqs(a, b) {
        this.setSeq1(a);
        this.setSeq2(b);
    }
    setSeq1(a) {
        if (a === this.a)
            return;
        this.a = a;
        this.matchingBlocks = null;
    }
    setSeq2(b) {
        if (b === this.b)
            return;
        this.b = b;
        this.matchingBlocks = null;
        this.fullbcount = null;
        this.chainB();
    }
    chainB() {
        const b2j = new Map();
        const n = this.b.length;
        for (let i = 0; i < n; i++) {
            const elt = this.b[i];
            let indices = b2j.get(elt);
            if (!indices) {
                indices = [];
                b2j.set(elt, indices);
            }
            indices.push(i);
        }
        const popular = new Set();
        if (n >= 200) {
            const ntest = Math.floor(n / 100) + 1;
            for (const [elt, idxs] of b2j.entries()) {
                if (idxs.length > ntest) {
                    popular.add(elt);
                }
            }
        }
        for (const elt of popular) {
            b2j.delete(elt);
        }
        this.b2j = b2j;
    }
    findLongestMatch(alo = 0, ahi = this.a.length, blo = 0, bhi = this.b.length) {
        let besti = alo;
        let bestj = blo;
        let bestsize = 0;
        let j2len = new Map();
        for (let i = alo; i < ahi; i++) {
            const newj2len = new Map();
            const indices = this.b2j.get(this.a[i]) ?? [];
            for (const j of indices) {
                if (j < blo)
                    continue;
                if (j >= bhi)
                    break;
                const k = (j2len.get(j - 1) ?? 0) + 1;
                newj2len.set(j, k);
                if (k > bestsize) {
                    besti = i - k + 1;
                    bestj = j - k + 1;
                    bestsize = k;
                }
            }
            j2len = newj2len;
        }
        while (besti > alo &&
            bestj > blo &&
            this.a[besti - 1] === this.b[bestj - 1]) {
            besti--;
            bestj--;
            bestsize++;
        }
        while (besti + bestsize < ahi &&
            bestj + bestsize < bhi &&
            this.a[besti + bestsize] === this.b[bestj + bestsize]) {
            bestsize++;
        }
        return { a: besti, b: bestj, size: bestsize };
    }
    getMatchingBlocks() {
        if (this.matchingBlocks !== null) {
            return this.matchingBlocks;
        }
        const la = this.a.length;
        const lb = this.b.length;
        const queue = [[0, la, 0, lb]];
        const matchingBlocks = [];
        while (queue.length > 0) {
            const [alo, ahi, blo, bhi] = queue.pop();
            const x = this.findLongestMatch(alo, ahi, blo, bhi);
            if (x.size) {
                matchingBlocks.push(x);
                if (alo < x.a && blo < x.b) {
                    queue.push([alo, x.a, blo, x.b]);
                }
                if (x.a + x.size < ahi && x.b + x.size < bhi) {
                    queue.push([x.a + x.size, ahi, x.b + x.size, bhi]);
                }
            }
        }
        matchingBlocks.sort((m1, m2) => m1.a - m2.a || m1.b - m2.b || m1.size - m2.size);
        let i1 = 0;
        let j1 = 0;
        let k1 = 0;
        const nonAdjacent = [];
        for (const { a: i2, b: j2, size: k2 } of matchingBlocks) {
            if (i1 + k1 === i2 && j1 + k1 === j2) {
                k1 += k2;
            }
            else {
                if (k1) {
                    nonAdjacent.push({ a: i1, b: j1, size: k1 });
                }
                i1 = i2;
                j1 = j2;
                k1 = k2;
            }
        }
        if (k1) {
            nonAdjacent.push({ a: i1, b: j1, size: k1 });
        }
        nonAdjacent.push({ a: la, b: lb, size: 0 });
        this.matchingBlocks = nonAdjacent;
        return nonAdjacent;
    }
    ratio() {
        const matches = this.getMatchingBlocks().reduce((acc, blk) => acc + blk.size, 0);
        return calculateRatio(matches, this.a.length + this.b.length);
    }
    quickRatio() {
        if (this.fullbcount === null) {
            this.fullbcount = new Map();
            for (const ch of this.b) {
                this.fullbcount.set(ch, (this.fullbcount.get(ch) ?? 0) + 1);
            }
        }
        const avail = new Map();
        let matches = 0;
        for (const ch of this.a) {
            const numb = avail.has(ch) ? avail.get(ch) : (this.fullbcount.get(ch) ?? 0);
            avail.set(ch, numb - 1);
            if (numb > 0)
                matches++;
        }
        return calculateRatio(matches, this.a.length + this.b.length);
    }
    realQuickRatio() {
        return calculateRatio(Math.min(this.a.length, this.b.length), this.a.length + this.b.length);
    }
}
exports.SequenceMatcher = SequenceMatcher;
function getCloseMatches(word, possibilities, n = 3, cutoff = 0.6) {
    if (!(n > 0)) {
        throw new RangeError(`n must be > 0: ${n}`);
    }
    if (cutoff < 0.0 || cutoff > 1.0) {
        throw new RangeError(`cutoff must be in [0.0, 1.0]: ${cutoff}`);
    }
    const results = [];
    const s = new SequenceMatcher();
    s.setSeq2(word);
    let idx = 0;
    for (const x of possibilities) {
        s.setSeq1(x);
        if (s.realQuickRatio() >= cutoff &&
            s.quickRatio() >= cutoff &&
            s.ratio() >= cutoff) {
            results.push([s.ratio(), idx, x]);
        }
        idx++;
    }
    // Python heapq.nlargest sorts descending by score; on exact ties Python compares tuple strings descending
    results.sort((a, b) => {
        if (b[0] !== a[0])
            return b[0] - a[0];
        if (b[2] !== a[2])
            return b[2] > a[2] ? 1 : -1;
        return b[1] - a[1];
    });
    return results.slice(0, n).map((entry) => entry[2]);
}
//# sourceMappingURL=difflib.js.map