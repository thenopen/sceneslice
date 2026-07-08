/**
 * 대본을 장면 단위로 결정론적으로 분할하는 모듈.
 * LLM에 텍스트 발췌를 맡기지 않고 코드에서 분할하므로
 * 원문 누락·중복이 발생하지 않는다.
 */

/** 한 장면 텍스트의 최소 길이(자). 이보다 짧으면 인접 문장과 병합한다. */
const MIN_SCENE_CHARS = 20;
/** 한 장면 텍스트의 목표 최대 길이(자). 이 길이를 넘기며 병합하지 않는다. */
const MAX_SCENE_CHARS = 110;
/** LLM 청크 하나에 담는 최대 장면 수 */
const MAX_UNITS_PER_CHUNK = 12;
/** LLM 청크 하나에 담는 최대 글자 수 */
const MAX_CHARS_PER_CHUNK = 2400;

/**
 * 한국어/영어 혼용 텍스트를 문장 단위로 분할한다.
 * - 마침표·느낌표·물음표·말줄임표 뒤에서 분할
 * - 소수점(3.5), 숫자 나열은 분할하지 않음
 * - 문장부호 뒤에 공백 없이 다음 문장이 붙은 경우("~했다.그리고")도 처리
 * - 닫는 따옴표·괄호는 앞 문장에 붙인다
 */
export function splitSentences(text: string): string[] {
  const normalized = text
    // 문장부호 뒤에 공백 없이 한글/영문/여는따옴표가 붙으면 공백 삽입 (소수점 등 숫자는 제외)
    .replace(/([.!?…])(?=[가-힣A-Za-z"'“‘(])/g, '$1 ');

  const sentences = normalized
    .split(/(?<=[.!?…？！。]["'”’)\]]?)\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  return sentences;
}

/**
 * 대본 전체를 장면 텍스트 단위로 분할한다.
 * - 줄바꿈(문단)은 하드 경계: 문단을 넘어 병합하지 않는다
 * - 너무 짧은 문장은 같은 문단의 인접 문장과 병합해 흐름을 매끄럽게 한다
 * - MAX_SCENE_CHARS를 초과하는 병합은 하지 않는다 (단일 긴 문장은 그대로 유지)
 */
export function buildSceneUnits(script: string): string[] {
  const paragraphs = script
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const units: string[] = [];

  for (const paragraph of paragraphs) {
    const sentences = splitSentences(paragraph);
    let current = '';

    for (const sentence of sentences) {
      if (!current) {
        current = sentence;
        continue;
      }
      const merged = `${current} ${sentence}`;
      // 현재 단위가 아직 짧으면 병합, 목표 길이를 넘기면 새 장면 시작
      if (current.length < MIN_SCENE_CHARS && merged.length <= MAX_SCENE_CHARS) {
        current = merged;
      } else {
        units.push(current);
        current = sentence;
      }
    }

    if (current) {
      // 문단 끝의 짧은 꼬리 문장은 직전 장면에 붙인다 (같은 문단 내에서만)
      const prev = units[units.length - 1];
      const prevInSameParagraph =
        prev !== undefined && paragraph.includes(prev.slice(0, 20));
      if (
        current.length < MIN_SCENE_CHARS &&
        prevInSameParagraph &&
        `${prev} ${current}`.length <= MAX_SCENE_CHARS
      ) {
        units[units.length - 1] = `${prev} ${current}`;
      } else {
        units.push(current);
      }
    }
  }

  return units;
}

export interface SceneChunk {
  /** 전체 장면 배열에서 이 청크의 시작 인덱스 */
  startIndex: number;
  units: string[];
}

/**
 * 장면 단위 배열을 LLM 호출용 청크로 묶는다.
 * 장면 수와 글자 수 모두 상한을 걸어 응답 잘림을 방지한다.
 */
export function chunkSceneUnits(units: string[]): SceneChunk[] {
  const chunks: SceneChunk[] = [];
  let current: string[] = [];
  let currentChars = 0;
  let startIndex = 0;

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const wouldOverflow =
      current.length >= MAX_UNITS_PER_CHUNK ||
      (current.length > 0 && currentChars + unit.length > MAX_CHARS_PER_CHUNK);

    if (wouldOverflow) {
      chunks.push({ startIndex, units: current });
      current = [];
      currentChars = 0;
      startIndex = i;
    }
    current.push(unit);
    currentChars += unit.length;
  }

  if (current.length > 0) {
    chunks.push({ startIndex, units: current });
  }

  return chunks;
}
