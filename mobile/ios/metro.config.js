const { getDefaultConfig } = require("expo/metro-config")
const config = getDefaultConfig(__dirname)
if (!config.resolver.assetExts.includes("wasm")) config.resolver.assetExts.push("wasm")
const prior = config.server.enhanceMiddleware
config.server.enhanceMiddleware = (middleware, server) => {
  const handle = prior ? prior(middleware, server) : middleware
  return (req, res, next) => {
    res.setHeader("Cross-Origin-Embedder-Policy", "credentialless")
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin")
    return handle(req, res, next)
  }
}
module.exports = config
