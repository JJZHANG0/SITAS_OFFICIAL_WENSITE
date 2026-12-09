import { createRoot } from 'react-dom/client'
import '../../../src/index.css'
import { Preview } from './Preview'
import '../../../src/styles/site-colors.css'

createRoot(document.getElementById('root')!).render(<Preview/>)
