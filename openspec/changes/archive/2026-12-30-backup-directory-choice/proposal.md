# Proposal

## Why

The Backups panel listed copies without saying where on the server they were written, and an
instance administrator had no way to choose another directory without editing environment variables.

## What Changes

- The file-backup listing reports the resolved server backup directory; the Backups panel shows it
  and offers a server path field with **Save directory**.
- Saving resolves and creates the directory, switches future copies to it, persists the choice in
  `instance_settings.backup_dir` for later boots, and leaves existing copies where they are.
- Provider-managed deployments keep their existing explanation and offer no directory control.

## Capabilities

### Modified Capabilities

- `backup`: the server backup directory is visible and choosable from Backups and remembered.

## Out of Scope

- Moving existing copies, changing restore staging or changing the Worker provider path.
