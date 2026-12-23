## ADDED Requirements

### Requirement: Active downloads are opaque

An attachment whose recorded type is HTML, XHTML, SVG, XML, JavaScript or CSS SHALL be served as
`application/octet-stream`. Safe types SHALL keep their recorded type.

#### Scenario: An uploaded SVG

- **WHEN** an editor uploads an SVG and opens its signed download
- **THEN** the response is an attachment under `application/octet-stream`

#### Scenario: A PDF

- **WHEN** a PDF is uploaded and downloaded
- **THEN** the signed type remains `application/pdf` and the file is still an attachment

### Requirement: Attachment responses are sandboxed

Every download SHALL carry `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
An app-served object SHALL also carry `Content-Security-Policy: default-src 'none'; sandbox` and
`Cross-Origin-Resource-Policy: same-origin`. A presigned store URL SHALL carry the attachment
disposition and the safe content type in the signed request.

#### Scenario: An app-served file

- **WHEN** a signed local-store attachment is fetched
- **THEN** its CSP is `default-src 'none'; sandbox`
- **AND** its cross-origin resource policy is `same-origin`

#### Scenario: A presigned bucket URL

- **WHEN** an attachment is redirected to an S3-compatible store
- **THEN** the signed request forces an attachment disposition and the safe content type
