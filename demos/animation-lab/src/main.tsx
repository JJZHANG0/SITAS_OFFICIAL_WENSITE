import { createRoot } from 'react-dom/client'
import { SiteProvider } from '../../../src/context/SiteContext'
import { Lab } from './Lab'

createRoot(document.getElementById('lab')!).render(<SiteProvider><Lab /></SiteProvider>)
