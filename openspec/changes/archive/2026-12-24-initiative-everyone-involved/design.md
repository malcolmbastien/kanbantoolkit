# Design

## A plain aggregate list, not a map

Within a 460 px drawer, the Relationships tab already explains the work below in **Breaks down into**.
Repeating that work as nodes and edges made the reader decode a second structure. The new section is
one plain list grouped by person, with their assigned work underneath.

## What counts as involved

- The source initiative's direct assignees are **Direct**.
- Anyone assigned to a decomposition descendant at any depth is included once; people not assigned
  directly to the initiative are **Via cards**.
- A person assigned both directly and to work below appears once, marked **Direct**, with those work
  items beneath.
- Unassigned work is the leaf descendants with no assignee; an unassigned nested initiative whose
  cards have owners is not called unassigned itself.
- Assignments and the decomposition edges are the only inputs. All descendants are read, including
  archived work, so the list agrees with the child rows the tab already shows.

## Ordering

People assigned directly to the initiative lead in their stored assignee order. People reached only
through work below follow in the order that work is encountered by a depth-first walk of the
decomposition edges. Each person's work is listed in that same order.

## Read-only and accessible

Rows are text, not controls: the section reports, it does not edit. Status dots are paired with
screen-reader status text, and removed accounts still read **Former member** through the shared
`peopleOf` helper.
