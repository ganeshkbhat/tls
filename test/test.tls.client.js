const { expect } = require('chai');
const fs = require('fs');
const path = require('path');
const { runTLSServer, runTLSClient } = require('../index');

// Path setup for certificates
const certsPath = path.join(process.cwd(), 'certs');
const baseConfig = {
    host: '127.0.0.1',
    port: 8002,
    key: fs.readFileSync(path.join(certsPath, 'server.key')),
    cert: fs.readFileSync(path.join(certsPath, 'server.crt')),
    ca: fs.readFileSync(path.join(certsPath, 'ca.crt')),
};

describe('TLS Lifecycle with safeDone', function () {
    let server;
    let client;

    // Standardized cleanup for every test
    afterEach((done) => {
        let isCleanupDone = false;
        const finish = () => {
            if (!isCleanupDone) {
                isCleanupDone = true;
                done();
            }
        };

        if (client) {
            client.removeAllListeners();
            client.destroy();
        }

        if (server && server.listening) {
            server.removeAllListeners();
            server.close(() => finish());
        } else {
            finish();
        }
    });

    it('should trigger onConnect and exchange data securely', function (done) {
        let isDoneCalled = false;
        const safeDone = (err) => {
            if (!isDoneCalled) {
                isDoneCalled = true;
                done(err);
            }
        };

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient(baseConfig, clientCallbacks);
            },
            onConnection: (socket) => {
                socket.write('SERVER_READY');
            },
            onError: (err) => safeDone(err),
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: (socket) => {
                expect(socket.authorized).to.be.true;
            },
            onData: (data) => {
                if (data.toString() === 'SERVER_READY') {
                    safeDone();
                }
            },
            onError: (err) => safeDone(err),
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer({ ...baseConfig, requestCert: true, rejectUnauthorized: true }, serverCallbacks);
    });

    it('should trigger onError when server rejects unauthorized client', function (done) {
        let isDoneCalled = false;
        const safeDone = (err) => {
            if (!isDoneCalled) {
                isDoneCalled = true;
                done(err);
            }
        };

        const serverConfig = { ...baseConfig, requestCert: true, rejectUnauthorized: true };
        // Client missing cert/key to force an auth error
        const badClientConfig = { host: '127.0.0.1', port: 8002, ca: baseConfig.ca };

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient(badClientConfig, clientCallbacks);
            },
            onConnection: () => {},
            onError: () => {}, // Server will emit tlsClientError usually
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: () => {},
            onData: () => {},
            onError: (err) => {
                // Verify that an error occurred during handshake
                expect(err).to.exist;
                safeDone();
            },
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer(serverConfig, serverCallbacks);
    });

    it('should handle server-side graceful shutdown via onClose', function (done) {
        let isDoneCalled = false;
        const safeDone = (err) => {
            if (!isDoneCalled) {
                isDoneCalled = true;
                done(err);
            }
        };

        const serverCallbacks = {
            onListening: () => {
                server.close();
            },
            onConnection: () => {},
            onError: (err) => safeDone(err),
            onClose: () => {
                safeDone();
            }
        };

        server = runTLSServer(baseConfig, serverCallbacks);
    });
});
