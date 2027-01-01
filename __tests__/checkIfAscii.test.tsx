import { expect, test } from 'vitest'
import { checkIfAscii } from '@/lib/exif'

test('Check if string of punctuation is ascii', () => {
  expect(checkIfAscii("`$%#(!)")).toBe(true);
})

test('Check if string of common non ASCII chars are not ascii', () => {
  expect(checkIfAscii("¥£…é")).toBe(false);
})

test('Check if string of common non ASCII chars mixed with ascii chars is not ascii', () => {
  expect(checkIfAscii("`2¥£…aé3a")).toBe(false);
})

test('Check if string of common ASCII chars including spaces is ascii', () => {
  expect(checkIfAscii("Nikon F3")).toBe(true);
})