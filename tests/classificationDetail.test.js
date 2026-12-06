import test from 'node:test'
import assert from 'node:assert/strict'
import { describeClassification } from '../src/lib/classificationDetail.js'

const rows = [
  { institution: '住友VISA', classification_1: 'スイミング', classification_2: '習い事', classification_3: '習い事' },
  { institution: '横浜銀行', classification_1: 'スイミング', classification_2: '習い事', classification_3: '生活費' },
  { institution: 'みずほ銀行', classification_1: 'ATM', classification_2: '－', classification_3: '－' },
  { institution: '住友銀行', classification_1: 'ATM', classification_2: '－', classification_3: '－' },
  { institution: '住友VISA', classification_1: '駐車場', classification_2: '医療子供', classification_3: '医療子供' },
]
const exactMap = new Map(rows.map(r => [`${r.institution}|${r.classification_1}`, r]))
const rowsByClassification1 = new Map()
for (const r of rows) {
  if (!rowsByClassification1.has(r.classification_1)) rowsByClassification1.set(r.classification_1, [])
  rowsByClassification1.get(r.classification_1).push(r)
}
const d = (institution, classification1) => describeClassification({ institution, classification1, exactMap, rowsByClassification1 })

test('exact: この取引先の登録をそのまま返す', () => {
  const r = d('住友VISA', '駐車場')
  assert.equal(r.kind, 'exact')
  assert.equal(r.classification2, '医療子供')
  assert.equal(r.classification3, '医療子供')
})

test('exact: 他取引先と値が食い違っていても、この取引先の登録を優先', () => {
  const r = d('横浜銀行', 'スイミング')
  assert.equal(r.kind, 'exact')
  assert.equal(r.classification3, '生活費')
})

test('other-unique: 他取引先の分類２・３が全て一致', () => {
  const r = d('住友VISA', 'ATM')
  assert.equal(r.kind, 'other-unique')
  assert.equal(r.classification2, '－')
  assert.equal(r.variants.length, 2)
})

test('other-conflict: 他取引先で食い違う（値は流用しない）', () => {
  const r = d('楽天カードえみ', 'スイミング')
  assert.equal(r.kind, 'other-conflict')
  assert.equal(r.classification2, '')
  assert.equal(r.variants.length, 2)
})

test('none: どこにも登録なし', () => {
  assert.equal(d('住友VISA', '未登録の分類').kind, 'none')
})

test('分類２・３が null でも落ちない', () => {
  const m = new Map([['A|x', { institution: 'A', classification_1: 'x', classification_2: null, classification_3: null }]])
  const r = describeClassification({ institution: 'A', classification1: 'x', exactMap: m, rowsByClassification1: new Map() })
  assert.equal(r.kind, 'exact')
  assert.equal(r.classification2, '')
})

test('exactMap・rowsByClassification1 が未指定でも none', () => {
  assert.equal(describeClassification({ institution: 'A', classification1: 'x' }).kind, 'none')
})
