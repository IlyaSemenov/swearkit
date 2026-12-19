// Reads real-world comments with labels of human annotators, which the comparison measures detectors on beyond hand-selected samples.

import { readCachedText } from "./cache"
import { parseCsv } from "./csv"

/** Labelled comments: those that annotators labelled obscene, and those that they labelled with no kind of toxicity. */
export interface LabelledComments {
  obscene: string[]
  clean: string[]
}

/** The number of comments of each label that the comparison reads, the first ones in the order of the file. */
const sampleSize = 2000

/**
 * Returns comments of Wikipedia talk pages from the training set of the Jigsaw Toxic Comment Classification Challenge, downloading it from a mirror to the cache on the first run.
 *
 * Annotators labelled each comment as toxic, severely toxic, obscene, threatening, insulting, or hateful; the labels are noisy, and a comment without any of them may still contain mild profanity.
 */
export async function readJigsawComments(): Promise<LabelledComments> {
  const text = await readCachedText(
    "comments/jigsaw-toxic-comments-train.csv",
    "https://huggingface.co/datasets/thesofakillers/jigsaw-toxic-comment-classification-challenge/resolve/50f3c926ec8c07b440cb17b55d8cd80e8484497e/train.csv",
    "bd4084611bd27c939ba98e5e63bc3e5a2c1a4e99477dcba46c829e4c986c429d",
  )
  const labels = ["toxic", "severe_toxic", "obscene", "threat", "insult", "identity_hate"]
  const comments: LabelledComments = { obscene: [], clean: [] }
  for (const record of parseCsv(text)) {
    const kind =
      record.obscene === "1"
        ? "obscene"
        : labels.every(label => record[label] === "0")
          ? "clean"
          : undefined
    if (kind && comments[kind].length < sampleSize) comments[kind].push(record.comment_text!)
    if (comments.obscene.length === sampleSize && comments.clean.length === sampleSize) break
  }
  return comments
}
