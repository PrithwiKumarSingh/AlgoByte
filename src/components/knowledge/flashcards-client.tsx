"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Play, Plus } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  codeSnippet: string | null;
  difficulty: string;
  intervalDays: number;
  reviewCount: number;
}

interface DeckItem {
  id: string;
  title: string;
  description: string | null;
  cards: FlashcardItem[];
}

export function FlashcardsClient() {
  const queryClient = useQueryClient();
  const [deckTitle, setDeckTitle] = useState("");
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");

  // Review session
  const [reviewQueue, setReviewQueue] = useState<FlashcardItem[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["flashcards"],
    queryFn: async () => {
      const res = await fetch("/api/v1/flashcards");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed");
      return json.data.decks as DeckItem[];
    },
  });

  const decks = data ?? [];
  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? decks[0] ?? null;
  const currentCard = reviewQueue[reviewIdx] ?? null;

  async function submitRating(rating: number) {
    if (!currentCard) return;
    await fetch("/api/v1/flashcards", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flashcardId: currentCard.id, rating }),
    });
    queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    if (reviewIdx + 1 < reviewQueue.length) {
      setReviewIdx((i) => i + 1);
      setRevealed(false);
    } else {
      setReviewing(false);
    }
  }

  useEffect(() => {
    if (!reviewing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        submitRating(Number(e.key));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function handleCreateDeck(e: React.FormEvent) {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    await fetch("/api/v1/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "deck", title: deckTitle.trim() }),
    });
    setDeckTitle("");
    queryClient.invalidateQueries({ queryKey: ["flashcards"] });
  }

  async function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDeck || !front.trim() || !back.trim()) return;
    await fetch("/api/v1/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deckId: activeDeck.id,
        front: front.trim(),
        back: back.trim(),
        codeSnippet: codeSnippet.trim() || null,
      }),
    });
    setFront("");
    setBack("");
    setCodeSnippet("");
    queryClient.invalidateQueries({ queryKey: ["flashcards"] });
  }

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <form onSubmit={handleCreateDeck} className="flex gap-2">
          <input
            type="text"
            value={deckTitle}
            onChange={(e) => setDeckTitle(e.target.value)}
            placeholder="Create flashcard deck (e.g. Sliding Window Edge Cases)"
            className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" />
            Create Deck
          </Button>
        </form>
      </Card>

      {reviewing && currentCard && (
        <Card className="border-[var(--accent-primary)] p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>
              Card {reviewIdx + 1} of {reviewQueue.length} · Space to flip · Keys 1-4 to rate
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setReviewing(false)}
            >
              Exit Review
            </Button>
          </div>
          <div className="rounded-lg bg-[var(--bg-secondary)] p-5">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {currentCard.front}
            </p>
            {revealed && (
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4 space-y-2">
                <p className="text-xs text-[var(--text-secondary)]">
                  {currentCard.back}
                </p>
                {currentCard.codeSnippet && (
                  <pre className="overflow-x-auto rounded bg-[var(--bg-tertiary)] p-3 font-mono text-xs">
                    {currentCard.codeSnippet}
                  </pre>
                )}
              </div>
            )}
          </div>
          {!revealed ? (
            <Button type="button" size="sm" onClick={() => setRevealed(true)}>
              Reveal Answer
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => submitRating(1)}>
                1 · Again (1d)
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => submitRating(2)}>
                2 · Hard (3d)
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => submitRating(3)}>
                3 · Good (7-15d)
              </Button>
              <Button type="button" size="sm" onClick={() => submitRating(4)}>
                4 · Easy (30d)
              </Button>
            </div>
          )}
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading decks...
        </Card>
      ) : decks.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No flashcard decks yet"
          description="Create a deck above to start manual active-recall DSA flashcards."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-2">
            {decks.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDeckId(d.id)}
                className={`w-full rounded-lg border p-3.5 text-left cursor-pointer ${
                  activeDeck?.id === d.id
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{d.title}</span>
                  <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                    {d.cards.length}
                  </Badge>
                </div>
              </button>
            ))}
          </div>

          {activeDeck && (
            <Card className="p-5 space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{activeDeck.title}</h2>
                <Button
                  type="button"
                  size="sm"
                  disabled={activeDeck.cards.length === 0}
                  onClick={() => {
                    setReviewQueue(activeDeck.cards);
                    setReviewIdx(0);
                    setRevealed(false);
                    setReviewing(true);
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Review Deck ({activeDeck.cards.length})
                </Button>
              </div>

              <form onSubmit={handleCreateCard} className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <input
                  type="text"
                  required
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="Front (Question / Prompt)"
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  placeholder="Back (Answer / Intuition)"
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
                />
                <textarea
                  rows={2}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Optional code snippet"
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
                />
                <Button type="submit" size="sm" variant="outline">
                  <Plus className="h-3.5 w-3.5" />
                  Add Card
                </Button>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
