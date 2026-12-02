# Spelling-error corpus (Norvig / Birkbeck lineage)

| File | Role |
|---|---|
| `norvig-spell-errors.txt` | Misspelling → correct word map |

Downloaded from Peter Norvig’s public spelling resource:

https://norvig.com/ngrams/spell-errors.txt

This file aggregates classical spelling-error lists used in the spelling
literature (including Birkbeck / Roger Mitton lineage). We use it for the
**distance** dimension: query = misspelling, intended = correct word,
pool = intended + 49 dictionary distractors from the same file.

Do not cite as “Birkbeck alone” without noting the Norvig aggregation.
