import { useState } from 'react'
import { describeClassification } from '../lib/classificationDetail'
import { validateNewDefinition } from '../lib/newDefinition'

// 未仕訳の明細を開いたパネル内で、新しい仕訳分類（仕訳１→仕訳２・仕訳３）をその場で登録して
// この明細を確定するためのミニフォーム（2026-12-06新設、本人の指示：「未仕訳を仕分けるときに
// 新しい仕訳を追加できるように。追加した仕訳項目がどの分類になるかちゃんと設定する」）。
// 取引先と入出金区分は明細から自動設定（画面上部の「＋ 新しい仕訳分類を追加」と違い、入れ直し不要）。
// 同じ取引先に登録済みの名前は登録しない（上書きすると過去分の分類２・３集計が変わるため）。
export default function NewDefinitionInline({
  institution, direction, classificationMap, detailsByClassification1,
  classification2Options, classification3Options, existingNames, busy, serverError, onSubmit, onCancel,
}) {
  const [name, setName] = useState('')
  const [c2, setC2] = useState('')
  const [c3, setC3] = useState('')
  const [note, setNote] = useState('')
  // 登録は画面から取り消せない（削除・編集の手段が無い）ため、登録前に内容の確認を挟む。
  const [confirming, setConfirming] = useState(false)

  // 他の取引先に同名の登録があり、分類２・３が全て一致する場合は初期値として補完する（変更可能）。
  function handleNameChange(value) {
    setName(value)
    const d = describeClassification({
      institution, classification1: value.trim(), exactMap: classificationMap, rowsByClassification1: detailsByClassification1,
    })
    if (d.kind === 'other-unique') {
      if (classification2Options.includes(d.classification2)) setC2(d.classification2)
      if (classification3Options.includes(d.classification3)) setC3(d.classification3)
    }
  }

  const result = validateNewDefinition({
    institution, classification1: name, classification2: c2, classification3: c3, direction,
    classificationMap, classification2Options, classification3Options, existingNames,
  })
  // 名前を入力し始めるまでは何も表示しない。名前の問題（登録済み等）は入力中から表示する。
  const message = name.trim() ? (result.ok ? null : result.error) : null

  return (
    <div className="mt-2 mb-2 p-3 rounded-[12px] bg-white space-y-2">
      <p className="text-[13px] font-semibold text-[#1C1C1E]">新しい仕訳を追加して確定</p>
      <p className="text-[12px] text-[#6C6C70]">
        取引先：{institution}（この明細の取引先）／入出金：{direction}（この明細から）
      </p>
      <input
        type="text"
        value={name}
        onChange={e => handleNameChange(e.target.value)}
        placeholder="仕訳１（新しい名前）"
        disabled={busy || confirming}
        className="w-full px-3 py-2 rounded-[10px] bg-black/[0.04] text-[13px] text-[#1C1C1E] placeholder:text-[#AEAEB2] disabled:opacity-60"
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          value={c2}
          onChange={e => setC2(e.target.value)}
          disabled={busy || confirming}
          className="px-3 py-2 rounded-[10px] bg-black/[0.04] text-[13px] text-[#1C1C1E] disabled:opacity-60"
        >
          <option value="">仕訳２（必須）</option>
          {classification2Options.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={c3}
          onChange={e => setC3(e.target.value)}
          disabled={busy || confirming}
          className="px-3 py-2 rounded-[10px] bg-black/[0.04] text-[13px] text-[#1C1C1E] disabled:opacity-60"
        >
          <option value="">仕訳３（必須）</option>
          {classification3Options.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <input
        type="text"
        value={note}
        onChange={e => setNote(e.target.value)}
        placeholder="備考（任意）"
        disabled={busy || confirming}
        className="w-full px-3 py-2 rounded-[10px] bg-black/[0.04] text-[13px] text-[#1C1C1E] placeholder:text-[#AEAEB2] disabled:opacity-60"
      />
      {(message || serverError) && (
        <p className="text-[13px] text-[#FF3B30]">{message || serverError}</p>
      )}
      {confirming && result.ok && (
        <div className="p-2.5 rounded-[10px] bg-[#FF9500]/10 text-[12px] text-[#1C1C1E] space-y-1">
          <p>次の内容で登録します：{institution} ／ 仕訳１「{result.value.classification1}」→ 分類２「{c2}」・分類３「{c3}」（{direction}）</p>
          <p className="text-[#C93400]">登録した仕訳は、この画面から取り消し・修正できません。名前と分類をよく確認してください。</p>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            disabled={busy || !result.ok}
            className="px-4 py-2 rounded-[10px] bg-[#007AFF] text-white text-[13px] font-medium active:opacity-60 disabled:opacity-40"
          >
            内容を確認
          </button>
        ) : (
          <>
            <button
              onClick={() => result.ok && onSubmit({ ...result.value, note })}
              disabled={busy || !result.ok}
              className="px-4 py-2 rounded-[10px] bg-[#007AFF] text-white text-[13px] font-medium active:opacity-60 disabled:opacity-40"
            >
              {busy ? '登録中…' : '登録して、この明細を確定'}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="px-4 py-2 rounded-[10px] bg-black/[0.06] text-[#8E8E93] text-[13px] font-medium active:opacity-60 disabled:opacity-40"
            >
              戻って直す
            </button>
          </>
        )}
        <button
          onClick={onCancel}
          disabled={busy}
          className="px-4 py-2 rounded-[10px] bg-black/[0.06] text-[#8E8E93] text-[13px] font-medium active:opacity-60 disabled:opacity-40"
        >
          キャンセル
        </button>
      </div>
    </div>
  )
}
