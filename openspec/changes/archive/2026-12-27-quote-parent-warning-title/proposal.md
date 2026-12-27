# Proposal

## Why

Named card titles inside warning prose are quoted, but the parent initiative named in a parent
warning is rendered without quotes. Two linked titles in the same drawer therefore read in two
different styles even after their link treatment was unified.

## What Changes

- Quote the parent initiative title in a parent warning using the same curly quotation marks used
  for named items in warning reasons.
- Mark the parent reference with the same `data-warning-reference` hook as other named warning
  items.

Out of scope: quoting titles in lists and menus where they are already whole labels.
