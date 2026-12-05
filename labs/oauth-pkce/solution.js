/**
 * Base64url-encode bytes as RFC 7636 defines it: the URL-safe alphabet
 * (`-` for `+`, `_` for `/`) with every trailing `=` removed.
 *
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function base64url(bytes) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Derive the S256 code challenge from a code verifier:
 * `BASE64URL(SHA256(ASCII(code_verifier)))`.
 *
 * @param {string} verifier
 * @returns {Promise<string>}
 */
export async function challengeFromVerifier(verifier) {
  // The verifier alphabet is ASCII, so UTF-8 encoding equals ASCII here.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

/**
 * The token endpoint check for method S256: transform the received verifier
 * and compare it with the challenge stored with the code.
 *
 * @param {string} verifier the `code_verifier` from the token request
 * @param {string} storedChallenge the `code_challenge` bound to the code
 * @returns {Promise<boolean>} true only when they match
 */
export async function verify(verifier, storedChallenge) {
  return (await challengeFromVerifier(verifier)) === storedChallenge;
}
