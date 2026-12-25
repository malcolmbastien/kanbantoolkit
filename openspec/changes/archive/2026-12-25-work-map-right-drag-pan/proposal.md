# Proposal

## Why

On a whiteboard-style canvas, people expect a secondary-button drag to pan wherever the pointer is,
including over a node. The Work map previously ignored a secondary-button press that started on an
initiative or person button, and the browser menu could interrupt the gesture.

## What Changes

- Let a secondary-button drag pan the Work map from anywhere on the canvas, even when it starts
  over an initiative or person card.
- Suppress the browser context menu on the map so the drag is uninterrupted.
- Keep node selection, drawers and workspace data untouched by the gesture.

Out of scope: adding a Work map context menu, changing touch or left-button interaction, or editing
the map.

## Capabilities

### Modified Capabilities

- `work-map`: secondary-button dragging pans the map from anywhere, including over nodes.
