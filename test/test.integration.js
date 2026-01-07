const { expect } = require('chai');
const fs = require('fs');
const path = require('path');
const { runTLSServer, runTLSClient } = require('../index');

describe('TLS Socket Lifecycle Integration', function () {
    let server;
    let client;
    const certsPath = path.join(process.cwd(), 'certs');
    const host = '127.0.0.1';
    const port = 8030;

    const serverCreds = {
        key: fs.readFileSync(path.join(certsPath, 'server.key')),
        cert: fs.readFileSync(path.join(certsPath, 'server.crt')),
        ca: fs.readFileSync(path.join(certsPath, 'ca.crt')),
    };

    const clientCreds = {
        key: fs.readFileSync(path.join(certsPath, 'client.key')),
        cert: fs.readFileSync(path.join(certsPath, 'client.crt')),
        ca: fs.readFileSync(path.join(certsPath, 'ca.crt')),
    };

    /**
     * Aggressive Cleanup
     * Removes all listeners to ensure background events (ECONNRESET) 
     * do not trigger a second done() call.
     */
    afterEach((done) => {
        let isFinished = false;
        const finish = () => {
            if (!isFinished) {
                isFinished = true;
                done();
            }
        };

        if (client) {
            client.removeAllListeners();
            client.on('error', () => {}); // Sink cleanup errors
            client.destroy();
            client = null;
        }

        if (server && server.listening) {
            server.removeAllListeners();
            server.on('error', () => {});
            server.close(() => finish());
        } else {
            finish();
        }
    });

    /**
     * Helper to ensure done() is only called once per it() block
     */
    const createSafeDone = (mochaDone) => {
        let called = false;
        return (err) => {
            if (!called) {
                called = true;
                mochaDone(err);
            }
        };
    };

    it('should trigger onConnect and exchange data securely', function (done) {
        const sd = createSafeDone(done);
        const testPayload = 'HELLO_TLS_SYNC';

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient({ ...clientCreds, host, port }, clientCallbacks);
            },
            onSecureConnection: (socket) => {
                socket.write(testPayload);
            },
            onRawConnection: () => {},
            onError: (err) => sd(err),
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: (socket) => {
                expect(socket.authorized).to.be.true;
            },
            onData: (data) => {
                try {
                    expect(data.toString()).to.equal(testPayload);
                    sd(); // Success point
                } catch (e) { sd(e); }
            },
            onUnauthorized: (err) => sd(new Error(err)),
            onError: (err) => sd(err),
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer({ ...serverCreds, host, port, requestCert: true, rejectUnauthorized: true }, serverCallbacks);
    });

    it('should execute onSecureConnection (server-side) after successful handshake', function (done) {
        const sd = createSafeDone(done);

        const serverCallbacks = {
            onListening: () => {
                client = runTLSClient({ ...clientCreds, host, port: port + 1 }, clientCallbacks);
            },
            onSecureConnection: (socket) => {
                try {
                    expect(socket.authorized).to.be.true;
                    sd(); // Success point: Server handshake confirmed
                } catch (e) { sd(e); }
            },
            onRawConnection: () => {},
            onError: (err) => sd(err),
            onClose: () => {}
        };

        const clientCallbacks = {
            onConnect: () => {},
            onData: () => {},
            onUnauthorized: (err) => sd(new Error(err)),
            onError: (err) => sd(err),
            onEnd: () => {},
            onClose: () => {}
        };

        server = runTLSServer({ ...serverCreds, host, port: port + 1, requestCert: true, rejectUnauthorized: true }, serverCallbacks);
    });
});