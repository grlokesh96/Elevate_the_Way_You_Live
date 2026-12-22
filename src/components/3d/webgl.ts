let capabilities: { textureSize: number; software: boolean } | undefined;

// Probe once and immediately release the temporary context. Three requires WebGL2.
export function graphicsCapabilities() {
  if (capabilities) return capabilities;
  if (typeof document === "undefined") return null;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return null;
    try {
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = gl.getParameter(
        debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
      );
      capabilities = {
        textureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        software: /swiftshader|llvmpipe|software|lavapipe/i.test(renderer),
      };
      return capabilities;
    } finally {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    return null;
  }
}
export function detectWebGL() {
  return Boolean(graphicsCapabilities());
}
