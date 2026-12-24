/** Zero-dependency tar & zip archive entry-name readers for Node.js. */
export declare function listTarEntriesFromBuffer(raw: Uint8Array): string[];
export declare function listTarEntries(filePath: string): string[];
export declare function listZipEntriesFromBuffer(raw: Uint8Array): string[];
export declare function listZipEntries(filePath: string): string[];
