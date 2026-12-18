import React from "react";
import { useGame } from "../store";
import { Pressable, Text, ScrollView } from "react-native";
export const pages = [
  [
    "Alice’s Adventures in Wonderland",
    "Lewis Carroll",
    "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do. Once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?”",
    "So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.",
    "There was nothing so very remarkable in that. Nor did Alice think it so very much out of the way to hear the Rabbit say to itself, “Oh dear! Oh dear! I shall be late!”",
  ],
  [
    "Pride and Prejudice",
    "Jane Austen",
    "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.",
    "However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters.",
    "“My dear Mr. Bennet,” said his lady to him one day, “have you heard that Netherfield Park is let at last?”",
    "Mr. Bennet replied that he had not.",
    "“But it is,” returned she, “for Mrs. Long has just been here, and she told me all about it.”",
    "Mr. Bennet made no answer.",
    "“Do you not want to know who has taken it?” cried his wife impatiently.",
  ],
  [
    "The Wonderful Wizard of Oz",
    "L. Frank Baum",
    "Dorothy lived in the midst of the great Kansas prairies, with Uncle Henry, who was a farmer, and Aunt Em, who was the farmer’s wife. Their house was small, for the lumber to build it had to be carried by wagon many miles.",
    "There were four walls, a floor and a roof, which made one room. And this room contained a rusty looking cookstove, a cupboard for the dishes, a table, three or four chairs, and the beds. Uncle Henry and Aunt Em had a big bed in one corner, and Dorothy a little bed in another corner.",
    "There was no garret at all, and no cellar, except a small hole dug in the ground, called a cyclone cellar, where the family could go in case one of those great whirlwinds arose, mighty enough to crush any building in its path.",
  ],
];
export function Reading({ seed }: { seed: number }) {
  const { settings, patch } = useGame();
  const i = settings.book ?? seed % pages.length;
  const next = (book: number) => patch({ book });
  const [title, author, ...text] = pages[i];
  return (
    <ScrollView
      key={i}
      style={{ flex: 1, marginVertical: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Tap to read another passage"
        onPress={() => next((i + 1) % pages.length)}
        style={{ gap: 12, paddingHorizontal: 4 }}
      >
        <Text style={{ color: "#acadae", fontSize: 12, letterSpacing: 1 }}>
          {author.toUpperCase()}
        </Text>
        <Text style={{ color: "#dedbd3", fontFamily: "serif", fontSize: 22 }}>
          {title}
        </Text>
        {text.map((p) => (
          <Text
            key={p}
            style={{
              fontFamily: "serif",
              fontSize: 17,
              lineHeight: 26,
              color: "#c6c5c0",
            }}
          >
            {p}
          </Text>
        ))}
      </Pressable>
    </ScrollView>
  );
}
