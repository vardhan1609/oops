"use strict";
/** Zero-dependency tar & zip archive entry-name readers for Node.js. */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTarEntriesFromBuffer = listTarEntriesFromBuffer;
exports.listTarEntries = listTarEntries;
exports.listZipEntriesFromBuffer = listZipEntriesFromBuffer;
exports.listZipEntries = listZipEntries;
const node_fs_1 = __importDefault(require("node:fs"));
const node_zlib_1 = __importDefault(require("node:zlib"));
function readNullTerminatedAscii(buf, start, len) {
    const slice = buf.subarray(start, start + len);
    const zeroIdx = slice.indexOf(0);
    return slice.subarray(0, zeroIdx === -1 ? slice.length : zeroIdx).toString("utf8");
}
function parseOctal(buf, start, len) {
    const str = readNullTerminatedAscii(buf, start, len).trim();
    if (!str)
        return 0;
    return Number.parseInt(str, 8) || 0;
}
function listTarEntriesFromBuffer(raw) {
    let buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
    // Detect gzip magic bytes (1f 8b) and decompress transparently
    if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
        buf = node_zlib_1.default.gunzipSync(buf);
    }
    const names = [];
    let offset = 0;
    while (offset + 512 <= buf.length) {
        const header = buf.subarray(offset, offset + 512);
        let allZero = true;
        for (let i = 0; i < 512; i++) {
            if (header[i] !== 0) {
                allZero = false;
                break;
            }
        }
        if (allZero)
            break;
        const name = readNullTerminatedAscii(header, 0, 100);
        const prefix = readNullTerminatedAscii(header, 345, 155);
        const size = parseOctal(header, 124, 12);
        const typeFlag = String.fromCharCode(header[156] ?? 0);
        const fullName = prefix ? `${prefix}/${name}` : name;
        // Skip PAX extended header metadata records ('x', 'g')
        if (fullName && typeFlag !== "x" && typeFlag !== "g") {
            names.push(fullName);
        }
        const blocks = Math.ceil(size / 512);
        offset += 512 + blocks * 512;
    }
    return names;
}
function listTarEntries(filePath) {
    const buf = node_fs_1.default.readFileSync(filePath);
    return listTarEntriesFromBuffer(buf);
}
function listZipEntriesFromBuffer(raw) {
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
    // Locate End of Central Directory record (signature 0x06054b50)
    const minOffset = Math.max(0, buf.length - 65557);
    let eocdOffset = -1;
    for (let i = buf.length - 22; i >= minOffset; i--) {
        if (buf.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }
    if (eocdOffset === -1) {
        throw new Error("Invalid zip archive: missing EOCD record");
    }
    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    const cdOffset = buf.readUInt32LE(eocdOffset + 16);
    const names = [];
    let cursor = cdOffset;
    for (let n = 0; n < totalEntries && cursor + 46 <= buf.length; n++) {
        if (buf.readUInt32LE(cursor) !== 0x02014b50)
            break;
        const flags = buf.readUInt16LE(cursor + 8);
        const nameLen = buf.readUInt16LE(cursor + 28);
        const extraLen = buf.readUInt16LE(cursor + 30);
        const commentLen = buf.readUInt16LE(cursor + 32);
        const nameStart = cursor + 46;
        const encoding = (flags & 0x0800) !== 0 ? "utf8" : "latin1";
        names.push(buf.subarray(nameStart, nameStart + nameLen).toString(encoding));
        cursor = nameStart + nameLen + extraLen + commentLen;
    }
    return names;
}
function listZipEntries(filePath) {
    const buf = node_fs_1.default.readFileSync(filePath);
    return listZipEntriesFromBuffer(buf);
}
//# sourceMappingURL=archive.js.map