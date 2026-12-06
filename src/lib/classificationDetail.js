// 未仕訳の候補ボタンに出す「分類２・分類３」の情報を決める純関数（2026-12-06新設）。
// 本人の指摘：「候補がどの分類か（分類１・２・３）が分からないから選べない」。
// 従来は (取引先|分類１) が journal_classification_map に無いと何も表示しなかったため、
// 約半数の候補で補助表示が空になっていた。
//
// 重要：年間集計（AnnualClassificationSummary の resolveClassification）は
// (取引先|分類１) が無いと「未対応」として扱う。つまり他の取引先の登録を流用して表示しても、
// 確定後の集計ではその値にならない。そのため other-* は「この取引先では未登録」であることを
// 呼び出し側が必ず明示する前提（kind で区別して返す）。
//
// kind:
//   'exact'          この取引先の登録あり
//   'other-unique'   この取引先には無いが、他の取引先の登録は分類２・３が全て一致
//   'other-conflict' この取引先には無く、他の取引先の登録で分類２・３が食い違う
//   'none'           どこにも登録なし
export function describeClassification({ institution, classification1, exactMap, rowsByClassification1 }) {
  const exact = exactMap?.get(`${institution}|${classification1}`)
  if (exact) {
    return {
      kind: 'exact',
      classification2: exact.classification_2 || '',
      classification3: exact.classification_3 || '',
      variants: [],
    }
  }
  const rows = (rowsByClassification1?.get(classification1) || []).filter(r => r.institution !== institution)
  if (rows.length === 0) {
    return { kind: 'none', classification2: '', classification3: '', variants: [] }
  }
  const variants = rows.map(r => ({
    institution: r.institution,
    classification2: r.classification_2 || '',
    classification3: r.classification_3 || '',
  }))
  const distinct = new Set(variants.map(v => `${v.classification2}\u0000${v.classification3}`))
  if (distinct.size === 1) {
    return {
      kind: 'other-unique',
      classification2: variants[0].classification2,
      classification3: variants[0].classification3,
      variants,
    }
  }
  return { kind: 'other-conflict', classification2: '', classification3: '', variants }
}

// other-conflict の表示用：先頭 limit 件と、省略した残り件数を返す。
export function limitVariants(variants, limit = 2) {
  const shown = variants.slice(0, limit)
  return { shown, rest: variants.length - shown.length }
}
