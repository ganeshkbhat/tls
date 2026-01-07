const tls = require('tls');
const fs = require('fs');
const path = require('path');
const { expect } = require('chai');

const { runTLSServer, runTLSClient } = require('../index');


// Import your server logic or define the config here
const TLSServerConfig = {
    host: '127.0.0.1',
    port: 8001, // Use a different port for testing
    key: fs.readFileSync(path.join(process.cwd(), 'certs/server.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/server.crt')),
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt')),
    requestCert: true,
    rejectUnauthorized: true
};

const TLSClientConfig = {
    key: fs.readFileSync(path.join(process.cwd(), 'certs/client.key')),
    cert: fs.readFileSync(path.join(process.cwd(), 'certs/client.crt')),
    ca: fs.readFileSync(path.join(process.cwd(), 'certs/ca.crt'))
};


describe('TLS Server Lifecycle Events', function () {
    let server;
    let clientSocket;

    // Helper to cleanup both server and client after every test
    afterEach((done) => {
        if (clientSocket && !clientSocket.destroyed) {
            clientSocket.destroy();
        }
        if (server && server.listening) {
            server.close(done);
        } else {
            done();
        }
    });

    it('should trigger "listening" when the server starts', function (done) {
        server = tls.createServer(TLSServerConfig);
        
        server.on('listening', () => {
            const address = server.address();
            expect(address.port).to.equal(TLSServerConfig.port);
            done();
        });

        server.listen(TLSServerConfig.port, TLSServerConfig.host);
    });

    it('should trigger "secureConnection" (Handshake) and close properly', function (done) {
        server = tls.createServer(TLSServerConfig, (socket) => {
            expect(socket.authorized).to.be.true;
            // Crucial: Destroy the server-side socket to allow test to continue
            socket.destroy();
            done();
        });

        server.listen(TLSServerConfig.port, TLSServerConfig.host, () => {
            clientSocket = tls.connect(TLSServerConfig.port, TLSServerConfig.host, TLSClientConfig);
        });
    });

    it('should receive data and then disconnect', function (done) {
        const testMessage = 'Test payload';

        server = tls.createServer(TLSServerConfig, (socket) => {
            socket.on('data', (data) => {
                expect(data.toString()).to.equal(testMessage);
                socket.destroy(); // Close server-side
                done();
            });
        });

        server.listen(TLSServerConfig.port, TLSServerConfig.host, () => {
            clientSocket = tls.connect(TLSServerConfig.port, TLSServerConfig.host, TLSClientConfig, () => {
                clientSocket.write(testMessage);
            });
        });
    });

    it('should handle "tlsClientError" for unauthorized clients', function (done) {
        server = tls.createServer(TLSServerConfig);
        
        server.on('tlsClientError', (err) => {
            expect(err).to.exist;
            done();
        });

        server.listen(TLSServerConfig.port, TLSServerConfig.host, () => {
            // Client with no certs
            clientSocket = tls.connect(TLSServerConfig.port, TLSServerConfig.host, { 
                rejectUnauthorized: false 
            });
        });
    });
});

// Shared configuration for certificates
const certsPath = path.join(process.cwd(), 'certs');
const baseConfig = {
    host: '127.0.0.1',
    port: 8001,
    key: fs.readFileSync(path.join(certsPath, 'server.key')),
    cert: fs.readFileSync(path.join(certsPath, 'server.crt')),
    ca: fs.readFileSync(path.join(certsPath, 'ca.crt')),
};

describe('TLS Lifecycle Integration Tests', function () {
    let server;
    let client;

    // Cleanup after each test to prevent port locking
    afterEach((done) => {
        if (client && !client.destroyed) {
            client.destroy();
        }
        if (server && server.listening) {
            server.close(done);
        } else {
            done();
        }
    });

    it('should execute onListening when server starts', function (done) {
        const callbacks = {
            onListening: () => {
                expect(server.listening).to.be.true;
                done();
            },
            onConnection: () => {},
            onError: (err) => done(err),
            onClose: () => {}
        };

        server = runTLSServer({ ...baseConfig, requestCert: true, rejectUnauthorized: true }, callbacks);
    });

    it('should execute onConnection after successful handshake', function (done) {
        const serverCallbacks = {
            onListening: () => {
                // Connect client once server is listening
                client = runTLSClient(baseConfig, clientCallbacks);
            },
            onConnection: (socket) => {
                expect(socket.authorized).to.be.true;
                socket.destroy(); // Prevent lock up
                done();
            },
            onError: (err) => done(err),
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: () => {},
            onData: () => {},
            onError: () => {},
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer({ ...baseConfig, requestCert: true, rejectUnauthorized: true }, serverCallbacks);
    });

    it('should transmit data through user-provided onData callback', function (done) {
        const testData = 'Hello Protocol';

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient(baseConfig, clientCallbacks);
            },
            onConnection: (socket) => {
                socket.write(testData);
            },
            onError: (err) => done(err),
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: () => {},
            onData: (data) => {
                expect(data.toString()).to.equal(testData);
                client.destroy(); // Prevent lock up
                done();
            },
            onError: (err) => done(err),
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer({ ...baseConfig, requestCert: true, rejectUnauthorized: true }, serverCallbacks);
    });

    it('should trigger client onError when server rejects unauthorized client', function (done) {
        // Server requires certs
        const serverConfig = { ...baseConfig, requestCert: true, rejectUnauthorized: true };
        
        // Client has NO valid certs/key provided in options
        const badClientConfig = { host: '127.0.0.1', port: 8001, ca: baseConfig.ca };

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient(badClientConfig, clientCallbacks);
            },
            onConnection: () => {},
            onError: () => {},
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: () => {},
            onData: () => {},
            onError: (err) => {
                expect(err).to.exist;
                done();
            },
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer(serverConfig, serverCallbacks);
    });
});

