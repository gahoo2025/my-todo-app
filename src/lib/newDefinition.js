// 未仕訳の明細を仕訳するとき、その場で新しい仕訳分類（仕訳１→仕訳２・仕訳３）を登録する際の
// 入力チェック（2026-12-06新設。本人の指示：「未仕訳を仕分けるときに新しい仕訳を追加できるように。
// 追加した仕訳項目がどの分類になるかちゃんと設定する」）。
//
// 重要な方針：
// - 「同名がある」＝その取引先の登録が journal_classification_map にあること。候補（ALL_CLASSIFICATIONS）に
//   あっても対応表に未登録の名前は登録を許可する（分類２・３を設定する正規の手段になるため）。
// - 同名は上書きしない。分類２・３は集計時に (取引先|分類１) で引くため、上書きすると過去分の集計が変わる。
// - この画面側のチェックは使いやすさのため。最終的な重複拒否は journal_classification_map の
//   一意制約（insert・23505）が行う（画面側のチェックを安全の根拠にしない）。
export const MAX_NAME_LENGTH = 30
const DIRECTIONS = ['入金', '出金']

export function validateNewDefinition({
  institution, classification1, classification2, classification3, direction,
  classificationMap, classification2Options, classification3Options,
}) {
  const inst = (institution ?? '').trim()
  const name = (classification1 ?? '').trim()
  if (!inst) return { ok: false, error: '取引先が不明です' }
  if (!name) return { ok: false, error: '仕訳１（名前）を入力してください' }
  if (name.length > MAX_NAME_LENGTH) return { ok: false, error: `仕訳１は${MAX_NAME_LENGTH}文字以内にしてください` }
  if (name.includes('|')) return { ok: false, error: '仕訳１に「|」は使えません' }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(name)) return { ok: false, error: '仕訳１に使えない文字が含まれています' }
  if (classificationMap?.has(`${inst}|${name}`)) {
    return { ok: false, error: `「${name}」はこの取引先で登録済みです。候補から選んでください（上書きはしません）` }
  }
  if (!classification2) return { ok: false, error: '仕訳２を選んでください' }
  if (!classification3) return { ok: false, error: '仕訳３を選んでください' }
  if (!(classification2Options || []).includes(classification2)) return { ok: false, error: '仕訳２は既存の値から選んでください' }
  if (!(classification3Options || []).includes(classification3)) return { ok: false, error: '仕訳３は既存の値から選んでください' }
  if (!DIRECTIONS.includes(direction)) return { ok: false, error: '入出金区分が不明です' }
  return {
    ok: true,
    value: { institution: inst, classification1: name, classification2, classification3, direction },
  }
}
