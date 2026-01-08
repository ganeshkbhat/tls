const tls = require('tls');
const fs = require('fs');
const path = require('path');
const { runTLSClient } = require("../index");

/**
 * Configuration for the TLS Client
 */
const TLSClientConfig = {
    host: '127.0.0.1',
    port: 8000,
    key: fs.readFileSync(path.join(process.cwd(), 'certs/client.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/client.crt')),
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt'))
};

/**
 * User-provided lifecycle callbacks for the client
 * Every available event in index.js is handled here.
 */
const TLSClientCallbacks = {
    onConnect: (socket) => {
        console.log(`[Client] Handshake successful with ${TLSClientConfig.host}`);
        socket.write('CLIENT_INIT_OK');
    },
    onUnauthorized: (error) => {
        console.error(`[Client] Mutual TLS Authentication failed: ${error}`);
    },
    onData: (data) => {
        console.log(`[Client] Message from server: ${data}`);
        // Note: Logic here assumes the client should respond or log receipt
    },
    onError: (error) => {
        console.error(`[Client] Network error: ${error.message}`);
    },
    onTimeout: () => {
        console.warn('[Client] Connection timed out.');
    },
    onEnd: () => {
        console.log('[Client] Server sent FIN packet.');
    },
    onClose: (hadError) => {
        console.log(`[Client] Socket closed. Transmission error: ${hadError}`);
    }
};

// Start the client with the full suite of callbacks
let client = runTLSClient(TLSClientConfig, TLSClientCallbacks);

// Optional: You can also interact with the returned socket directly
client.on('timeout', () => {
    TLSClientCallbacks.onTimeout();
});