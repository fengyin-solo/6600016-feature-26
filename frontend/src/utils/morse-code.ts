const LETTERS: Record<string, string> = {
  'A': '.-',    'B': '-...',  'C': '-.-.',  'D': '-..',   'E': '.',
  'F': '..-.',  'G': '--.',   'H': '....',  'I': '..',    'J': '.---',
  'K': '-.-',   'L': '.-..',  'M': '--',    'N': '-.',    'O': '---',
  'P': '.--.',  'Q': '--.-',  'R': '.-.',   'S': '...',   'T': '-',
  'U': '..-',   'V': '...-',  'W': '.--',   'X': '-..-',  'Y': '-.--',
  'Z': '--..',
}

const NUMBERS: Record<string, string> = {
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
}

const SYMBOLS: Record<string, string> = {
  '.': '.-.-.-',  ',': '--..--',  '?': '..--..',  '!': '-.-.--',
  '/': '-..-.',   '(': '-.--.',   ')': '-.--.-',  '&': '.-...',
  ':': '---...',  ';': '-.-.-.',  '=': '-...-',   '+': '.-.-.',
  '-': '-....-',  '_': '..--.-',  '"': '.-..-.',  '$': '...-..-',
  '@': '.--.-.',
}

export const MORSE_TABLE: Record<string, string> = {
  ...LETTERS,
  ...NUMBERS,
  ...SYMBOLS,
  ' ': '/',
}

export const MORSE_CATEGORIES = {
  all: { label: '全部', data: MORSE_TABLE },
  letters: { label: '字母', data: LETTERS },
  numbers: { label: '数字', data: NUMBERS },
  symbols: { label: '符号', data: SYMBOLS },
} as const

export type MorseCategory = keyof typeof MORSE_CATEGORIES

export const REVERSE_TABLE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_TABLE).map(([k, v]) => [v, k])
)

export function textToMorse(text: string): string {
  return text.toUpperCase().split('').map(c => MORSE_TABLE[c] || '').join(' ')
}

export function morseToText(morse: string): string {
  return morse.split(' ').map(code => REVERSE_TABLE[code] || '').join('')
}
