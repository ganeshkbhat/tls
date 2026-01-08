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

        // Handling the conversation loop within the secure connection
        socket.on('data', (data) => {
            const message = data.toString();
            console.log(`[Server] Received: ${message}`);

            if (message === 'CLIENT_FINAL_BYE') {
                console.log('[Server] Client sent final bye. Closing local socket.');
                socket.end(); 
            } else {
                // Respond to keep the interaction alive
                socket.write(`SERVER_REPLY: I received your message: "${message}"`);
            }
        });
    },
    onUnauthorizedConnection: (socket, error) => {
        console.warn(`[Server] Unauthorized connection attempt: ${error}`);
    },
    onError: (err) => {
        console.error(`[Server] Error: ${err.message}`);
    },
    onClose: () => {
        console.log('[Server] Server shut down.');
    }
};

runTLSServer(TLSServerConfig, TLSServerCallbacks);