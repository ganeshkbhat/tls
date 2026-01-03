# tls
protocol implementation server for tls

### Server TLS implementation

```

```

### Client TLS implementation

```

```


#### Generate certificates for development

### Self Signed Certificates

#### 1. Generate the CA Private Key
`openssl genrsa -out ca-key.pem 4096`

#### 2. Generate the Root CA Certificate (Self-signed)
`openssl req -new -x509 -days 3650 -key ca-key.pem -out ca-cert.pem -subj "/CN=MyCustomCA"`


### Server certificates

#### 1. Generate Server Private Key
`openssl genrsa -out server-key.pem 2048`

#### 2. Generate Server Certificate Signing Request (CSR)
`openssl req -new -key server-key.pem -out server.csr -subj "/CN=localhost"`

#### 3. Sign the Server CSR with the CA
`openssl x509 -req -in server.csr -CA ca-cert.pem -CAkey ca-key.pem -CAcreateserial -out server-cert.pem -days 365`

### Client Certificates

#### 1. Generate Client Private Key
`openssl genrsa -out client-key.pem 2048`

#### 2. Generate Client Certificate Signing Request (CSR)
`openssl req -new -key client-key.pem -out client.csr -subj "/CN=TrustedClient"`

#### 3. Sign the Client CSR with the CA
`openssl x509 -req -in client.csr -CA ca-cert.pem -CAkey ca-key.pem -CAcreateserial -out client-cert.pem -days 365`



