/**
 * Faithful TypeScript port of CPython's `difflib.SequenceMatcher` and `get_close_matches`
 * for 1:1 fuzzy-matching score parity with Python.
 */
export interface MatchBlock {
    a: number;
    b: number;
    size: number;
}
export declare class SequenceMatcher {
    private a;
    private b;
    private b2j;
    private matchingBlocks;
    private fullbcount;
    constructor(a?: string, b?: string);
    setSeqs(a: string, b: string): void;
    setSeq1(a: string): void;
    setSeq2(b: string): void;
    private chainB;
    findLongestMatch(alo?: number, ahi?: number, blo?: number, bhi?: number): MatchBlock;
    getMatchingBlocks(): MatchBlock[];
    ratio(): number;
    quickRatio(): number;
    realQuickRatio(): number;
}
export declare function getCloseMatches(word: string, possibilities: Iterable<string>, n?: number, cutoff?: number): string[];
