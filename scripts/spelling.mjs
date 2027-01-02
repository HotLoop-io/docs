// The spelling Eric's Language Guide sets for the product name: NET stays capitalized in prose, EmberNET.
// Only the bare word changes. A host (embernet.ai), an org or package path (Embernet-ai/flux-core), a file name or
// a longer identifier (EmberNETEndpoint) is left as written, and the sync masks code before it runs this.
export const EMBERNET_SPELLING = [/(?<![\w./-])EmberNe[tT](?![\w-]|\.\w|\/)/g, 'EmberNET'];

export function spellEmberNET(text) {
  return text.replace(EMBERNET_SPELLING[0], EMBERNET_SPELLING[1]);
}
