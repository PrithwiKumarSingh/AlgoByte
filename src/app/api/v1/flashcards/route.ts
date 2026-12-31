import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import {
  FlashcardCreateSchema,
  FlashcardDeckCreateSchema,
  FlashcardReviewSchema,
} from "@/lib/validations/knowledge";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export function calculateFlashcardInterval(rating: number, currentInterval: number): number {
  if (rating <= 1) return 1; // Again
  if (rating === 2) return 3; // Hard
  if (rating === 3) return currentInterval >= 7 ? 15 : 7; // Good
  return 30; // Easy
}

export async function GET() {
  try {
    const user = await requireUserApi();
    const decks = await prisma.flashcardDeck.findMany({
      where: { userId: user.id },
      include: {
        cards: {
          orderBy: { nextReviewAt: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
    return ok({ decks });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const raw = await req.json();

    if (raw.kind === "deck") {
      const body = FlashcardDeckCreateSchema.parse(raw);
      const deck = await prisma.flashcardDeck.create({
        data: {
          userId: user.id,
          title: body.title,
          description: body.description ?? null,
        },
      });
      return ok({ deck }, 201);
    }

    const body = FlashcardCreateSchema.parse(raw);
    const deck = await prisma.flashcardDeck.findUnique({
      where: { id: body.deckId },
      select: { id: true, userId: true },
    });
    if (!deck || deck.userId !== user.id) {
      throw new AppError("Deck not found", 404, "NOT_FOUND");
    }

    const card = await prisma.flashcard.create({
      data: {
        deckId: body.deckId,
        userId: user.id,
        front: body.front,
        back: body.back,
        codeSnippet: body.codeSnippet ?? null,
        questionId: body.questionId ?? null,
        patternId: body.patternId ?? null,
        difficulty: body.difficulty,
      },
    });
    return ok({ card }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = FlashcardReviewSchema.parse(await req.json());

    const card = await prisma.flashcard.findUnique({
      where: { id: body.flashcardId },
    });
    if (!card || card.userId !== user.id) {
      throw new AppError("Flashcard not found", 404, "NOT_FOUND");
    }

    const nextInterval = calculateFlashcardInterval(body.rating, card.intervalDays);
    const nextReviewAt = new Date(Date.now() + nextInterval * 86_400_000);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.flashcardReview.create({
        data: {
          flashcardId: card.id,
          userId: user.id,
          rating: body.rating,
          nextInterval,
        },
      });

      return tx.flashcard.update({
        where: { id: card.id },
        data: {
          intervalDays: nextInterval,
          nextReviewAt,
          reviewCount: { increment: 1 },
        },
      });
    });

    return ok({ card: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
