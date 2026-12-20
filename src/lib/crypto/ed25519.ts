// Lógica de Segurança (Client-Safe): Verificação matemática offline Ed25519
// REGRA ZERO TRUST: Este módulo NUNCA deve conter chaves privadas, pois é importado no bundle do PWA.
import nacl from 'tweetnacl';

// Chave pública institucional (32 bytes hex) — distribuída com segurança para validação offline no PWA
export const INSTITUTIONAL_ED25519_PUBLIC_KEY_HEX =
  process.env.NEXT_PUBLIC_ED25519_PUBLIC_KEY_HEX ||
  '9e62f551c91c3d9a0d8c06eb7bf7f8d672957b77e2ff4099cf96b4dc4fb36f56';

export function hexToUint8Array(hex: string): Uint8Array {
  const cleanHex = hex.trim();
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleanHex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function uint8ArrayToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface CredentialPayload {
  reg_id: string;
  event_id: string;
  name: string;
  cpf_masked: string;
  ts: number;
}

export interface SignedCredential {
  payload: CredentialPayload;
  signature: string; // Hex representation of 64-byte Ed25519 signature
}

export function canonicalizeCredentialPayload(payload: CredentialPayload): Uint8Array {
  const canonicalMessage = JSON.stringify({
    reg_id: payload.reg_id,
    event_id: payload.event_id,
    name: payload.name,
    cpf_masked: payload.cpf_masked,
    ts: payload.ts,
  });
  return new TextEncoder().encode(canonicalMessage);
}

/**
 * Validação puramente matemática e ultrarrápida (<5ms) no navegador/PWA sem conexão de internet
 */
export function verifyCredential(
  signedCred: SignedCredential,
  publicKeyHex = INSTITUTIONAL_ED25519_PUBLIC_KEY_HEX
): { valid: boolean; payload?: CredentialPayload; reason?: string } {
  try {
    const { payload, signature } = signedCred;
    if (!payload || !signature) {
      return { valid: false, reason: 'Formato de credencial incompleto.' };
    }

    const messageBytes = canonicalizeCredentialPayload(payload);
    const signatureBytes = hexToUint8Array(signature);
    const publicKeyBytes = hexToUint8Array(publicKeyHex);

    const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
    if (!isValid) {
      return { valid: false, reason: 'Assinatura digital inválida ou falsificada.' };
    }

    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'Falha na verificação criptográfica.' };
  }
}
