import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { NextResponse } from 'next/server';
import { prisma } from '../../lib/prisma';

const definitionSchema = z.object({
  definition: z.string().describe('The definition of the word specifically in this context.'),
  partOfSpeech: z.string().describe('e.g., noun, verb, adjective'),
  isWordplay: z.boolean().describe('Whether the sentence uses a pun, idiom, or crossword-style misdirection.'),
});

function normalizeDefinitionRequest(item) {
  if (
    typeof item?.sentence !== 'string' ||
    item.sentence.trim() === '' ||
    typeof item?.targetWord !== 'string' ||
    item.targetWord.trim() === ''
  ) {
    return null;
  }

  return {
    sentence: item.sentence.trim(),
    targetWord: item.targetWord.trim(),
  };
}

async function generateDefinition({ sentence, targetWord }) {
  const { object } = await generateObject({
    model: google('gemini-3.5-flash-lite'),
    schema: definitionSchema,
    prompt: `Define the word "${targetWord}" strictly based on how it is used in this sentence/clue: "${sentence}"`,
  });

  return object;
}

function definitionKey({ sentence, targetWord }) {
  return `${targetWord}\0${sentence}`;
}

export async function POST(req) {
  const body = await req.json();
  const isBatchRequest = Array.isArray(body.definitions);
  const requestedDefinitions = isBatchRequest
    ? body.definitions
    : [body];

  const normalizedDefinitions = requestedDefinitions.map(normalizeDefinitionRequest);
  if (
    normalizedDefinitions.length === 0 ||
    normalizedDefinitions.some((item) => item === null)
  ) {
    return NextResponse.json(
      { error: 'A sentence and target word are required.' },
      { status: 400 },
    );
  }

  const uniqueDefinitions = Array.from(
    new Map(
      normalizedDefinitions.map((item) => [definitionKey(item), item]),
    ).values(),
  );

  const cachedDefinitions = await prisma.definition.findMany({
    where: {
      OR: uniqueDefinitions.map(({ targetWord, sentence }) => ({
        targetWord,
        sentence,
      })),
    },
  });

  const cachedDefinitionsByKey = new Map(
    cachedDefinitions.map((item) => [
      definitionKey(item),
      item,
    ]),
  );

  const missingDefinitions = uniqueDefinitions.filter(
    (item) => !cachedDefinitionsByKey.has(definitionKey(item)),
  );

  const generatedDefinitions = await Promise.all(
    missingDefinitions.map(async (item) => {
      const generated = await generateDefinition(item);

      return prisma.definition.upsert({
        where: {
          targetWord_sentence: {
            targetWord: item.targetWord,
            sentence: item.sentence,
          },
        },
        update: {},
        create: {
          targetWord: item.targetWord,
          sentence: item.sentence,
          definition: generated.definition,
          partOfSpeech: generated.partOfSpeech,
          isWordplay: generated.isWordplay,
        },
      });
    }),
  );

  const results = uniqueDefinitions.map((item) => {
    const saved = cachedDefinitionsByKey.get(definitionKey(item))
      ?? generatedDefinitions.find(
        (generated) => definitionKey(generated) === definitionKey(item),
      );

    return {
      definition: saved.definition,
      partOfSpeech: saved.partOfSpeech,
      isWordplay: saved.isWordplay,
    };
  });

  if (isBatchRequest) {
    return NextResponse.json({ definitions: results });
  }

  return NextResponse.json(results[0]);
}
