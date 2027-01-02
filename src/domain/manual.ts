/**
 * The built-in manual, as one pure reading.
 *
 * The content lives here rather than in the modal component so the index, its groups and every
 * wiki link between pages can be tested without a browser. Inline links use `[[page-id|Label]]`;
 * the renderer turns them into buttons that move within the modal, never away from the app.
 */

export interface ManualGroup {
  id: string
  title: string
}

export const MANUAL_GROUPS: readonly ManualGroup[] = [
  { id: 'start', title: 'Getting started' },
  { id: 'boards', title: 'Boards & work' },
  { id: 'views', title: 'Views & analysis' },
  { id: 'working', title: 'Working in the app' },
  { id: 'reference', title: 'Reference' },
]

export type ManualImageKey =
  | 'board'
  | 'lanes'
  | 'summary'
  | 'connections'
  | 'initiatives'
  | 'program'
  | 'portfolio'
  | 'discovery'
  | 'flow'
  | 'planning'
  | 'dashboard'
  | 'search'
  | 'timeline'
  | 'workmap'
  | 'today'
  | 'drawer'
  | 'workspaceHome'

export type ManualBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'steps'; items: string[] }
  | { type: 'note'; title?: string; text: string }
  | { type: 'image'; image: ManualImageKey; alt: string; caption: string }
  | { type: 'shortcuts' }

export interface ManualPage {
  id: string
  group: string
  title: string
  summary: string
  /** Extra words the index search can match without showing them on the page. */
  keywords: string
  blocks: ManualBlock[]
}

export const MANUAL_HOME_ID = 'welcome'

export const MANUAL_PAGES: ManualPage[] = [
  {
    id: 'welcome',
    group: 'start',
    title: 'Welcome to Kanban Toolkit',
    summary: 'The map of the workspace: boards, cards, initiatives and the views that read them.',
    keywords: 'help guide overview start manual',
    blocks: [
      {
        type: 'paragraph',
        text: 'Kanban Toolkit connects the team doing the work to the outcomes leadership reads. A [[boards|board]] holds the work; a [[cards|card]] is one piece of delivery work; an [[initiatives|initiative]] is an outcome whose progress is the roll-up of the work below it.',
      },
      {
        type: 'paragraph',
        text: 'Start on [[workspace-home|Workspace Home]] to find a board. Open a board to read its [[discovery|Discovery]] and Delivery flows, then open a card in the [[drawer|side drawer]] to edit its details. Use [[navigation|navigation and search]] to jump anywhere, and [[shortcuts|keyboard shortcuts]] when you would rather keep your hands on the keys.',
      },
      {
        type: 'image',
        image: 'board',
        alt: 'A Team board with the initiatives flow above the cards flow, split columns, a WIP limit, blocked reasons, dependency counts and avatars.',
        caption: 'A Team board shows initiatives above the team’s cards. Every detail level, view and control opens from this surface.',
      },
      {
        type: 'note',
        title: 'This manual is always with you',
        text: 'Open it from the top bar book button, the phone More menu, or by searching for Manual in the command palette. The screen behind it is dimmed and disabled until you close the manual or press Escape.',
      },
    ],
  },
  {
    id: 'workspace-home',
    group: 'start',
    title: 'Workspace Home',
    summary: 'The library of every board, organised by category, label and kind.',
    keywords: 'home boards categories labels favourites templates archived',
    blocks: [
      {
        type: 'paragraph',
        text: 'Workspace Home lists every board in the workspace. The left rail has All boards, [[today-files|Today and Files]], [[templates|Templates]] when available, Categories and Labels. A category is an organisation grouping; a label is one cross-team context. Choosing a category or label narrows the page to that selection and counts sit beside each rail row.',
      },
      {
        type: 'bullets',
        items: [
          'Favorites appear in a two-column strip above All boards, and the star on any board card toggles it.',
          'Board cards show their kind (Team, Program or Portfolio), description and a factual reading strip. Choosing the card opens the board; the star and kebab stay separate, and a press outside or Escape closes the kebab menu.',
          'In a category, the Archived button at the right of the kind filter switches the page to that category’s archived boards, which stay read-only until unarchived. All boards and labels show no Archived button.',
          'Categories and labels are created from the plus controls in the rail. Rename or delete a selection from its own title menu; General is built in and stays protected.',
        ],
      },
      {
        type: 'image',
        image: 'workspaceHome',
        alt: 'Workspace Home with the rail of places and vocabulary, two favourited boards in the Favorites strip above the All boards grid, and each board card showing its kind badge, description and reading strip.',
        caption: 'Workspace Home is the board library: two favourited boards lead the page above the All boards grid.',
      },
      {
        type: 'paragraph',
        text: 'To add work, use New board, or Import board to turn a Trello, Jira or plain CSV export into a board. The [[navigation|command palette]] reaches Workspace Home, Today, Files and every category and label from anywhere.',
      },
    ],
  },
  {
    id: 'today-files',
    group: 'start',
    title: 'Today and Files',
    summary: 'Your assigned work for the week and every attachment across the workspace.',
    keywords: 'today my work due soon overdue high priority files attachments watched updates recent boards',
    blocks: [
      {
        type: 'paragraph',
        text: 'Today is the daily reading of one person’s open assigned issues. Its count tiles are Open issues, High Priority, Due this week, Overdue and Blocked. Choosing a tile narrows the Items to review table; choosing it again or pressing Clear filter restores the list. A row or its title opens the card in the [[drawer|drawer]].',
      },
      {
        type: 'bullets',
        items: [
          'Watched cards lists what you are watching with Stop watching controls, and Watched updates gathers recent changes to those items.',
          'Up to six of the boards you opened most recently sit at the top of Today as quick links.',
          'On a signed-out demo, choose whose work to show; on an instance Today reads the signed-in account’s work.',
          'The Today rail entry carries the open-issue count and a red warning count for overdue or blocked issues.',
        ],
      },
      {
        type: 'image',
        image: 'today',
        alt: 'The Today view with recent boards above the My work count tiles, review table, watched cards and watched updates.',
        caption: 'Today brings the week’s work into one place; each tile is a shortcut into the table below.',
      },
      {
        type: 'heading',
        text: 'Files',
      },
      {
        type: 'paragraph',
        text: 'Files is a read-only index of attachments uploaded to cards across the workspace, newest first. Search by file, card or board; choosing a file opens its signed download address, and Copy link copies the absolute link. Uploading and deleting attachments stays in the card’s Files section in the drawer.',
      },
    ],
  },
  {
    id: 'navigation',
    group: 'start',
    title: 'Navigation and command palette',
    summary: 'Move between workspace places, boards, views and cards without hunting.',
    keywords: 'top bar command palette search workspace place views menu keyboard shortcut',
    blocks: [
      {
        type: 'paragraph',
        text: 'The top bar names where you are. The logo returns to [[workspace-home|Workspace Home]]. On a board, the board switcher changes boards, the Discovery/Delivery toggle switches working surfaces, and the Views menu holds the secondary readings. On a narrow window the views move to the foot of the screen and the extra controls move under More.',
      },
      {
        type: 'steps',
        items: [
          'Press Ctrl+K (⌘K on macOS) or choose the command palette from the search field to jump to a board, card, view, category, label or action.',
          'Type a few letters; results are ranked together and the best match comes first. Enter opens the result, Escape closes the palette.',
          'Press / or use the top-bar search to search the whole workspace, then choose Search this board to read this board’s live work.',
          'Open the book button for this manual. The keyboard icon opens the [[shortcuts|keyboard shortcut reference]].',
        ],
      },
      {
        type: 'note',
        title: 'URLs remember the place',
        text: 'Workspace-level places such as Workspace Home, Today and Files do not carry a board id. A board view keeps its board and readings in the query string, so reload, back and shared links return to the same place.',
      },
    ],
  },
  {
    id: 'boards',
    group: 'boards',
    title: 'Boards and board types',
    summary: 'Team boards do work; Program boards aggregate boards; Portfolio boards read objectives.',
    keywords: 'team program portfolio aggregation linked workflows kind board',
    blocks: [
      {
        type: 'paragraph',
        text: 'Every board is a Team, Program or Portfolio board, chosen when it is created and shown as a badge everywhere. A Team board renders its own [[lanes|lanes]] and work. A Program board carries its own initiatives plus linked workflows from other boards beneath a Linked workflows group. A Portfolio board links no workflows: it leads with a strategy map of objectives and periods, with the initiatives mapped to each objective beneath.',
      },
      {
        type: 'image',
        image: 'program',
        alt: 'A Program board with its own initiatives flow above the linked team workflows it rolls up.',
        caption: 'A Program board reads its own initiatives and linked team workflows in one place.',
      },
      {
        type: 'bullets',
        items: [
          'Team and Program boards have Discovery and Delivery views; a Portfolio board has neither.',
          'A board’s kind is fixed. Board settings shows it but does not offer to change it.',
          'Program boards link workflows from their Boards tab in [[settings|Board settings]]. The link graph stays acyclic.',
          'A Portfolio board’s objectives and periods live in the strategy map, not in cards or columns.',
        ],
      },
      {
        type: 'image',
        image: 'portfolio',
        alt: 'A Portfolio board: period summary and objective health above the objective rail and focused objective detail.',
        caption: 'A Portfolio board reads outcomes by objective and period.',
      },
    ],
  },
  {
    id: 'lanes',
    group: 'boards',
    title: 'Lanes, columns and layout',
    summary: 'Columns can split into cells, stack into rows, carry WIP limits and fold away.',
    keywords: 'column lane split row fold wip limit queue active layout edit resize',
    blocks: [
      {
        type: 'paragraph',
        text: 'A board’s lanes are recursive trees. A leaf lane is a cell that holds cards; a container arranges its children side by side or stacked. In Edit layout, use the lane’s Layout options menu to split, add, flip, insert, duplicate or remove lanes, and Column properties to edit its name, WIP limit, Kind, policy and exit criteria.',
      },
      {
        type: 'image',
        image: 'lanes',
        alt: 'A split In Progress column with Dev and Test cells, and a Committed column tinted over its WIP limit.',
        caption: 'Splitting a column creates cells. A WIP limit turns the column tint as work reaches or crosses it.',
      },
      {
        type: 'bullets',
        items: [
          'A cards-flow lane can be marked Active or Queue; splits inherit the nearest marked ancestor. The mark is a reading label, not a stage change.',
          'A lane or cell with exit criteria asks those criteria before a card is moved forward out of its cell. Inherited criteria apply only when the destination leaves the lane that owns them.',
          'Fold a lane with its collapse control to keep it as a narrow rail. The board remembers folded lanes in this browser.',
          'Dragging cards into a lane obeys the board’s WIP policy: visualize, justify or block. A forward move with open exit criteria is refused before WIP is checked.',
          'Edit layout draws Full cards and disables the Detail dial until you save or cancel.',
        ],
      },
      {
        type: 'paragraph',
        text: 'To change where cards live, see [[moving|moving, selecting and lifting cards]]. For the decisions a lane policy and exit criteria enforce, see [[cards|cards]] and [[settings|Board settings]].',
      },
    ],
  },
  {
    id: 'cards',
    group: 'boards',
    title: 'Cards',
    summary: 'The unit of delivery work, its face, fields and rules.',
    keywords: 'card type priority due date tags checklist subtasks exit criteria blocked owner status',
    blocks: [
      {
        type: 'paragraph',
        text: 'A card is one piece of delivery work placed in a [[lanes|cell]]. Its face has a coloured type cap and header strip, title, parent lineage, blocker callout, metadata row and footer. Open it to edit every field in the [[drawer|drawer]].',
      },
      {
        type: 'image',
        image: 'summary',
        alt: 'A board at Summary detail showing cards with type, title, people, due date and dependency marks.',
        caption: 'Summary keeps the card’s key facts; see detail levels for the four faces.',
      },
      {
        type: 'bullets',
        items: [
          'Type, Tags, Priority and Due date are set on the card. A due date is a promise; target start and target end are the plan and can also live on an initiative.',
          'Sub-tasks are checklist rows inside a card, not separate items. Ticking them updates the card’s progress pill.',
          'Exit criteria are per cell and tick on the card face. Every criterion in the cell being left must be ticked before a forward move.',
          'Mark blocked records an optional reason. A blocked card takes the rose surface and states its blocker once above the drawer tabs.',
          'People are assigned assignees. An unowned card in progress carries an Unowned warning; in an initiative, unassigned work raises a health flag.',
        ],
      },
      {
        type: 'note',
        title: 'Creating a card',
        text: 'Use Card in the board’s secondary bar, the Add card button at the foot of Committed, or the [[navigation|command palette]]. The new card opens in the drawer with its title focused; its face settles into its lane behind the drawer.',
      },
    ],
  },
  {
    id: 'detail-levels',
    group: 'boards',
    title: 'Level of detail',
    summary: 'Mini, Compact, Summary and Full change how much of each card is drawn.',
    keywords: 'mini compact summary full detail dial density display sort group',
    blocks: [
      {
        type: 'paragraph',
        text: 'The Detail control in the board’s secondary bar chooses how much of a card to draw. It changes only the drawing — placements, rollups, WIP and warnings stay the same. The choice is remembered per board in this browser.',
      },
      {
        type: 'bullets',
        items: [
          'Mini is a 24px colour tile with one status dot in the top-right. Hover or focus a tile to read its title, type, priority, people and warning reasons. An initiative wears a stacked Target tile.',
          'Compact is one line per card: a tinted left accent with the type or category icon, title, due day, warning triangle and the first person with a +N count. Hover or focus for the full reading layer.',
          'Summary keeps the type strip, title, progress for initiatives, exit-criteria chip, due date and people. It drops the detailed warning words and metadata rows.',
          'Full draws the complete face: type header, lineage, blocker callout, warnings, tags, checklist, footer, exit criteria and Links section.',
        ],
      },
      {
        type: 'image',
        image: 'summary',
        alt: 'Cards at Summary detail with their type headers, titles, progress, due dates and people.',
        caption: 'Summary is the middle reading; Compact collapses cards to one line and Mini to tiles.',
      },
      {
        type: 'paragraph',
        text: 'The Filters drawer’s View section also offers Sort cards, Group cards and Density. Sorting and grouping change only the order inside a lane; they never change placements or ranks. [[moving|Moving cards]] works at every level.',
      },
    ],
  },
  {
    id: 'initiatives',
    group: 'boards',
    title: 'Initiatives',
    summary: 'Outcomes shown above the cards, with roll-up progress, categories and lineage.',
    keywords: 'initiative category rollup progress pips parent lineage outcome stack',
    blocks: [
      {
        type: 'paragraph',
        text: 'An initiative is an outcome whose progress comes from the delivery work below it. A board’s Initiatives workflow derives its section from the roll-up of the leaves below, while the cell inside that section is arranged by placement. An initiative has no estimate of its own; its size is the sum of its work.',
      },
      {
        type: 'image',
        image: 'initiatives',
        alt: 'The Initiatives workflow with four initiatives under stage headings, each with progress, people and warning badges.',
        caption: 'Initiatives are read from the work below: done leaves fill the progress bar and dashes.',
      },
      {
        type: 'bullets',
        items: [
          'An initiative has a board-defined category chosen from the card menu or drawer. The category colour and icon appear in its band, accent and picker.',
          'Progress pips and the discrete bar show one dash per delivery item, grouped Done, In Progress, Committed. The percentage and counts always come from the same rollup.',
          'A parent can be another initiative; decomposition stays a single-parent hierarchy. Use Set parent in the card menu, or roll a whole selection up from the bulk bar.',
          'An initiative may serve one objective on a [[boards|Portfolio board]]. Mapping it moves that attribution from any previous objective.',
          'Health warnings roll up from the work below, but an own warning such as a late start stays on the initiative itself.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Use [[detail-levels|Summary or Full]] to read the initiative’s stack and progress, [[dependencies|dependencies]] to see what it waits on, and [[planning|Planning]] to forecast delivery.',
      },
    ],
  },
  {
    id: 'discovery',
    group: 'boards',
    title: 'Discovery flow',
    summary: 'Shape options in Ideas, Explore and Ready to commit before committing delivery.',
    keywords: 'discovery ideas explore ready commit option discard archive send to delivery',
    blocks: [
      {
        type: 'paragraph',
        text: 'Every Team and Program board has one Discovery flow on a warm scratchpad canvas: Ideas, Explore and Ready to commit. Discovery options use card types or None and tags to organise them, with no dependencies and no parent until they are committed.',
      },
      {
        type: 'image',
        image: 'discovery',
        alt: 'The Discovery view with Ideas, Explore and Ready to commit columns and an option in each.',
        caption: 'Discovery is a scratchpad for options; Delivery is where committed work lives.',
      },
      {
        type: 'steps',
        items: [
          'Add an option with the Option button or Add option in Ideas. Drag an option within discovery, or use its card menu to move it between columns.',
          'Move a promising option to Ready to commit. Exit criteria on its cell gate the move just like delivery work.',
          'Use Send to Delivery on a Ready to commit option, or select several and send them together, to commit them to a Delivery cards flow.',
          'Filing an option in discovery is Discard: it goes to the Archive marked Discarded. Archive can restore it to its previous cell.',
        ],
      },
      {
        type: 'note',
        title: 'Discovery stays out of delivery readings',
        text: 'Delivery rollup, WIP, Flow metrics, Timeline, Dashboard health and planning ignore discovery options. The Work map groups people assigned to live options into one amber Discovery group instead of drawing an option per card.',
      },
    ],
  },
  {
    id: 'dependencies',
    group: 'boards',
    title: 'Dependencies and connections',
    summary: 'Wait-for links between cards, blocked states and the Connections lens.',
    keywords: 'depends on waiting on link blocked boundary external connections hierarchy lens',
    blocks: [
      {
        type: 'paragraph',
        text: 'A dependency is a wait-for link between two cards. It runs across the hierarchy — the picker refuses a self-link, a parent or descendant, a discovery option, or a link that would close a loop. Open a card’s Relationships tab to add or remove links; the card face shows a Waiting on count and, at Full, a Links section listing only open relations.',
      },
      {
        type: 'image',
        image: 'connections',
        alt: 'The board with Connections on, showing hierarchy strings and red dependency strings reaching to an external dependency band.',
        caption: 'Connections draws hierarchy and dependency edges over the rendered board.',
      },
      {
        type: 'bullets',
        items: [
          'Depends on lists what a card waits on; Waiting on this lists work waiting on it. A dependency that reaches Done stops counting as open.',
          'The Connections button toggles the lens for the board. If it is pressed while a card is open, scope it to that card.',
          'The boundary workflow at the bottom of a team board lists external dependencies from other boards and the local cards that wait on them.',
          'A blocked linked item keeps its Blocked badge on the dependency row, and hovering the row opens a rich preview of the linked card with its blocked reason, priority, people, deadline, tags, status and location.',
        ],
      },
      {
        type: 'paragraph',
        text: 'For the people-and-team picture of dependencies, use the [[work-map|Work map]]. For editing a card’s links, see the [[drawer|drawer]].',
      },
    ],
  },
  {
    id: 'dashboard',
    group: 'views',
    title: 'Dashboard',
    summary: 'A board-level health and progress summary, including what needs attention.',
    keywords: 'dashboard health wip time in column needs attention progress table',
    blocks: [
      {
        type: 'paragraph',
        text: 'The Dashboard is available from the Views menu on a Team or Program board. On a Team board it summarises work in progress, time in each column, the initiatives table with progress and health, and a Needs attention panel. On a Program board it reads the programme’s initiatives and linked workflows.',
      },
      {
        type: 'image',
        image: 'dashboard',
        alt: 'A team dashboard with work-in-progress count, time in each column, initiatives progress and health, and Needs attention.',
        caption: 'Dashboard flags what needs attention first, then gives the board-level readings behind it.',
      },
      {
        type: 'bullets',
        items: [
          'Health uses the same rules, labels and reasons as the initiative cards and the [[drawer|drawer]].',
          'Needs attention groups only live warnings such as blocked, waiting, overdue and due before target; finished work is left out.',
          'Choose an initiative to open its card; choose a warning to reach the work behind it.',
        ],
      },
      {
        type: 'paragraph',
        text: 'For movement over time use [[flow|Flow]] or [[timeline|Timeline]]; for forecasts use [[planning|Planning]].',
      },
    ],
  },
  {
    id: 'timeline',
    group: 'views',
    title: 'Timeline',
    summary: 'Initiatives and their dated work laid out on a shareable time axis.',
    keywords: 'timeline gantt dates target start target end due scale zoom filter critical path float weekends',
    blocks: [
      {
        type: 'paragraph',
        text: 'Timeline is available on Team and Program boards. It lays out initiatives and their children on a Date, Week, Month, Quarter or Year scale, with the scale and filters in the URL so a reading can be shared. Target start, target end and Due date can be edited inline on dated label rows and in the Items with no dates section.',
      },
      {
        type: 'image',
        image: 'timeline',
        alt: 'The Timeline view with initiative rows, inline Target start, Target end and Due date fields, a dependency layer and an Items with no dates section.',
        caption: 'Timeline rows edit dates in place; the bars and dependency layer are readings over those dates.',
      },
      {
        type: 'bullets',
        items: [
          'Group by hierarchy, board, primary owner, stage or priority; sort within a group by start, end, title, priority or manual order.',
          'The stage and colour lenses explain themselves in the legend; the dependency layer draws wait-for links between visible bars and explains sequence and date conflicts.',
          'Critical path and Exclude weekends derive the scheduling view from target windows and links; they never write work.',
          'A single-day target reads as its day; due-only stays Due. See [[dependencies|dependencies]] for the links behind the lines.',
          'Export CSV writes the filtered view; Copy link copies the complete reading URL.',
        ],
      },
    ],
  },
  {
    id: 'flow',
    group: 'views',
    title: 'Flow',
    summary: 'Cycle time, work in progress and delivery forecasts read from recorded moves.',
    keywords: 'flow cycle time lead time wip cumulative flow scatter forecast service level efficiency stage aging',
    blocks: [
      {
        type: 'paragraph',
        text: 'Flow reads the movements already recorded on a Team board: Cycle time, Work in progress and Delivery & forecast. Filters for window, cards flow, card type and service-level basis sit above the sections, and the section is in the URL.',
      },
      {
        type: 'image',
        image: 'flow',
        alt: 'The Flow view with in-flight and delivered counts, cycle-time scatter, weekly range and cycle-time distribution.',
        caption: 'Flow reads the board’s own moves; nothing is estimated by hand.',
      },
      {
        type: 'bullets',
        items: [
          'Cycle time uses stage segments and an empirical service level; stage time summaries show median, p85 and p95 for each stage.',
          'Cards in flight and Aging WIP by stage compare open cards with the same p50/p85 zones; choosing a card opens its [[drawer|drawer]].',
          'WIP and age is weekly, with an average-WIP line and age bands. Delivery & forecast predicts dates from the empirical cycle-time sample.',
          'A Program board shows the high-level Program flow comparison of linked workflows instead of the detailed charts.',
        ],
      },
    ],
  },
  {
    id: 'planning',
    group: 'views',
    title: 'Planning',
    summary: 'Initiative delivery history, open work and lead-time forecasts.',
    keywords: 'planning forecast monte carlo initiative timeline target risk history delivery time months',
    blocks: [
      {
        type: 'paragraph',
        text: 'Planning reads the board’s top-level initiatives and forecasts delivery from their own delivered history. It has three URL-addressable sections: Plan, Open initiatives and History, with a calendar-month window of 6, 12, 24 months or all recorded history.',
      },
      {
        type: 'image',
        image: 'planning',
        alt: 'The Planning view with open, delivered and delivery-time statistics above forecast, target timeline and open-initiative tables.',
        caption: 'Planning samples lead-time forecasts from delivered initiatives and compares them with target dates.',
      },
      {
        type: 'bullets',
        items: [
          'Commitment is the first delivery leaf entering Committed; delivery is the last reaching Done. Discovery options and cancelled branches are excluded.',
          'The Plan section chooses a forecast scope, shows historical open WIP, the target timeline and target-risk or gap panels.',
          'Open initiatives sorts and adds age by stage, forecast p50/p85 and chance by target; History shows monthly throughput, delivery time by month and the delivered list.',
          'Forecasts are seeded Monte Carlo trials with a minimum sample of three delivered initiatives. No manual estimates or split rates are added.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Planning is about initiative flow; use [[flow|Flow]] for card-level cycle time and [[work-map|Work map]] for who is doing what.',
      },
    ],
  },
  {
    id: 'work-map',
    group: 'views',
    title: 'Work map',
    summary: 'Who is working on which initiatives and how teams depend on each other.',
    keywords: 'work map people nodes teams dependencies discovery group program inspector list',
    blocks: [
      {
        type: 'paragraph',
        text: 'The Work map is a read-only derived reading on Team and Program boards. A Team map shows the board’s live initiatives, the people on their cards, one amber Discovery group and live external dependency chains. A Program map is team-level: contributing boards, initiatives and team-to-team dependency edges, with no person nodes.',
      },
      {
        type: 'image',
        image: 'workmap',
        alt: 'The Work map with initiative and people nodes connected by lines and an inspector listing selected work.',
        caption: 'Work map is read-only: selecting a node opens its inspector, and selections can also open the normal card drawer.',
      },
      {
        type: 'bullets',
        items: [
          'Switch between Map and List with the view toggle; both read the same workspace snapshot.',
          'A person node lists their live initiatives; a selected person’s inspector breaks Discovery down beneath each assigned person, with unassigned options under Unassigned.',
          'On a Program map, each unordered team pair draws one dependency node; its inspector splits the pair into one section per direction.',
          'Dependency lines carry a small arrowhead at the target end: external dependencies point at the blocker and program team dependencies point at the team depended on. A pair that depends both ways shows arrowheads at both ends; contribution and membership lines stay plain.',
          'Open actions open the item in the normal [[drawer|drawer]], keep the map selection in place, and dismiss when chosen again or when the map background is clicked.',
        ],
      },
    ],
  },
  {
    id: 'search',
    group: 'views',
    title: 'Search, filters and saved views',
    summary: 'Find work, narrow a board and keep the views worth returning to.',
    keywords: 'search filters quick filters saved views share link dim hide stage signals',
    blocks: [
      {
        type: 'paragraph',
        text: 'Search in a board’s Views menu is the reading of this board’s live work; the top-bar field is the jump across the workspace. The Search filter card has a query field, quick filters, searchable properties, Stage and Signals, plus saved views. Results are ordered by relevance with board order breaking ties.',
      },
      {
        type: 'image',
        image: 'search',
        alt: 'The board Search view with quick filters, typed facets and a results table with Type, Name, Status, People, Priority and Due columns.',
        caption: 'Search combines typed facets with the same quick filters the Filters drawer uses.',
      },
      {
        type: 'bullets',
        items: [
          'Quick filters are My items, Urgent, Blocked, Due soon and Unassigned. Each toggles its own facet without clearing the others.',
          'In the Filters drawer, Dim leaves non-matching cards as context but inert; Hide removes them from the lanes.',
          'A saved view remembers filters, text, board scope and the five reading choices: detail, sort, grouping, density and filter mode. Update replaces it in place; Delete confirms.',
          'Copy link to a saved view or current view writes a self-contained URL snapshot with no identity or saved entry attached.',
          'Switching boards or board views clears the active filters and query. The top-bar finder’s Search this board bridge keeps its explicit words.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Open a result to read it in the [[drawer|drawer]]. A portfolio board’s Search reads objectives, key results and periods instead of cards.',
      },
    ],
  },
  {
    id: 'archive',
    group: 'views',
    title: 'Archive',
    summary: 'Find filed-away work and restore it to the board.',
    keywords: 'archive archived cancel discard completed restore searchboard filtered',
    blocks: [
      {
        type: 'paragraph',
        text: 'Archive lists finished or abandoned work. Finished cards stay in Done until someone files them — nothing is archived automatically. The Done column header of a cards flow can archive all its live cards for that flow in one action; unfinished work is Cancel and discovery options are Discard. Cancelling and discarding can carry an optional reason in the card’s history.',
      },
      {
        type: 'bullets',
        items: [
          'Open Archive from the Views menu on a Team or Program board. Search and filter the archived list like other board work.',
          'On a cards flow, the Done column header’s archive action files all live cards in that column for that flow after confirmation; fold Done and the action stays on its strip.',
          'Restore returns an item to its previous cell, or to the stage’s first cell when that cell is gone.',
          'Archive is read-only except for Restore; archived cards and boards refuse edits and moves.',
          'An archived board from [[workspace-home|Workspace Home]] stays read-only until it is unarchived back to the live list.',
        ],
      },
    ],
  },
  {
    id: 'drawer',
    group: 'working',
    title: 'The card drawer',
    summary: 'The side panel where a card or initiative is read and edited.',
    keywords: 'drawer item panel overview relationships comments history flow sibling shelf offboard readonly mark blocked title description',
    blocks: [
      {
        type: 'paragraph',
        text: 'Choosing a card opens it in the side drawer. On a wide window it is a column beside the board; on a handheld screen it covers the screen and is a modal dialog. The drawer has four tabs: Overview, Relationships, Comments and Flow & History.',
      },
      {
        type: 'image',
        image: 'drawer',
        alt: 'A blocked card open in the side drawer with a blocker call-out, warning reason, compact overview and detail fields.',
        caption: 'The drawer puts the card’s state, fields and relationships in one place.',
      },
      {
        type: 'bullets',
        items: [
          'Overview holds the title, blocked state, description, priority, type or category, status, parent, people, tags, dates, external link, sub-tasks and exit criteria. Title and description save live, with Done or Enter to finish.',
          'Relationships shows the objective and parent chain, progress below, planned dates, Breaks down into and dependencies. There is no separate parent control there; choose the parent in Overview.',
          'Comments is the note stream, with @ mentions of people and # references to cards. Flow & History reads the card’s own moves and change log.',
          'A card on another board opens read-only here until you use Open on board. A card on an archived board is read-only too.',
          'The drawer utility row holds type, watch, Connections, More and Close. More carries duplicate, archive/cancel, and delete actions.',
        ],
      },
      {
        type: 'paragraph',
        text: 'To add or remove dependency links inside Relationships, see [[dependencies|dependencies]]. For moving the card out of the drawer, see [[moving|moving cards]].',
      },
    ],
  },
  {
    id: 'moving',
    group: 'working',
    title: 'Moving, selecting and lifting cards',
    summary: 'Drag with a mouse or finger, use the card menu, or use the drawer’s Column control.',
    keywords: 'drag drop move lift touch hold select shift bulk reorder column menu',
    blocks: [
      {
        type: 'paragraph',
        text: 'Every move goes through the same move rule, whether it is a mouse drag, a finger lift, the card menu’s Move to or the drawer’s Column control. Moving forward out of a cell checks exit criteria; the lane’s WIP policy may visualize, ask for a justification or block.',
      },
      {
        type: 'bullets',
        items: [
          'With a mouse, drag a card after a few pixels. With a finger, press and hold briefly within 10px to lift it; a normal swipe scrolls.',
          'While a card is in the air, cards recede and the cell under the pointer is the target. A forward destination with open exit criteria turns rose and reads Exit criteria open.',
          'A card dropped onto an initiative becomes its child; an initiative dropped onto another initiative moves into that cell. Its parent is set from its panel or menu.',
          'Shift-click cards to select a group. The bulk bar can move, archive, change fields or Roll up to an initiative in one write. A refused bulk change writes nothing.',
          'Use a card’s menu for Move to on a phone or keyboard. The menu is also where you set a parent or connect cards.',
        ],
      },
      {
        type: 'paragraph',
        text: 'A move may be held for a WIP reason; the recorded reason travels with the move. For layout changes during design, see [[lanes|lanes]] and [[templates|templates]].',
      },
    ],
  },
  {
    id: 'templates',
    group: 'working',
    title: 'Templates',
    summary: 'Save a board design as a reusable blueprint and make new boards from it.',
    keywords: 'template blueprint flow lane design starter duplicate create board from template',
    blocks: [
      {
        type: 'paragraph',
        text: 'A template stores a board design: its flows, typed columns, splits, WIP limits, categories and card types, without the live cards. Open Templates from the Workspace Home rail to browse the built-in blueprints or design your own.',
      },
      {
        type: 'steps',
        items: [
          'On a board, open Board settings → General and use Save as template to capture the current design.',
          'From a template card, choose Open design to edit it, or Use template to make a new board from it.',
          'The template editor uses the same lane and flow controls as a live board in Edit layout, including split, flip, WIP limits and vocabulary.',
          'A template card’s menu holds Use template, Open design, Rename, Duplicate and Delete.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Templates never contain cards or attachments. See [[lanes|lanes]] for the layout controls and [[settings|Board settings]] for vocabulary.',
      },
    ],
  },
  {
    id: 'settings',
    group: 'working',
    title: 'Board settings',
    summary: 'One stable-size tabbed dialog for a board’s identity, vocabulary and exports.',
    keywords: 'board settings general cards initiatives tags boards access export wip enforcement default type private board users',
    blocks: [
      {
        type: 'paragraph',
        text: 'Board settings opens from the Board menu in the secondary bar. Its window keeps the same size across tabs, scrolling inside each tab, so switching never moves the dialog. Team and Program boards show General, Cards, Initiatives and Tags; a Team board adds Export, a Program board adds Boards, an account Admin or board Administrator also sees Access, and a Portfolio board shows General only.',
      },
      {
        type: 'bullets',
        items: [
          'General sets the board title and description, saves the design as a template, and on a Team board sets WIP limit enforcement (visualize, justify or block).',
          'Cards manages card types, their colour and optional icon, and the default type for new cards.',
          'Initiatives manages this board’s initiative categories, their colour and icon.',
          'Tags manages the board’s tag vocabulary. Deleting a tag warns that it is removed from every card wearing it.',
          'Boards on a Program board links the workflows this board reads. Export on a Team board writes its cards as CSV.',
          'Access (board Administrators and account Admins) chooses workspace-visible or private visibility and each person’s board role: No Access, Reader, User, Manager or Administrator.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Vocabulary colours use the named preset palette; a type or category has a default icon when no custom glyph is chosen. For the building blocks these settings affect, see [[cards|cards]], [[initiatives|initiatives]] and [[lanes|lanes]].',
      },
    ],
  },
  {
    id: 'appearance',
    group: 'working',
    title: 'Appearance and theme',
    summary: 'Follow the system or choose Light or Dark for this browser.',
    keywords: 'appearance theme dark light system colour colour scheme',
    blocks: [
      {
        type: 'paragraph',
        text: 'The appearance button in the top bar steps through System, Light and Dark. On a narrow window the same choice lives under More and in the command palette as Appearance: Light, Appearance: Dark or Appearance: System.',
      },
      {
        type: 'bullets',
        items: [
          'The choice is this browser’s, not the workspace’s; an export does not carry it and resetting the demo does not change it.',
          'Every colour keeps its role in both themes, so stage colours, warnings and blocked states read the same way.',
          'The manual follows the current theme as well.',
        ],
      },
    ],
  },
  {
    id: 'collaboration',
    group: 'working',
    title: 'Accounts, roles and collaboration',
    summary: 'Sign in, invite people, work together live and know what a role allows.',
    keywords: 'account sign in invite role admin owner member viewer editor viewer collaboration presence lock lease live',
    blocks: [
      {
        type: 'paragraph',
        text: 'A self-hosted instance can offer a password, a magic link or an operator-configured OIDC identity provider. When you are signed in, the account menu holds Profile, My work, Admin (for account Admins), Help & support and Sign out. The static demo needs no account.',
      },
      {
        type: 'bullets',
        items: [
          'Account roles are Admin, Board Creator and Board Reader. Board roles are No Access, Reader, User, Manager and Administrator. Readers are strictly read-only, including no comments; Managers change layout and WIP limits; Administrators also manage board users and settings.',
          'When somebody has a card open, others see that holder and cannot edit the fields that person is editing. The card stays readable and movable.',
          'Invitations are managed in Workspace settings. An invitation link opens the account menu to finish joining.',
          'On a live instance, changes appear in other open tabs and windows without a reload; the static demo keeps the workspace in this browser.',
          'Workspace settings covers members, invitations, roles, backups, storage, webhooks and SCIM tokens for an operator.',
        ],
      },
      {
        type: 'paragraph',
        text: 'For the card itself while you work together, see the [[drawer|drawer]]. For layout and settings permissions, see [[settings|Board settings]].',
      },
    ],
  },
  {
    id: 'shortcuts',
    group: 'reference',
    title: 'Keyboard shortcuts',
    summary: 'Every keyboard path the app listens for, grouped by where it works.',
    keywords: 'keyboard shortcuts keys commands palette escape tab enter',
    blocks: [
      {
        type: 'paragraph',
        text: 'The shortcut sheet is the compact reference; it opens with ? where you are not typing, from the keyboard icon in the top bar, or from the command palette. The groups below are the same list.',
      },
      { type: 'shortcuts' },
      {
        type: 'note',
        title: 'Using a dialog',
        text: 'Escape closes the topmost layer. Tab and Shift+Tab move within a dialog rather than out to the page behind it, and focus returns to the control that opened the dialog when it closes.',
      },
      {
        type: 'paragraph',
        text: 'See [[navigation|navigation and command palette]] and [[moving|moving cards]] for the gestures the shortcuts mirror.',
      },
    ],
  },
]

/** One page by id; an unknown id falls back to the manual home. */
export function manualPage(id: string | undefined): ManualPage {
  return MANUAL_PAGES.find((page) => page.id === id) ?? MANUAL_PAGES.find((page) => page.id === MANUAL_HOME_ID)!
}

/** Parse `[[page-id|Label]]` inline wiki links into plain and linked parts. */
export function manualInlineParts(text: string): Array<{ kind: 'text'; text: string } | { kind: 'link'; target: string; label: string }> {
  const parts: Array<{ kind: 'text'; text: string } | { kind: 'link'; target: string; label: string }> = []
  const pattern = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0
    if (at > last) parts.push({ kind: 'text', text: text.slice(last, at) })
    parts.push({ kind: 'link', target: match[1], label: match[2] ?? match[1] })
    last = at + match[0].length
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) })
  return parts
}

/** Search the index by title, summary, keywords and page text. */
export function manualPagesMatching(query: string): ManualPage[] {
  const term = query.trim().toLowerCase()
  if (!term) return MANUAL_PAGES
  return MANUAL_PAGES.filter((page) => {
    const text = [
      page.title,
      page.summary,
      page.keywords,
      ...page.blocks.flatMap((block) => {
        if (block.type === 'bullets' || block.type === 'steps') return block.items
        if (block.type === 'image') return [block.caption, block.alt]
        if (block.type === 'shortcuts') return ['keyboard shortcuts keys']
        return [block.text]
      }),
    ]
      .join(' ')
      .toLowerCase()
    return text.includes(term)
  })
}
