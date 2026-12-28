// El motor de óleo se cuelga de `window`, que en un obrero no existe. Va importado antes que él.
globalThis.window ??= globalThis;
