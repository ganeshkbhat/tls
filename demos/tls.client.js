const tls = require('tls');
const fs = require('fs');
const path = require('path');
const {
    runTLSClient
} = require("../index")

/**
 * Configuration for the TLS Client
 */
const TLSClientConfig = {
    host: '127.0.0.1',
    port: 8000,
    // Client Identity
    key: fs.readFileSync(path.join(process.cwd(), 'certs/client.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/client.crt')),
    // // Trust Store (to verify server)
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt'))
};

/**
 * User-provided lifecycle callbacks for the client
 */
const TLSClientCallbacks = {
    onConnect: (socket) => {
        console.log(`[Client] Connected securely to ${TLSClientConfig.host}:${TLSClientConfig.port}`);
        console.log(`[Client] Cipher: ${socket.getCipher().name} ${socket.getCipher().version}`);
        
        // Send initial heartbeat or message
        socket.write('Hello from the TLS Client!');
    },
    onData: (data) => {
        console.log(`[Client] Received from server: ${data.toString()}`);
    },
    onError: (error) => {
        console.error(`[Client] Connection error: ${error.message}`);
    },
    onEnd: () => {
        console.log('[Client] Server terminated the connection.');
    },
    onClose: (hadError) => {
        console.log(`[Client] Connection closed. (Error: ${hadError})`);
    }
};

// Execute the client
// Run the implementation
let client = runTLSClient(TLSClientConfig, TLSClientCallbacks);