const { runTLSServer, runTLSClient } = require("../index");
const fs = require('fs');
const path = require('path');
const assert = require('assert');

describe('TLS Lifecycle Integration Tests', function () {
    // Increase timeout for handshakes and multiple data turns
    this.timeout(10000);

    let server;
    let client;

    const certPath = (file) => path.join(process.cwd(), 'certs', file);

    const TLSServerConfig = {
        host: '127.0.0.1',
        port: 8000,
        key: fs.readFileSync(certPath('server.key')),
        cert: fs.readFileSync(certPath('server.crt')),
        ca: fs.readFileSync(certPath('ca.crt')),
        requestCert: true,
        rejectUnauthorized: true
    };

    const TLSClientConfig = {
        host: '127.0.0.1',
        port: 8000,
        key: fs.readFileSync(certPath('client.key')),
        cert: fs.readFileSync(certPath('client.crt')),
        ca: fs.readFileSync(certPath('ca.crt'))
    };

    afterEach((done) => {
        if (client && !client.destroyed) client.destroy();
        if (server) {
            server.close(done);
        } else {
            done();
        }
    });

    it('should transmit data through user-provided onData callback and close after 4 turns', function (done) {
        let messageCount = 0;
        const MAX_MESSAGES = 4;
        const testMessages = [
            "Hello Server",
            "How are you?",
            "Testing TLS",
            "Final Message"
        ];

        // 1. Setup Server
        const TLSServerCallbacks = {
            onListening: () => {
                // Server is ready, now start the client
                client = runTLSClient(TLSClientConfig, TLSClientCallbacks);
            },
            onSecureConnection: (socket) => {
                socket.on('data', (data) => {
                    const msg = data.toString();
                    if (msg === 'CLIENT_FINAL_BYE') {
                        socket.end();
                    } else {
                        socket.write(`SERVER_ACK: ${msg}`);
                    }
                });
            },
            onError: (err) => done(err)
        };

        // 2. Setup Client
        const TLSClientCallbacks = {
            onConnect: (socket) => {
                socket.write(testMessages[messageCount]);
            },
            onData: (data) => {
                const response = data.toString();
                assert.ok(response.includes("SERVER_ACK"));
                
                messageCount++;

                if (messageCount < MAX_MESSAGES) {
                    // Send next automated message
                    client.write(testMessages[messageCount]);
                } else {
                    // Send final sign-off
                    client.write('CLIENT_FINAL_BYE');
                    client.end();
                }
            },
            onClose: (hadError) => {
                try {
                    assert.strictEqual(messageCount, MAX_MESSAGES, "Should have completed 4 message turns");
                    done(); // IMPORTANT: This tells Mocha the test is finished
                } catch (err) {
                    done(err);
                }
            },
            onError: (err) => done(err)
        };

        // 3. Start Execution
        server = runTLSServer(TLSServerConfig, TLSServerCallbacks);
    });
});