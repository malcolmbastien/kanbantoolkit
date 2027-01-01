/* global document, window, matchMedia */

// Vanilla JS on purpose: the playground is a probe for timing and feel, not a second app. Each
// demo owns its own small state and reset, and the header controls scale every duration at once.

const root = document.documentElement
const speedInput = document.querySelector('#speed')
const speedOutput = document.querySelector('#speed-output')
const reduceInput = document.querySelector('#reduce-motion')

const BASE_DURATIONS = {
  settle: 180,
  drop: 140,
  drawer: 180,
  menu: 120,
  state: 160,
  stamp: 180,
  progress: 300,
}

function applySpeed() {
  const speed = Number(speedInput.value) || 1
  speedOutput.textContent = `${speed}×`
  for (const [name, base] of Object.entries(BASE_DURATIONS)) {
    root.style.setProperty(`--${name}`, `${Math.round(base / speed)}ms`)
  }
}

speedInput.addEventListener('input', applySpeed)
applySpeed()

// Start at the visitor's OS preference; the checkbox lets them compare both directions here.
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
reduceInput.checked = motionPreference.matches
root.dataset.reduceMotion = String(reduceInput.checked)
reduceInput.addEventListener('change', () => {
  root.dataset.reduceMotion = String(reduceInput.checked)
})
motionPreference.addEventListener?.('change', (event) => {
  reduceInput.checked = event.matches
  root.dataset.reduceMotion = String(event.matches)
})

function createCard({ kicker, title, meta }) {
  const card = document.createElement('article')
  card.className = 'mini-card'

  const kickerEl = document.createElement('span')
  kickerEl.className = 'card-kicker'
  kickerEl.textContent = kicker

  const titleEl = document.createElement('strong')
  titleEl.textContent = title

  const metaEl = document.createElement('span')
  metaEl.className = 'card-meta'
  metaEl.textContent = meta

  card.append(kickerEl, titleEl, metaEl)
  return card
}

function replay(element, className) {
  element.classList.remove(className)
  // Force the animation to restart even when the class was just on the same element.
  void element.offsetWidth
  element.classList.add(className)
}

// ---- 01 · new item settle -------------------------------------------------

const newList = document.querySelector('[data-new-list]')
const newCount = document.querySelector('[data-new-count]')
const newIdeas = [
  { kicker: 'Story', title: 'Refine onboarding checklist', meta: 'New · just now' },
  { kicker: 'Bug', title: 'Audit export retries', meta: 'New · just now' },
  { kicker: 'Story', title: 'Show due day on phone row', meta: 'New · just now' },
  { kicker: 'Spike', title: 'Evaluate search ranking', meta: 'New · just now' },
]
let newIdeaIndex = 0

function initialNewCards() {
  return [
    { kicker: 'Story', title: 'Ship usage billing', meta: 'Due 12 Mar' },
    { kicker: 'Bug', title: 'Cache pricing lookups', meta: 'Due 20 Mar' },
  ]
}

function updateNewCount() {
  const count = newList.children.length
  newCount.textContent = `${count} ${count === 1 ? 'item' : 'items'}`
}

function resetNew() {
  newIdeaIndex = 0
  newList.replaceChildren(...initialNewCards().map(createCard))
  updateNewCount()
}

document.querySelector('[data-add-card]').addEventListener('click', () => {
  const idea = newIdeas[newIdeaIndex % newIdeas.length]
  newIdeaIndex += 1
  const card = createCard(idea)
  card.classList.add('is-entering')
  newList.prepend(card)
  updateNewCount()
})
document.querySelector('[data-reset-new]').addEventListener('click', resetNew)
resetNew()

// ---- 02 · drop settle ------------------------------------------------------

let draggedCard = null
let dragCardId = 0

const doingList = document.querySelector('[data-drop-list="doing"]')
const doneList = document.querySelector('[data-drop-list="done"]')
const dropNextButton = document.querySelector('[data-drop-next]')

function createDragCard({ title, meta }) {
  const card = createCard({ kicker: 'Card', title, meta })
  card.dataset.dragCard = ''
  card.dataset.cardId = `drop-${++dragCardId}`
  card.draggable = true

  const topLine = document.createElement('span')
  topLine.className = 'card-topline'
  const kicker = card.querySelector('.card-kicker')
  const grip = document.createElement('span')
  grip.className = 'drag-grip'
  grip.setAttribute('aria-hidden', 'true')
  grip.textContent = '⋮⋮'
  kicker.replaceWith(topLine)
  topLine.append(kicker, grip)

  card.addEventListener('dragstart', (event) => {
    draggedCard = card
    card.classList.add('is-dragging')
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', card.dataset.cardId)
  })
  card.addEventListener('dragend', () => {
    card.classList.remove('is-dragging')
    draggedCard = null
    for (const zone of document.querySelectorAll('[data-dropzone]')) zone.classList.remove('is-over')
  })
  return card
}

function updateDropButton() {
  dropNextButton.disabled = doingList.children.length === 0
}

function moveDragCard(card, targetList) {
  targetList.append(card)
  replay(card, 'is-settling')
  updateDropButton()
}

for (const zone of document.querySelectorAll('[data-dropzone]')) {
  const list = zone.querySelector('[data-drop-list]')
  zone.addEventListener('dragover', (event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    zone.classList.add('is-over')
  })
  zone.addEventListener('dragleave', (event) => {
    if (!zone.contains(event.relatedTarget)) zone.classList.remove('is-over')
  })
  zone.addEventListener('drop', (event) => {
    event.preventDefault()
    zone.classList.remove('is-over')
    if (draggedCard) moveDragCard(draggedCard, list)
  })
}

function resetDrop() {
  dragCardId = 0
  doingList.replaceChildren()
  doneList.replaceChildren()
  const doing = createDragCard({ title: 'Wire up the API call', meta: 'Due 2 Apr' })
  const done = createDragCard({ title: 'Tighten card headers', meta: 'Done yesterday' })
  doingList.append(doing)
  doneList.append(done)
  updateDropButton()
}

dropNextButton.addEventListener('click', () => {
  const first = doingList.querySelector('[data-drag-card]')
  if (first) moveDragCard(first, doneList)
})
document.querySelector('[data-reset-drop]').addEventListener('click', resetDrop)
resetDrop()

// ---- 03 · drawer & menu overlays ------------------------------------------

const drawer = document.querySelector('[data-drawer]')
const scrim = document.querySelector('[data-drawer-scrim]')
const drawerTrigger = document.querySelector('[data-open-drawer]')
const menuTrigger = document.querySelector('[data-menu-trigger]')
const menu = document.querySelector('[data-menu]')

function closeMenu() {
  menu.hidden = true
  menuTrigger.setAttribute('aria-expanded', 'false')
}

function closeDrawer() {
  drawer.hidden = true
  scrim.hidden = true
  drawerTrigger.setAttribute('aria-expanded', 'false')
}

function openMenu() {
  closeDrawer()
  menu.hidden = false
  menuTrigger.setAttribute('aria-expanded', 'true')
}

function openDrawer() {
  closeMenu()
  drawer.hidden = false
  scrim.hidden = false
  drawerTrigger.setAttribute('aria-expanded', 'true')
}

drawerTrigger.addEventListener('click', openDrawer)
document.querySelector('[data-close-drawer]').addEventListener('click', closeDrawer)
scrim.addEventListener('click', closeDrawer)
document.querySelector('[data-close-overlays]').addEventListener('click', () => {
  closeDrawer()
  closeMenu()
})

menuTrigger.addEventListener('click', (event) => {
  event.stopPropagation()
  if (menu.hidden) openMenu()
  else closeMenu()
})
for (const item of document.querySelectorAll('[data-menu-item]')) {
  item.addEventListener('click', closeMenu)
}
document.addEventListener('pointerdown', (event) => {
  if (menu.hidden) return
  if (menu.contains(event.target) || menuTrigger.contains(event.target)) return
  closeMenu()
})
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (!menu.hidden) {
    closeMenu()
    menuTrigger.focus()
  } else if (!drawer.hidden) {
    closeDrawer()
    drawerTrigger.focus()
  }
})

// ---- 04 · blocked callout --------------------------------------------------

const blockCard = document.querySelector('[data-block-card]')
const blockCallout = document.querySelector('[data-block-callout]')
const blockToggle = document.querySelector('[data-toggle-block]')
let blocked = false

function setBlocked(next) {
  blocked = next
  blockCard.toggleAttribute('data-blocked', blocked)
  blockCallout.setAttribute('aria-hidden', String(!blocked))
  blockToggle.setAttribute('aria-pressed', String(blocked))
  blockToggle.textContent = blocked ? 'Unblock' : 'Mark blocked'
}

blockToggle.addEventListener('click', () => setBlocked(!blocked))
document.querySelector('[data-reset-block]').addEventListener('click', () => setBlocked(false))
setBlocked(false)

// ---- 05 · done stamp -------------------------------------------------------

const doneCard = document.querySelector('[data-done-card]')
const completeButton = document.querySelector('[data-complete-card]')

function playDone() {
  doneCard.removeAttribute('data-done')
  void doneCard.offsetWidth
  doneCard.setAttribute('data-done', '')
  completeButton.textContent = 'Replay completion'
}

function resetDone() {
  doneCard.removeAttribute('data-done')
  completeButton.textContent = 'Complete card'
}

completeButton.addEventListener('click', playDone)
document.querySelector('[data-reset-done]').addEventListener('click', resetDone)
resetDone()

// ---- 06 · progress changes -------------------------------------------------

const progressBar = document.querySelector('[data-progress-bar]')
const progressPercent = document.querySelector('[data-progress-percent]')
const progressMeta = document.querySelector('[data-progress-meta]')
const advanceProgress = document.querySelector('[data-advance-progress]')
const progressSegments = {
  committed: progressBar.querySelector('[data-seg="committed"]'),
  progress: progressBar.querySelector('[data-seg="progress"]'),
  done: progressBar.querySelector('[data-seg="done"]'),
}
const TOTAL_CARDS = 4
const progressSteps = [
  { committed: 2, progress: 1, done: 1 },
  { committed: 2, progress: 0, done: 2 },
  { committed: 1, progress: 1, done: 2 },
  { committed: 1, progress: 0, done: 3 },
  { committed: 0, progress: 1, done: 3 },
  { committed: 0, progress: 0, done: 4 },
]
let progressIndex = 0

function renderProgress(instant = false) {
  const counts = progressSteps[progressIndex]
  if (instant) progressBar.classList.add('is-instant')
  for (const [name, segment] of Object.entries(progressSegments)) {
    segment.style.width = `${(counts[name] / TOTAL_CARDS) * 100}%`
  }
  if (instant) {
    void progressBar.offsetWidth
    progressBar.classList.remove('is-instant')
  }
  const percent = Math.round((counts.done / TOTAL_CARDS) * 100)
  progressPercent.textContent = `${percent}%`
  progressBar.setAttribute('aria-label', `${percent} percent done`)
  progressMeta.textContent = `${counts.committed} committed · ${counts.progress} in progress · ${counts.done} done`
  advanceProgress.disabled = progressIndex === progressSteps.length - 1
}

advanceProgress.addEventListener('click', () => {
  if (progressIndex >= progressSteps.length - 1) return
  progressIndex += 1
  renderProgress()
})
document.querySelector('[data-reset-progress]').addEventListener('click', () => {
  progressIndex = 0
  renderProgress(true)
})
renderProgress(true)

// ---- header reset ----------------------------------------------------------

document.querySelector('#reset-all').addEventListener('click', () => {
  resetNew()
  resetDrop()
  closeDrawer()
  closeMenu()
  setBlocked(false)
  resetDone()
  progressIndex = 0
  renderProgress(true)
})
