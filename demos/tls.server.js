const { runTLSServer } = require("../index");
const fs = require('fs');
const path = require('path');

const TLSServerConfig = {
    host: '127.0.0.1',
    port: 8000,
    key: fs.readFileSync(path.join(process.cwd(), 'certs/server.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/server.crt')),
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt')),
    requestCert: true,
    rejectUnauthorized: true
};

const TLSServerCallbacks = {
    onListening: () => {
        console.log(`[Server] Listening on ${TLSServerConfig.host}:${TLSServerConfig.port}`);
    },
    onRawConnection: (rawSocket) => {
        console.log(`[TCP] Incoming raw connection from ${rawSocket.remoteAddress}`);
    },
    onSecureConnection: (socket) => {
        console.log('[TLS] Handshake complete. Secure channel established.');
        socket.write('WELCOME_TO_SECURE_SERVER');
        
        // Handle data per individual socket connection
        socket.on('data', (data) => {
            console.log(`[Server] Received: ${data}`);
        });
    },
    onUnauthorizedConnection: (socket, error) => {
        console.warn(`[Server] Unauthorized connection attempt blocked: ${error}`);
    },
    onError: (err) => {
        console.error(`[Server] Error: ${err.message}`);
    },
    onClose: () => {
        console.log('[Server] Server shut down.');
    }
};

runTLSServer(TLSServerConfig, TLSServerCallbacks);