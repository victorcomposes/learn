function assertEqual(actual, expected, what) {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

// RFC 7636 Appendix B: the 32 random octets, the verifier they encode to, and its S256 challenge.
const RFC_OCTETS = new Uint8Array([
  116, 24, 223, 180, 151, 153, 224, 37, 79, 250, 96, 125, 216, 173,
  187, 186, 22, 212, 37, 77, 105, 214, 191, 240, 91, 88, 5, 88, 83,
  132, 141, 121,
]);
const RFC_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const RFC_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

export const tests = [
  {
    name: 'base64url encodes the RFC 7636 octets to the RFC verifier',
    run: async (m) => {
      assertEqual(m.base64url(RFC_OCTETS), RFC_VERIFIER, 'base64url(Appendix B octets)');
    },
  },
  {
    name: 'base64url uses - and _ and drops = padding',
    run: async (m) => {
      // Standard base64 of these bytes is "+/8=".
      assertEqual(m.base64url(new Uint8Array([251, 255])), '-_8', 'base64url([251, 255])');
      // Standard base64 of this byte is "/w==".
      assertEqual(m.base64url(new Uint8Array([255])), '_w', 'base64url([255])');
    },
  },
  {
    name: 'challengeFromVerifier matches the RFC 7636 S256 challenge',
    run: async (m) => {
      const challenge = await m.challengeFromVerifier(RFC_VERIFIER);
      assertEqual(challenge, RFC_CHALLENGE, 'challengeFromVerifier(RFC verifier)');
    },
  },
  {
    name: 'The challenge is 43 characters with no padding',
    run: async (m) => {
      const challenge = await m.challengeFromVerifier('a'.repeat(128));
      assertEqual(challenge.length, 43, 'challenge length for a SHA-256 digest');
      assertEqual(/^[A-Za-z0-9_-]+$/.test(challenge), true, `challenge uses only the base64url alphabet (${challenge})`);
    },
  },
  {
    name: 'verify accepts the real verifier',
    run: async (m) => {
      assertEqual(await m.verify(RFC_VERIFIER, RFC_CHALLENGE), true, 'verify(RFC verifier, RFC challenge)');
    },
  },
  {
    name: 'verify rejects a guessed verifier',
    run: async (m) => {
      const guess = RFC_VERIFIER.slice(0, -1) + 'Y';
      assertEqual(await m.verify(guess, RFC_CHALLENGE), false, 'verify(guess with one changed character, RFC challenge)');
    },
  },
  {
    name: 'verify rejects the challenge sent back as the verifier (no plain comparison)',
    run: async (m) => {
      assertEqual(await m.verify(RFC_CHALLENGE, RFC_CHALLENGE), false, 'verify(challenge, challenge)');
    },
  },
];
