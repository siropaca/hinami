const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// The gallery reads every stage's patterns from its stage.json (docs/stages/<n>/, and
// docs/records/stages/<n>/ once closed). Expo watches only the workspace's packages, so a
// pattern added to stage.json would not reach the gallery until the server restarts.
config.watchFolders = [
  ...config.watchFolders,
  path.resolve(__dirname, '../../docs'),
]

module.exports = config
