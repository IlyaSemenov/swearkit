# Evaluation of match spans

The evaluation scores whether a detector flags a text, not whether it finds the right words at the right positions.
[Toxic Spans](https://github.com/ipavlopoulos/toxic_spans/tree/beaf170538df8275c3447b2e26070f2f82e55272) has character offsets of toxic spans in 11,006 comments under CC0, with the type `profane/obscene` for some of them, which could score the positions of matches against those of human annotators.

## To find out

- How many of the spans of the type `profane/obscene` cover a single word, and whether the annotators marked insults too, as the Jigsaw labels do.
