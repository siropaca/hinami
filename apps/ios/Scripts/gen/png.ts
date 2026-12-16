/**
 * A PNG writer for 8-bit gray images, with Node's own zlib. Nothing in the file depends on the
 * time or the machine, so the same pixels always make the same bytes.
 */
import { crc32, deflateSync } from 'node:zlib'

/**
 * One chunk of a PNG.
 * @param type - The four letters of its type.
 * @param data - Its data.
 * @returns The chunk with its length and checksum.
 */
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length)
  const view = new DataView(out.buffer)
  view.setUint32(0, data.length)
  out.set(new TextEncoder().encode(type), 4)
  out.set(data, 8)
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

/**
 * Encodes an opaque 8-bit gray image, marked as sRGB.
 * @param width - Width in pixels.
 * @param height - Height in pixels.
 * @param pixels - One byte per pixel, row by row.
 * @returns The PNG file.
 */
export function grayPng(
  width: number,
  height: number,
  pixels: Uint8Array,
): Uint8Array {
  if (pixels.length !== width * height)
    throw new Error('pixels do not fill the image')
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  header[8] = 8 // bit depth
  header[9] = 0 // gray
  // Compression, filter and interlace methods are all 0.
  const rows = new Uint8Array((width + 1) * height)
  for (let y = 0; y < height; y++) {
    // Filter type 0 (none) on every row.
    rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1)
  }
  const signature = Uint8Array.of(
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
  )
  const parts = [
    signature,
    chunk('IHDR', header),
    // sRGB, perceptual: the gray is the gray of the SVG filter, which works in sRGB.
    chunk('sRGB', Uint8Array.of(0)),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array(0)),
  ]
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
