import test from 'node:test'
import assert from 'node:assert/strict'
import { validateNewDefinition, normalizeForCompare, MAX_NAME_LENGTH } from '../src/lib/newDefinition.js'

const classificationMap = new Map([['住友VISA|スイミング', { classification_2: '習い事', classification_3: '習い事' }]])
const base = {
  institution: '住友VISA', classification1: '新しい仕訳', classification2: '習い事', classification3: '生活費', direction: '出金',
  classificationMap, classification2Options: ['習い事', '生活費'], classification3Options: ['習い事', '生活費'],
}
const v = (o = {}) => validateNewDefinition({ ...base, ...o })

test('正常：前後の空白（全角含む）を除いて返す', () => {
  const r = v({ classification1: '　新しい仕訳 ' })
  assert.equal(r.ok, true)
  assert.equal(r.value.classification1, '新しい仕訳')
  assert.equal(r.value.direction, '出金')
})
test('空・空白のみは拒否', () => {
  assert.equal(v({ classification1: '' }).ok, false)
  assert.equal(v({ classification1: ' 　 ' }).ok, false)
})
test('長すぎは拒否、上限ちょうどは許可', () => {
  assert.equal(v({ classification1: 'あ'.repeat(MAX_NAME_LENGTH + 1) }).ok, false)
  assert.equal(v({ classification1: 'あ'.repeat(MAX_NAME_LENGTH) }).ok, true)
})
test('「|」と制御文字は拒否（対応表のキー区切りと衝突するため）', () => {
  assert.equal(v({ classification1: 'a|b' }).ok, false)
  assert.equal(v({ classification1: 'a\u0000b' }).ok, false)
})
test('同じ取引先に登録済みなら拒否（上書きしない）', () => {
  const r = v({ classification1: 'スイミング' })
  assert.equal(r.ok, false)
  assert.match(r.error, /登録済み/)
})
test('他の取引先にだけある名前、または候補にあるが未登録の名前は許可', () => {
  assert.equal(v({ institution: '横浜銀行', classification1: 'スイミング' }).ok, true)
  assert.equal(v({ classification1: 'ATM' }).ok, true)
})
test('分類２・３は必須で、既存値の外は拒否', () => {
  assert.equal(v({ classification2: '' }).ok, false)
  assert.equal(v({ classification3: '' }).ok, false)
  assert.equal(v({ classification2: '新しい値' }).ok, false)
  assert.equal(v({ classification3: '新しい値' }).ok, false)
})
test('入出金区分が入金・出金以外は拒否（DBのCHECKに当たる前に止める）', () => {
  assert.equal(v({ direction: '入金' }).ok, true)
  assert.equal(v({ direction: '振替' }).ok, false)
  assert.equal(v({ direction: undefined }).ok, false)
})
test('取引先が空は拒否。classificationMap未指定でも落ちない', () => {
  assert.equal(v({ institution: '' }).ok, false)
  assert.equal(v({ classificationMap: undefined }).ok, true)
})

test('名前の揺れ（全角半角・空白・大文字小文字）は、似た既存名があれば拒否', () => {
  const existingNames = ['雑費とも２', 'ETC', 'chatGPT']
  const r = v({ classification1: '雑費とも2', existingNames })
  assert.equal(r.ok, false)
  assert.match(r.error, /似た名前「雑費とも２」/)
  assert.equal(v({ classification1: 'ｅｔｃ', existingNames }).ok, false)
  assert.equal(v({ classification1: 'ChatGPT', existingNames }).ok, false)
})
test('完全に同じ名前は「似た名前」ではなく登録可否の通常ルールで扱う／無関係な名前は許可', () => {
  const existingNames = ['ATM']
  assert.equal(v({ classification1: 'ATM', existingNames }).ok, true)
  assert.equal(v({ classification1: '全く別の名前', existingNames }).ok, true)
})
test('normalizeForCompare', () => {
  assert.equal(normalizeForCompare('　Ｅ Ｔ Ｃ '), 'etc')
  assert.equal(normalizeForCompare(null), '')
})
