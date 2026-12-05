import { useI18n } from './i18n'
import Entry from './components/entry/Entry'
import { Header } from './components/Sections'

export default function App() {
  const { ui } = useI18n()
  return (
    <>
      <a href="#inicio" className="skip-link btn-base btn-secondary">{ui.skip}</a>
      <Header />
      <main>
        <Entry />
      </main>
    </>
  )
}
