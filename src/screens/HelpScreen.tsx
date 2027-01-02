import { useState } from 'react'
import '../styles/HelpScreen.css'

const flowSteps = [
  {
    title: 'マスタ管理で項目を選ぶ',
    detail: '使う項目にチェックを入れ、必要なら小項目を追加します。',
  },
  {
    title: '予算を入れる',
    detail: '予算画面で、月ごとに項目の予算を入れます。',
  },
  {
    title: '収支を記録する',
    detail: '収入、支払い、資産形成を記録します。',
  },
  {
    title: 'ホームで確認する',
    detail: '自由に使える金額と、予算の残りを確認します。',
  },
]

const topics = [
  {
    id: 'card',
    title: 'カード払い',
    paragraphs: [
      '支払いを入力するときに「カード払い」にチェックを入れると、その月の支出として数えます。自由に使える金額からは、まだ引きません。',
      '翌月に明細が届いたら、収支の「カード引き落とし」に明細の合計を入力します。このとき自由に使える金額から引きます。チェックを入れた金額が自動で反映されることはありません。入力の目安として、前の月にカード払いで記録した額を表示します。',
      '予算画面の「カード引き落とし予定」には、先月のカード明細の合計を入れます。カードで使った分は使った月の予算に入っているため、この予定額は生活費の予算合計には含めません。',
      'ホームでは、カード引き落としの未払い分も引いた額が、自由に使える金額として表示されます。',
    ],
  },
  {
    id: 'carryover',
    title: '繰越と自由に使える金額',
    paragraphs: [
      '繰越は毎月、収支の「収入」タブで入力します。預金と現金に分けて入れ、合計が繰越になります。繰越には、カードの引き落とし前の残高を入れます。',
      '自由に使える金額は、繰越と収入から、支出・資産形成・カードの未払い分を引いた額です。繰越が未入力の月は、ホームにお知らせが出ます。',
    ],
  },
  {
    id: 'master',
    title: '項目の変更',
    paragraphs: [
      '初めからある項目は削除できません。使わない項目は選択を外します。大項目をタップすると小項目を追加できます。小項目をタップすると、名前の変更と削除ができます。項目の選択を外したり、小項目を削除したりしても、過去の記録は残ります。予算や記録がある月には、その項目が「（選択解除）」「（削除済み）」付きで表示されます。',
      '予算、資産の残高、繰越、目標は、入力画面の「削除」ボタンで消せます。',
    ],
  },
]

export default function HelpScreen() {
  const [openIds, setOpenIds] = useState<string[]>([])

  function toggle(id: string) {
    setOpenIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  return (
    <section className="screen help-screen" aria-label="使い方">
      <div className="help-scroll">
        <section className="help-card" aria-labelledby="help-flow-title">
          <h2 className="help-card-title" id="help-flow-title">
            入力の流れ
          </h2>
          <ol className="help-flow">
            {flowSteps.map((step) => (
              <li key={step.title} className="help-flow-step">
                <p className="help-flow-title">{step.title}</p>
                <p className="help-flow-detail">{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="help-card" aria-label="くわしい説明">
          {topics.map((topic) => {
            const open = openIds.includes(topic.id)
            return (
              <div key={topic.id} className="help-topic">
                <button
                  type="button"
                  className="help-topic-toggle"
                  aria-expanded={open}
                  aria-controls={`help-topic-${topic.id}`}
                  onClick={() => toggle(topic.id)}
                >
                  <span>{topic.title}</span>
                  <span className="help-topic-caret" aria-hidden="true" />
                </button>
                {open && (
                  <div className="help-topic-body" id={`help-topic-${topic.id}`}>
                    {topic.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </section>
      </div>
    </section>
  )
}
