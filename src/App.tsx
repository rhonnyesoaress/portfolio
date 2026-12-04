import { useI18n } from './i18n'
import { Header, Hero, About, Roles, Experience, Projects, Extension, Skills, Contact, Footer } from './components/Sections'

export default function App() {
  const { ui } = useI18n()
  return (
    <>
      <a href="#top" className="skip-link btn-base btn-secondary">{ui.skip}</a>
      <Header />
      <main id="top" tabIndex={-1} className="scroll-mt-20">
        <Hero />
        <About />
        <Roles />
        <Experience />
        <Projects />
        <Extension />
        <Skills />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
