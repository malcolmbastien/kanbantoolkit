# brand Specification

## Purpose

Defines the single Kanban Toolkit brand mark shared by the browser tab, the app's bars and door,
and the public site.

## Requirements

### Requirement: One brand mark is shared by the app, the site and the browser tab

Kanban Toolkit SHALL use one brand mark everywhere it appears: the browser tab's favicon, the wide
top bar beside the product name, the narrow top bar's workspace-home button, the sign-in and
first-run door, and the public site's header. Every surface SHALL render the same `/favicon.svg`
asset, not a substitute glyph or recoloured variant.

#### Scenario: The browser tab and the app's top bar

- **WHEN** a person opens the app on a wide window
- **THEN** the document favicon points at `/favicon.svg`
- **AND** the top bar's brand button renders that same image beside Kanban Toolkit

#### Scenario: The narrow top bar

- **WHEN** the same app is shown in a narrow window
- **THEN** its top bar's home control renders the same `/favicon.svg` mark

#### Scenario: An instance's sign-in door

- **WHEN** an instance shows its sign-in screen
- **THEN** the Kanban Toolkit heading renders the same `/favicon.svg` mark

#### Scenario: The public site

- **WHEN** a person reads any public site page
- **THEN** its header brand renders the same `/favicon.svg` image as the browser favicon

### Requirement: The workspace-home brand control has no outline

On the workspace dashboard, the Kanban Toolkit brand control SHALL NOT draw an outline or ring around its logo and product name in either top bar. It SHALL keep only its subtle active surface fill.

#### Scenario: Wide workspace dashboard

- **WHEN** a person opens Workspace Home on a wide window
- **THEN** the brand button has the active surface fill and no ring outline

#### Scenario: Narrow workspace dashboard

- **WHEN** the same workspace opens in a narrow window
- **THEN** the brand icon button has the active surface fill and no ring outline
