// Lógica de Segurança (Server-Only): Assinatura assimétrica Ed25519 de credenciais
// REGRA ZERO TRUST: Importar EXCLUSIVAMENTE em Server Actions / Route Handlers.
import nacl from 'tweetnacl';
import {
  canonicalizeCredentialPayload,
  hexToUint8Array,
  uint8ArrayToHex,
  type CredentialPayload,
  type SignedCredential,
} from './ed25519';

// Chave privada institucional de fallback em dev (64 bytes hex = 32 seed + 32 pub)
// Em produção, configurar ED25519_SECRET_KEY_HEX nas variáveis privadas do servidor
const DEFAULT_SECRET_KEY_HEX =
  '7d59b20b2d69cf327c52086e4f3a0972c21966ec01004a0815eb079c6d4baee1' +
  '9e62f551c91c3d9a0d8c06eb7bf7f8d672957b77e2ff4099cf96b4dc4fb36f56';

/**
 * Assina os dados da credencial virtual exclusivamente no servidor com a chave privada institucional.
 */
export function signCredential(payload: CredentialPayload): SignedCredential {
  const secretKeyHex = process.env.ED25519_SECRET_KEY_HEX || DEFAULT_SECRET_KEY_HEX;
  const secretKey = hexToUint8Array(secretKeyHex);
  const messageBytes = canonicalizeCredentialPayload(payload);
  const signatureBytes = nacl.sign.detached(messageBytes, secretKey);

  return {
    payload,
    signature: uint8ArrayToHex(signatureBytes),
  };
}
