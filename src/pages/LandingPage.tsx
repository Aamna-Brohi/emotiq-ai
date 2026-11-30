import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  Clock3,
  ClipboardList,
  Compass,
  HeartHandshake,
  MessageCircle,
  Scale,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { useAuth } from '../contexts/useAuth'

type LandingPoint = {
  icon: LucideIcon
  text: string
}

const challengePoints: LandingPoint[] = [
  {
    icon: ClipboardList,
    text: 'No plan: no ready grade-wise EI curriculum.',
  },
  {
    icon: Clock3,
    text: "No time: teachers can't plan new lessons daily.",
  },
  {
    icon: UsersRound,
    text: 'No fit: each age needs different words and stories.',
  },
  {
    icon: Compass,
    text: 'No record: nobody tracks what was taught.',
  },
]

const solutionPoints: LandingPoint[] = [
  {
    icon: BookOpenCheck,
    text: 'Right topic for the grade and age.',
  },
  {
    icon: Clock3,
    text: 'AI-drafted lesson that fits your minutes.',
  },
  {
    icon: UsersRound,
    text: 'Teacher edits and approves.',
  },
  {
    icon: ClipboardList,
    text: 'School tracks progress.',
  },
]

const competencies: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Brain,
    title: 'Self-Awareness',
    description: 'Name feelings and strengths.',
  },
  {
    icon: Compass,
    title: 'Self-Management',
    description: 'Pause and choose a response.',
  },
  {
    icon: HeartHandshake,
    title: 'Social Awareness & Empathy',
    description: 'Notice and respect others.',
  },
  {
    icon: MessageCircle,
    title: 'Relationships & Communication',
    description: 'Listen, speak and work together.',
  },
  {
    icon: Scale,
    title: 'Responsible Decision-Making',
    description: 'Choose with care.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Your school registers',
    description: 'Set up your school and grade levels.',
  },
  {
    number: '02',
    title: 'An admin adds teachers',
    description: 'Add teachers and assign their classes.',
  },
  {
    number: '03',
    title: 'AI prepares a lesson',
    description: 'Generate an age-appropriate lesson for class.',
  },
  {
    number: '04',
    title: 'Teachers deliver, admins track',
    description: 'Teachers complete lessons; admins track progress.',
  },
]

type FallbackImageProps = {
  src: string
  alt: string
  width: number
  height: number
  loading: 'eager' | 'lazy'
  frameClassName: string
  fallbackClassName?: string
  fit?: 'cover' | 'contain' | 'background'
  imageClassName?: string
  onLoad?: () => void
}

function FallbackImage({
  src,
  alt,
  width,
  height,
  loading,
  frameClassName,
  fallbackClassName = 'bg-softgray',
  fit = 'cover',
  imageClassName = '',
  onLoad,
}: FallbackImageProps) {
  const [failed, setFailed] = useState(false)
  const fitClassName =
    fit === 'contain'
      ? 'absolute left-1/2 top-1/2 h-auto max-h-full max-w-full w-auto -translate-x-1/2 -translate-y-1/2 object-contain'
      : fit === 'background'
        ? 'absolute inset-0 h-full w-full object-cover'
        : 'absolute left-1/2 top-1/2 h-auto w-full max-w-[345px] -translate-x-1/2 -translate-y-1/2 object-cover'

  return (
    <div className={`relative overflow-hidden ${fallbackClassName} ${frameClassName}`}>
      {!failed && (
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={loading}
          className={`${fitClassName} ${imageClassName}`}
          onLoad={onLoad}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}

function LandingPoints({ points }: { points: LandingPoint[] }) {
  return (
    <ul className="mt-5 grid gap-2">
      {points.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-3">
          <Icon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-charcoal"
            strokeWidth={1.8}
          />
          <p className="text-sm leading-5 text-darkgray">{text}</p>
        </li>
      ))}
    </ul>
  )
}

export function LandingPage() {
  const [heroImageLoaded, setHeroImageLoaded] = useState(false)
  const { session, profile } = useAuth()
  const sessionRole = session?.user.user_metadata.role
  const role =
    profile?.role ??
    (sessionRole === 'admin' || sessionRole === 'teacher' ? sessionRole : null)
  const dashboardPath =
    role === 'admin' ? '/admin' : role === 'teacher' ? '/teacher' : '/login'
  const primaryHref = session ? dashboardPath : '/signup'

  return (
    <>
      <section className="relative isolate flex min-h-[85svh] items-center overflow-hidden bg-charcoal py-12 text-white md:py-16">
        <FallbackImage
          src="/images/hero.jpg"
          alt="A calm classroom prepared for students to learn together"
          width={1920}
          height={1080}
          loading="eager"
          fit="background"
          fallbackClassName="bg-charcoal"
          frameClassName="absolute inset-0"
          imageClassName="hero-image-reveal object-center"
          onLoad={() => setHeroImageLoaded(true)}
        />
        {heroImageLoaded && (
          <div aria-hidden="true" className="absolute inset-0 bg-charcoal/55" />
        )}
        <Container className="relative z-10 text-center lg:text-left">
          <div className="mx-auto max-w-4xl lg:mx-0">
            <p className="hero-wordmark-reveal font-heading text-4xl font-semibold sm:text-5xl lg:text-6xl">
              EMOTIQ
            </p>
            <h1 className="hero-tagline-reveal mt-4 font-heading text-xl font-semibold leading-tight text-white sm:text-2xl">
              Emotional Intelligence, Every School Day.
            </h1>
            <p className="hero-support-reveal mx-auto mt-5 max-w-[55ch] text-base leading-[1.6] text-white/90 sm:text-lg lg:mx-0">
              A calm, daily emotional intelligence lesson for every class, from
              KG to Grade 10, planned for the teacher and tracked for the school.
            </p>
            <div className="hero-support-reveal mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                className={buttonStyles({
                  variant: 'secondary',
                  size: 'lg',
                  className: 'min-h-11',
                })}
                to={primaryHref}
              >
                Get Started <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className={buttonStyles({
                  variant: 'ghost',
                  size: 'lg',
                  className: 'min-h-11 text-white hover:bg-white/10 hover:text-white focus-visible:outline-white',
                })}
                to="#how-it-works"
              >
                See How It Works
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section
        id="challenge"
        className="flex scroll-mt-16 items-center bg-white py-12 md:py-16"
        aria-labelledby="challenge-heading"
      >
        <Container className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <FallbackImage
            src="/images/challenge.jpg"
            alt="A child showing frustration with hands on his head"
            width={345}
            height={277}
            loading="lazy"
            frameClassName="order-1 mx-auto aspect-[4/3] w-full max-w-[345px] rounded-2xl border border-softgray"
            imageClassName="rounded-2xl"
          />
          <div className="order-2">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              THE CHALLENGE
            </p>
            <h2 id="challenge-heading" className="mt-2 text-3xl leading-tight text-charcoal md:text-4xl">
              Every child feels deeply. Few are taught what to do with it.
            </h2>
            <p className="mt-3 max-w-[62ch] text-base leading-[1.5] text-darkgray">
              Children learn equations long before they learn to name their
              feelings. Without early guidance, they search for those answers
              years later.
            </p>
            <LandingPoints points={challengePoints} />
          </div>
        </Container>
      </section>

      <section
        id="solution"
        className="flex scroll-mt-16 items-center py-12 md:py-16"
        aria-labelledby="solution-heading"
      >
        <Container className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="order-2 lg:order-1">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              OUR SOLUTION
            </p>
            <h2 id="solution-heading" className="mt-2 text-3xl leading-tight text-charcoal md:text-4xl">
              One calm lesson a day, planned for the teacher.
            </h2>
            <p className="mt-3 max-w-[62ch] text-base leading-[1.5] text-darkgray">
              EMOTIQ suggests the right topic, drafts a timed lesson, and records
              what was taught.
            </p>
            <LandingPoints points={solutionPoints} />
            <div className="mt-5">
              <Link className={buttonStyles({ size: 'lg' })} to={primaryHref}>
                Get Started <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <FallbackImage
            src="/images/solution.jpg"
            alt="An illustrated guide to emotional intelligence skills for students"
            width={334}
            height={228}
            loading="lazy"
            fit="contain"
            frameClassName="order-1 mx-auto aspect-[4/3] w-full max-w-[345px] rounded-2xl border border-softgray lg:order-2"
            imageClassName="rounded-2xl"
          />
        </Container>
      </section>

      <section id="features" className="bg-white py-12 md:py-16" aria-labelledby="competencies-heading">
        <Container>
          <div className="max-w-2xl">
            <p className="text-base font-semibold uppercase tracking-[0.12em] text-darkgray">
              What students practice
            </p>
            <h2
              id="competencies-heading"
              className="mt-3 text-section text-charcoal md:text-section-md"
            >
              Five skills that shape who a child becomes.
            </h2>
            <p className="mt-4 max-w-[60ch] text-base leading-[1.6] text-darkgray">
              A balanced EI curriculum helps students understand themselves,
              connect with others, and make considered choices.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            {competencies.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-5 md:p-6">
                <Icon
                  aria-hidden="true"
                  className="mb-5 h-6 w-6 text-charcoal"
                  strokeWidth={1.8}
                />
                <h3 className="min-w-0 break-normal hyphens-none text-base text-charcoal md:text-lg">
                  {title}
                </h3>
                <p className="mt-2 text-base leading-7 text-darkgray">{description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-16 py-12 md:py-16"
        aria-labelledby="steps-heading"
      >
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-base font-semibold uppercase tracking-[0.12em] text-darkgray">
              Four steps for school-wide EI planning
            </p>
            <h2
              id="steps-heading"
              className="mt-3 text-section text-charcoal md:text-section-md"
            >
              From school setup to classroom practice.
            </h2>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ number, title, description }) => (
              <li key={number}>
                <Card className="h-full p-5 md:p-6">
                  <span className="text-base font-semibold tracking-[0.12em] text-darkgray">
                    {number}
                  </span>
                  <h3 className="mt-4 text-card-title-lg text-charcoal">
                    {title}
                  </h3>
                  <p className="mt-3 text-base leading-7 text-darkgray">{description}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-12 md:py-16" aria-label="Curriculum approach">
        <Container>
          <p className="mx-auto max-w-[60ch] text-center text-sm leading-6 text-darkgray">
            EMOTIQ plans lessons for teachers. It does not assess or diagnose
            children.
          </p>
        </Container>
      </section>

      <section className="py-12 md:py-16" aria-labelledby="cta-heading">
        <Container className="rounded-3xl bg-charcoal px-5 py-10 text-center md:px-8 md:py-12">
          <h2
            id="cta-heading"
            className="mx-auto max-w-3xl text-section text-white md:text-section-md"
          >
            Make emotional intelligence part of every school day.
          </h2>
          <Link
            className={buttonStyles({
              variant: 'secondary',
              size: 'lg',
              className: 'mt-5',
            })}
            to={primaryHref}
          >
            Get Started <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </Container>
      </section>
    </>
  )
}
