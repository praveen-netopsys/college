// Root startup entry point for Node.js hosting panels (cPanel / Plesk / Passenger)
const fs = require('fs');
const path = require('path');

const serverEnvPath = path.join(__dirname, 'server', '.env');
if (fs.existsSync(serverEnvPath)) {
  require(path.join(__dirname, 'server', 'node_modules', 'dotenv')).config({
    path: serverEnvPath,
  });
}

const compiledServer = path.join(__dirname, 'server', 'dist', 'server.js');
if (!fs.existsSync(compiledServer)) {
  console.error(
    'Compiled server not found at server/dist/server.js. Run "npm run install:all && npm run build" first.'
  );
  process.exit(1);
}

require(compiledServer);
