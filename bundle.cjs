const fs = require('node:fs');
require('esbuild').buildSync({
  entryPoints: ['valley.js'],
  outfile: 'valley.min.js',
  bundle: true,
  minify: true,
  banner: {js: '/*! Three.js\n' + fs.readFileSync('node_modules/three/LICENSE', 'utf8') + '\n*/'}
});
