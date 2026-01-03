const tls = require('tls');
const fs = require('fs');
const path = require('path');
const { runTLSServer } = require("../index")
/**
 * Configuration for the mTLS Server
 */
const TLSServerConfig = {
    host: '127.0.0.1',
    port: 8000,
    // Server Identity
    key: fs.readFileSync(path.join(process.cwd(), 'certs/server.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/server.crt')),
    // // Trust Store (to verify clients)
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt')),
    requestCert: true,
    rejectUnauthorized: false
};

/**
 * User-provided lifecycle callbacks
 */
const TLSServerCallbacks = {
    onListening: () => {
        console.log(`[Server] Secure TLS Server started on ${TLSServerConfig.host}:${TLSServerConfig.port}`);
    },
    onConnection: (socket) => {
        const cert = socket.getPeerCertificate();
        console.log(`[Server] Peer verified. Common Name: ${cert.subject.CN}`);

        socket.setEncoding('utf8');
        socket.write(`Welcome ${cert.subject.CN}. The connection is end-to-end encrypted.\n`);

        socket.on('data', (data) => {
            console.log(`[Server] Received data: ${data.trim()}`);
            socket.write(`Server received: ${data}`);
        });

        socket.on('error', (err) => {
            console.error(`[Server] Socket error: ${err.message}`);
        });

        socket.on('close', () => {
            console.log('[Server] Client disconnected.');
        });
    },
    onError: (error) => {
        console.error(`[Server] Critical Error: ${error.message}`);
    },
    onClose: () => {
        console.log('[Server] Server shut down.');
    }
};

// Run the implementation
runTLSServer(TLSServerConfig, TLSServerCallbacks);
