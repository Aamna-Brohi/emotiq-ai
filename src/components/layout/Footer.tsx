import { Link, useLocation } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { Container } from '../ui/Container'
import { getPublicSectionHref } from './publicNavigation'

export function Footer() {
  const { pathname } = useLocation()

  return (
    <footer className="bg-charcoal py-10 text-white">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_2fr] lg:items-start">
          <div className="max-w-md">
            <Brand light />
            <p className="mt-2 text-sm leading-6 text-white/75">
              Emotional Intelligence, Every School Day.
            </p>
            <p className="mt-2 text-sm leading-6 text-white/65">
              An AI-assisted emotional intelligence curriculum and lesson
              planner for schools, KG to Grade 10.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <nav aria-label="Product links">
              <h2 className="text-sm font-semibold text-white">Product</h2>
              <ul className="mt-2 grid gap-2 text-sm text-white/75">
                {[
                  ['Challenge', 'challenge'],
                  ['Solution', 'solution'],
                  ['How it works', 'how-it-works'],
                ].map(([label, sectionId]) => (
                  <li key={sectionId}>
                    <Link
                      className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      to={getPublicSectionHref(pathname, sectionId)}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Account links">
              <h2 className="text-sm font-semibold text-white">Account</h2>
              <ul className="mt-2 grid gap-2 text-sm text-white/75">
                <li>
                  <Link
                    className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    to="/login?role=teacher"
                  >
                    Login as Teacher
                  </Link>
                </li>
                <li>
                  <Link
                    className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    to="/login?role=admin"
                  >
                    Login as School Administrator
                  </Link>
                </li>
                <li>
                  <Link
                    className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    to="/signup"
                  >
                    Register your school
                  </Link>
                </li>
              </ul>
            </nav>
            <nav className="col-span-2 sm:col-span-1" aria-label="Project links">
              <h2 className="text-sm font-semibold text-white">Project</h2>
              <ul className="mt-2 grid gap-2 text-sm text-white/75">
                <li>
                  <a
                    className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    href="https://github.com/Aamna-Brohi/emotiq-ai"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub repository
                  </a>
                </li>
                <li>
                  <p className="flex min-h-11 items-center">
                    Problem to Product 2026 hackathon
                  </p>
                </li>
                <li>
                  <p className="flex min-h-11 items-center">
                    Education and Future of Learning
                  </p>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div className="mt-8 border-t border-white/15 pt-5 text-sm text-white/70">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 EMOTIQ. All rights reserved.</p>
            <a
              className="inline-flex min-h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              href="https://github.com/Aamna-Brohi"
              target="_blank"
              rel="noopener noreferrer"
            >
              Built by Aamna Brohi
            </a>
          </div>
          <p className="mt-3 text-xs leading-5 text-white/60">
            EMOTIQ plans lessons for teachers. It does not assess or diagnose
            children.
          </p>
        </div>
      </Container>
    </footer>
  )
}
