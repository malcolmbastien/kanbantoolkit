# Design

`CardLink` carries the linked item's own card facts (`typeId`, priority, due date, assignees, tag
ids, initiative category id, board id and lane path), and `DependencyLinkRow` resolves those
through the workspace boards, issue types and people directory on hover. It reuses the same
portal-positioned rich preview as a child pip (`CardHoverPreview`), with the dependency variant
marked `data-card-link-preview`. The row keeps its accessible label as `aria-label`; no `title` is
rendered on the row or its blocked badge.
