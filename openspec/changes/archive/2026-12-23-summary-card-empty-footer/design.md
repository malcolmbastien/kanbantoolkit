# Design

The Summary face computed the set of foot facts (`item.dueDate`, assignees and exit criteria) only
to decide whether to stamp `data-card-footer`; the footer container was still rendered with its
top border and padding. The container is now rendered inside the same condition, so an empty band
is never drawn. Spacing and the rose blocked treatment stay unchanged when the footer does exist.
