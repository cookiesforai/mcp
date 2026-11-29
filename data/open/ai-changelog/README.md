# AI changelog from CookiesForAI

A table of dated changes to AI tools and models: shutdowns, renames, acquisitions, access changes, replacements, model retirements, launches and new features. One row per change, each with the maker's own source pages.

- Rows: 95
- Date of the data: 26 November 2026
- Files: `ai-changelog.csv` (flat) and `ai-changelog.json` (grouped)
- Source page: https://cookiesforai.app/ai-changelog
- Rows by kind: access 11, acquired 24, country 2, feature 15, launch 10, model-retired 7, renamed 10, replaced 10, shut-down 6
- Newest change date: 25 November 2026. Oldest: 15 January 2025.

## Columns

The CSV is UTF-8 with CRLF line endings. A value with a comma, a quote or a line break is quoted. A list is joined with `; `. Empty means we have no value (see the limits). Rows are sorted newest first. The JSON file has the same facts, grouped (subject, sources, pricing), with a missing value written as `null`.

| Column | Meaning | Example |
|---|---|---|
| `id` | Stable id of the change: date, subject and kind. It is also the anchor on the AI changelog page. | `2026-11-25-mellum2-1-instruct-launch` |
| `url` | Link to this change on the AI changelog page. | `https://cookiesforai.app/ai-changelog#2026-11-25-mellum2-1-instruct...` |
| `date` | Day the change took effect or was announced, as the maker's source states it (YYYY-MM-DD). | `2026-11-25` |
| `approx` | `true` when the source gives the day only roughly. | `false` |
| `kind` | `shut-down`, `renamed`, `acquired`, `replaced`, `access`, `model-retired`, `launch`, `feature`, `license`, `country` or `price`. | `launch` |
| `kind_label` | Plain label for the kind. | `Launched` |
| `subject_name` | The tool or model the change is about. | `Mellum2.1 Instruct` |
| `subject_type` | `tool` or `model`. | `model` |
| `maker` | The company that makes it. | `JetBrains` |
| `subject_website` | The subject's website. | `https://blog.jetbrains.com/` |
| `subject_page_url` | Our page about this subject. Empty when it has none. | `https://cookiesforai.app/ai-changelog/tools/mellum2-1-instruct` |
| `what` | One plain line saying what changed, taken from the maker's text. | `Mellum2.1 Instruct was released as a sibling of Mellum2.1 Thinking,...` |
| `source_names` | Names of the maker's source pages, joined with `; `. | `JetBrains AI blog` |
| `source_urls` | Addresses of those pages in the same order, joined with `; `. | `https://blog.jetbrains.com/ai/2026/11/mellum2-1-instruct-is-out-bri...` |
| `pricing_checked` | For `price` changes only: the day we read the maker's pricing page. Empty otherwise. | (always empty in this version) |
| `pricing_url` | For `price` changes only: that pricing page. Empty otherwise. | (always empty in this version) |
| `checked` | The most recent day we re-read the cited pages (YYYY-MM-DD). | `2026-11-26` |
| `changed_at` | When the entry was added or its text last changed (ISO 8601 with offset). | `2026-11-26T19:54:08+01:00` |

## How the data is collected and checked

Each change is one record file on the site. A record names one subject, one kind of change and one line saying what changed, written only from the maker's own pages, and it lists those pages as sources. Press articles are not used as sources. A script re-reads the source links and sets the `checked` date when they answer. A price change must also carry the maker's pricing page and the day we read it.

## Known limits

- This is a log of changes we recorded. It is not complete, and it is not a list of everything that happened in AI.
- `date` is the day the maker's source gives. When the source says only "around" a day, `approx` is `true`.
- `checked` is the most recent day we re-read the cited pages. Every row has a value.
- `pricing_checked` and `pricing_url` are empty unless the kind is `price`. This version has no price rows, so both columns are empty.
- `subject_page_url` is empty when we have no page about the subject.
- `what` is one line. It is a summary of the maker's text, so read the source for the full wording.
- A change is dated by the maker's announcement. Later reversals are only in the log if we recorded them.

## How to cite

> CookiesForAI. *AI changelog (dataset)*. 26 November 2026. https://cookiesforai.app/ai-changelog. CC BY 4.0.

Please link to https://cookiesforai.app/ai-changelog when you use the data.

## Licence

Our text and data: CC BY 4.0, credit cookiesforai.app. Each listed item keeps its own license.

CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
