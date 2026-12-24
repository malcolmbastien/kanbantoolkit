# Design

`LinkBoardDialog` already receives the candidate `{ board, flow }` pairs. It groups those pairs
into distinct candidate boards for the first step and filters the same candidates to the selected
board for the second step. Each step has its own search query and accessible input label; choosing
a board or going back resets the query and focuses the new step's search input. The dialog keeps
its title and description and adds a back button in place of the leading icon on the workflow step.
