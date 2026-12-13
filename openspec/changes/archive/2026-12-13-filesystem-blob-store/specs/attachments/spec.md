## ADDED Requirements

### Requirement: A deployment may keep card files in a local directory

When no S3-compatible bucket is configured and a file directory is, the server SHALL keep card files as plain files under that directory at the same id-only keys, writing each file atomically. Downloads SHALL be served by the app under short-lived signed addresses, verified against a signing secret, with the file's name and type taken from its record. A deployment with neither SHALL answer the attachment routes with 503, as before.

#### Scenario: Attachments with no object store to run

- **WHEN** an operator sets only the file directory and a user uploads a file to a card
- **THEN** the file is stored under the directory and listed on the card
- **AND** its download address verifies for five minutes and then expires

#### Scenario: A tampered address serves nothing

- **WHEN** a signed download address's signature or expiry is altered
- **THEN** the route answers 403 and no bytes are served

#### Scenario: The bucket still wins

- **WHEN** both a bucket and a directory are configured
- **THEN** files are kept in the bucket, as before
