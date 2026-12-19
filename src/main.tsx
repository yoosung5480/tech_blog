import { hydrateRoot } from 'react-dom/client'
import { App } from './app/App.tsx'
import type { AppProps } from './shared/data/types.ts'
import './shared/ui/style.css'

const root = document.getElementById('root')!
const props: AppProps = JSON.parse(document.getElementById('blog-data')!.textContent!)

// 본문은 정적 HTML에 이미 있어 초기 데이터에 다시 싣지 않는다.
if (props.page.kind === 'post') {
  props.page.content.html = root.querySelector('.prose')!.innerHTML
}
hydrateRoot(root, <App {...props} />)
