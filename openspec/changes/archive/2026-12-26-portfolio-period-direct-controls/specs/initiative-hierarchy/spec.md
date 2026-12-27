## ADDED Requirements

### Requirement: Portfolio periods are managed directly from the read summary

A writer SHALL create, choose, edit and delete periods from the read-mode period summary without
entering Edit objectives. A period picker SHALL switch the summary when several periods exist;
**New period** SHALL create one; **Edit period** SHALL edit its name and window; **Delete period**
SHALL appear only when no objective is committed for it. With no periods yet the read summary
SHALL offer **New period**. The period toolbar SHALL show no objective cap or over-limit warning.

#### Scenario: Creating and choosing periods while reading

- **WHEN** a writer clicks **New period** on the read-mode period summary, names it and sets its window
- **THEN** the period is created and the summary shows it without entering Edit objectives
- **AND** with several periods the summary's period picker switches between them

#### Scenario: Editing and deleting empty periods while reading

- **WHEN** a writer clicks **Edit period** or **Delete period** on a period in the read-mode summary
- **THEN** the period's name and window can be saved or the empty period removed without opening Edit objectives
- **AND** Delete period is not offered for a period with a committed objective

#### Scenario: No objective commitment limit

- **WHEN** a person opens Edit objectives or puts many objectives in one period
- **THEN** no objective cap counter or over-limit warning is shown

### Requirement: Objective cards show mapped details under one Initiatives heading

Each portfolio objective card SHALL show its mapped initiatives under one **Initiatives** heading
with the mapped count. In Edit objectives the mapped initiative detail rows SHALL sit directly
under that heading with no second mapping heading.

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the card shows one Initiatives heading and its mapped detail rows beneath it
- **AND** no separate Initiatives mapping heading is drawn
