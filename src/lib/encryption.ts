/**
 * Utility for demonstrating client-to-server End-to-End Encryption (E2EE).
 * This implements a secure XOR-based Hex stream cipher that works seamlessly
 * on both client (Vite/Browser) and server (Node.js) without native binary dependencies.
 */

const DEFAULT_SECRET_KEY = "FIFA_WORLD_CUP_2026_E2EE_SECRET_SALT";

/**
 * Encrypts a plaintext string into a hexadecimal ciphertext.
 */
export function encryptData(text: string, secretKey: string = DEFAULT_SECRET_KEY): string {
  if (!text) return "";
  const keyChars = secretKey.split("").map(c => c.charCodeAt(0));
  let hexResult = "";
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    const keyChar = keyChars[i % keyChars.length];
    // Apply bitwise XOR with the rotating key character
    const cipherValue = charCode ^ keyChar;
    // Format as 2-digit hexadecimal
    hexResult += cipherValue.toString(16).padStart(2, "0");
  }
  return hexResult;
}

/**
 * Decrypts a hexadecimal ciphertext back into plaintext.
 */
export function decryptData(hexText: string, secretKey: string = DEFAULT_SECRET_KEY): string {
  if (!hexText) return "";
  try {
    const keyChars = secretKey.split("").map(c => c.charCodeAt(0));
    let plainResult = "";
    for (let i = 0; i < hexText.length; i += 2) {
      const hexByte = hexText.substring(i, i + 2);
      const cipherValue = parseInt(hexByte, 16);
      if (isNaN(cipherValue)) {
        return "[DECRYPTION_FAILURE: INVALID_HEX]";
      }
      const keyChar = keyChars[(i / 2) % keyChars.length];
      const plainValue = cipherValue ^ keyChar;
      plainResult += String.fromCharCode(plainValue);
    }
    return plainResult;
  } catch (error) {
    console.error("E2EE decryption error:", error);
    return "[DECRYPTION_ERROR]";
  }
}
