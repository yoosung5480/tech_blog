import { useEffect, useRef } from 'react'
import type { Mermaid } from 'mermaid'
import type { MarkdownContent } from '../data/types.ts'

declare global {
  interface Window {
    mermaid?: Pick<Mermaid, 'initialize' | 'run'>
  }
}

// Mermaid의 자동 실행이 React의 초기 렌더링보다 앞서 본문을 바꾸지 않도록 한다.
if (typeof window !== 'undefined') {
  window.mermaid?.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral' })
}

function bindCopy(button: HTMLButtonElement) {
  const code = button.closest('.code-block')?.querySelector('code')
  let reset: number | undefined
  button.setAttribute('aria-live', 'polite')

  async function copy() {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code.textContent ?? '')
      button.textContent = '복사 완료'
    } catch {
      window.getSelection()?.selectAllChildren(code)
      button.textContent = '선택한 코드를 복사하세요'
    }
    window.clearTimeout(reset)
    reset = window.setTimeout(() => { button.textContent = '복사' }, 2000)
  }

  button.addEventListener('click', copy)
  return () => {
    button.removeEventListener('click', copy)
    window.clearTimeout(reset)
  }
}

export function useArticleBody(content: MarkdownContent) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const body = ref.current
    if (!body) return
    if (content.hasMermaid && window.mermaid) {
      const nodes = body.querySelectorAll<HTMLElement>('pre.mermaid')
      void window.mermaid.run({ nodes, suppressErrors: true })
    }
    if (!content.hasCode) return
    const buttons = body.querySelectorAll<HTMLButtonElement>('button[data-copy]')
    const unbind = Array.from(buttons, bindCopy)
    return () => unbind.forEach(cleanup => cleanup())
  }, [content])

  return ref
}
