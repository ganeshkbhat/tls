const tls = require('tls');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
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

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let messageCount = 0;
const MAX_MESSAGES = 4;

/**
 * User-provided lifecycle callbacks for the client
 */
const TLSClientCallbacks = {
    onConnect: (socket) => {
        console.log(`[Client] Handshake successful with ${TLSClientConfig.host}`);
        // Initial trigger to start the conversation
        socket.write('CLIENT_START');
    },
    onUnauthorized: (error) => {
        console.error(`[Client] Mutual TLS Authentication failed: ${error}`);
    },
    onData: (data) => {
        console.log(`[Client] Server says: ${data}`);
        
        if (messageCount < MAX_MESSAGES) {
            rl.question(`[Client] Enter response (${messageCount + 1}/${MAX_MESSAGES}): `, (answer) => {
                client.write(answer);
                messageCount++;
            });
        } else {
            console.log('[Client] Max turns reached. Sending final message and closing.');
            client.write('CLIENT_FINAL_BYE');
            client.end(); // Initiates FIN packet
            rl.close();
        }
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
        process.exit(0);
    }
};

// Start the client with the full suite of callbacks
let client = runTLSClient(TLSClientConfig, TLSClientCallbacks);