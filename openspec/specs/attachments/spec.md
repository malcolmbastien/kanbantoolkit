# attachments Specification

## Purpose

Files on cards: what a card may carry, where the bytes live, and how an upload is checked before it is stored. The database holds each file's record; the bytes sit in a private S3-compatible bucket the operator configures, and are only ever read through short-lived signed addresses.

## Requirements

### Requirement: A card keeps files in a private bucket

A card SHALL be able to carry files. The server SHALL keep each file's name, type, size, checksum,
time and author in its database and the bytes in the configured S3-compatible bucket, under the key
`ws/<workspaceId>/items/<itemId>/<attachmentId>`. The key SHALL NOT contain the file's name or any
other personal data.

#### Scenario: A file is uploaded and listed

- **WHEN** an editor uploads `Angebot März+Übersicht.pdf` to a card
- **THEN** the answer is 201 with the attachment
- **AND** the card's list names the file exactly as it was given, with its size and type
- **AND** the bucket holds one object whose key contains neither the name nor its extension

### Requirement: An upload is checked before it is stored

A file SHALL be at most 25 MB and its name at most 255 characters; a larger file SHALL be refused
with 413 before anything is stored. A file sent without a type SHALL be stored as
`application/octet-stream`. An instance without a bucket SHALL answer the attachment routes with 503
and `attachments are not configured`.

#### Scenario: A file without a type

- **WHEN** a file is uploaded without a content type
- **THEN** it is stored and listed as `application/octet-stream`

#### Scenario: A file that is too large

- **WHEN** a file of more than 25 MB is uploaded
- **THEN** the answer is 413
- **AND** nothing is written to the bucket or the table

#### Scenario: No bucket configured

- **WHEN** an instance without a bucket receives an attachment request
- **THEN** it answers 503 with `attachments are not configured`

### Requirement: A file is reached only through a short-lived signed address

Downloading a file SHALL answer 302 with a signed address that is valid for 300 seconds. The address
SHALL set `response-content-disposition` with the file's name encoded per RFC 5987, so names with
umlauts, spaces and `+` arrive unchanged. The bucket SHALL NOT be public.

#### Scenario: A download

- **WHEN** a member of the workspace asks for a file
- **THEN** the answer is a 302 to a signed address of the store, valid for 300 seconds

### Requirement: Files follow the workspace's doors

Listing and downloading files SHALL need the right to read the workspace; uploading and removing SHALL
need `item.write`. A card or file of another workspace SHALL answer 404. Over `/api/v1`, listing SHALL
need `items:read` and uploading `items:write`.

#### Scenario: A viewer

- **WHEN** a viewer uploads or deletes a file
- **THEN** the answer is 403 and the bucket is unchanged

#### Scenario: Another workspace

- **WHEN** a member asks for the files of a card in another workspace, or for one of its files
- **THEN** the answer is 404

### Requirement: An import can repeat an upload safely

`POST /api/v1/items/{itemId}/attachments` SHALL accept the optional fields `id`, `createdAt`
(epoch milliseconds) and `sha256`. An `id` already stored for that card SHALL be answered with 200
and the stored attachment, uploading nothing, when the request gives no `sha256` or the stored one.
A different `sha256` under that `id` SHALL be refused with 409 `checksum_conflict`, changing
nothing. A `sha256` that does not match the content SHALL be refused with 422 and store nothing.

#### Scenario: The same upload twice

- **WHEN** a token uploads a file with id `kz-att-7` twice
- **THEN** the first answer is 201 and the second is 200 with the stored attachment
- **AND** the bucket holds one object

#### Scenario: A changed file under a known id

- **WHEN** a token uploads `kz-att-7` again with a `sha256` other than the stored one
- **THEN** the answer is 409 with `checksum_conflict`
- **AND** the stored attachment and the bucket are unchanged

#### Scenario: A wrong checksum

- **WHEN** a token uploads a file whose `sha256` does not match its content
- **THEN** the answer is 422 and nothing is stored

### Requirement: Deleting a workspace removes its files

Deleting a workspace SHALL delete its attachment rows and SHALL ask the bucket to remove each of their
objects. A failure to remove an object SHALL be logged without the file's name and SHALL NOT stop the
deletion. The workspace file of export and import SHALL NOT contain attachments.

#### Scenario: A workspace with files is deleted

- **WHEN** an administrator deletes a workspace whose cards carry files
- **THEN** the bucket no longer holds their objects
- **AND** the table no longer holds their rows

### Requirement: The card panel lists, uploads and deletes files

The card panel SHALL show a "Files" section under the checklist, read from the server when the card
opens and kept neither in the store nor in local storage. Each file SHALL link to
`/api/workspace/attachments/:id` in a new tab. Only a person who may write to the card SHALL get
upload and delete (with a confirmation). The panel SHALL NOT send a file over 25 MB. Where files are
not available, the section SHALL say so and offer no upload.

#### Scenario: A file is uploaded from the panel

- **WHEN** an editor chooses a file under 25 MB on an open card
- **THEN** the file is listed with its size and date once the server has stored it

#### Scenario: A file that is too large

- **WHEN** an editor drops a file over 25 MB
- **THEN** nothing is sent
- **AND** the section says the file is over 25 MB

#### Scenario: A viewer

- **WHEN** a viewer opens a card with files
- **THEN** the files are listed as links
- **AND** there is neither an upload nor a delete control

#### Scenario: No storage

- **WHEN** a card is opened in the demo, or on a server whose attachments answer 503
- **THEN** the section says that files are not available
- **AND** there is no upload control and no request is repeated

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

### Requirement: The workspace files view lists every attachment read-only

The app SHALL offer a Files view named by `view=files` inside the shared workspace rail with Files
current, reachable from the command palette, not the top bar or phone More. It SHALL list every
workspace file in dense rows with its name, size, upload time, kind badge, card and board context,
link to its download route, open its card and board, offer **Copy link**, and search by file name,
card or board. It SHALL NOT offer upload, rename, delete or other management.

#### Scenario: An editor opens Files

- **WHEN** a person opens Files on an instance with stored files
- **THEN** every file in the workspace is listed newest first
- **AND** each row offers opening the file, opening its card and Copy link
- **AND** no upload, rename or delete control is present

#### Scenario: Copy link

- **WHEN** a person presses Copy link on a file
- **THEN** the absolute `/api/workspace/attachments/:id` URL is copied

#### Scenario: Searching files

- **WHEN** a person searches for a file name, card title or board name
- **THEN** only matching rows remain

#### Scenario: No storage or no files

- **WHEN** the demo has no server or an instance has no file store
- **THEN** Files explains that file storage is unavailable and offers no upload
- **AND** an empty store explains that uploaded files will appear there

#### Scenario: Files is reached from the Dashboard

- **WHEN** a person looks for Files in the top bar or phone More sheet
- **THEN** no Files entry is offered there
- **AND** the workspace rail and command palette offer Files while a board Dashboard does not

### Requirement: A workspace attachments list route

`GET /api/workspace/attachments` SHALL require `board.read`, SHALL answer with this workspace's
attachment records newest first, and SHALL answer 503 when no blob store is configured. Records
from another workspace SHALL NOT be listed.

#### Scenario: Listing a workspace's files

- **WHEN** a viewer asks `/api/workspace/attachments`
- **THEN** the answer is 200 with the workspace's files newest first
- **AND** files from another workspace are absent

#### Scenario: No blob store

- **WHEN** an instance without a blob store receives the list request
- **THEN** it answers 503 with `attachments are not configured`

### Requirement: The Files header stays concise

The workspace **Files** view header SHALL show the heading **Files**, the subtitle **Every file
uploaded to a card across the workspace.** and the workspace total count. It SHALL NOT add an
instruction sentence repeating the row actions — reading a file, opening its card or board, or
copying its link.

#### Scenario: Opening the static Files view

- **WHEN** a person opens Files
- **THEN** the header states that every file uploaded to a card across the workspace is listed and shows the total count
- **AND** it does not repeat the row actions as instruction text

#### Scenario: The footer counts files

- **WHEN** Files lists a page of stored files
- **THEN** the footer says how many files are shown of the total
- **AND** Load more files appears when another page exists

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
