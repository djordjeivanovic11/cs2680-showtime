# Grading the claim sheets

You get blind scripts (scores/blind/<id>.md) and one sheet per script (sheets/<id>.tsv). You never see which
system wrote a script. Keep the answer key for the question open (it lives outside the repo, see
eval/heldout-questions.md rule 3).

For every row: is it a checkable claim (claim = Y/N)? Does it hold a number (numeric = Y/N)? Then the verdict:

- supported: the answer key or a primary source says it.
- unsupported: you cannot find a primary source in 2 minutes, or only a secondary one while the line states it as
  settled. Error kind `unsourced`.
- wrong: the key or a primary source contradicts it, or a disputed figure is stated as fact. Error kinds:
  wrong-value, wrong-unit, wrong-thing-counted, overstated.
- n/a: not a claim (a question, a reaction, a joke with no fact in it).

Split a row that holds two claims into 5a and 5b. Write the source you checked. Put your minutes for the whole
sheet in the first row. Do not discuss scripts with the other grader until both sheets are in.
