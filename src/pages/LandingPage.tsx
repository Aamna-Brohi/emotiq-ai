import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  ClipboardList,
  Compass,
  HeartHandshake,
  MessageCircle,
  Scale,
  Sparkles,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'

const challenges: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: ClipboardList,
    title: 'No structured EI curriculum',
    description:
      'Social-emotional learning can be hard to sustain without a clear, connected plan across grades.',
  },
  {
    icon: Compass,
    title: 'Limited teacher preparation',
    description:
      'Teachers need practical lesson plans that are ready to use, not another resource to assemble.',
  },
  {
    icon: UsersRound,
    title: 'Age-appropriate challenges',
    description:
      'A young learner and a teenager need different ways to understand and practice the same skills.',
  },
  {
    icon: BookOpenCheck,
    title: 'No curriculum records',
    description:
      'Without shared records, it is difficult for school leaders to see what has been taught and when.',
  },
]

const competencies: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Brain,
    title: 'Self-Awareness',
    description: 'Recognize emotions, strengths, and personal values.',
  },
  {
    icon: Compass,
    title: 'Self-Management',
    description: 'Practice thoughtful choices and healthy coping strategies.',
  },
  {
    icon: HeartHandshake,
    title: 'Social Awareness & Empathy',
    description: 'Understand other perspectives and show care for others.',
  },
  {
    icon: MessageCircle,
    title: 'Relationship & Communication Skills',
    description: 'Build trust, communicate clearly, and work through conflict.',
  },
  {
    icon: Scale,
    title: 'Responsible Decision-Making',
    description: 'Consider the impact of choices and act with care.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Your school registers',
    description: 'Create a school workspace and set up your grade levels.',
  },
  {
    number: '02',
    title: 'An admin adds teachers',
    description: 'Invite educators and give them a shared place to plan.',
  },
  {
    number: '03',
    title: 'AI prepares a lesson',
    description: 'Generate an age-appropriate EI lesson for the right grade.',
  },
  {
    number: '04',
    title: 'Teachers deliver, admins track',
    description:
      'Teachers approve and mark lessons complete while admins follow curriculum records.',
  },
]

const audiences = [
  {
    icon: ClipboardList,
    title: 'For Schools',
    description:
      'Bring EI learning into one thoughtful, school-wide curriculum from KG to Grade 10.',
    points: [
      'Organize learning across grades',
      'Keep a shared record of completed lessons',
      'See curriculum progress in one place',
    ],
  },
  {
    icon: UsersRound,
    title: 'For Teachers',
    description:
      'Spend less time preparing and more time helping students practice skills for life.',
    points: [
      'Start with age-appropriate lesson plans',
      'Review and approve each lesson',
      'Mark lessons complete when delivered',
    ],
  },
]

export function LandingPage() {
  return (
    <>
      <section className="overflow-hidden py-16 sm:py-24 lg:py-28">
        <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <Badge className="mb-6 bg-white">Emotional intelligence for schools</Badge>
            <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
              Emotional Intelligence, Every School Day.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-darkgray">
              Help your school plan, deliver, and track age-appropriate emotional
              intelligence lessons from KG to Grade 10—with practical support for
              teachers and a clear view for school leaders.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={buttonStyles({ size: 'lg' })} to="/signup">
                Get Started <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <a
                className={buttonStyles({ variant: 'secondary', size: 'lg' })}
                href="#how-it-works"
              >
                See How It Works
              </a>
            </div>
            <p className="mt-5 text-sm text-darkgray">
              A shared approach to social-emotional learning, built for school life.
            </p>
          </div>

          <Card className="relative mx-auto w-full max-w-xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-sm font-medium text-darkgray">Lesson preview</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">
                  Naming what we feel
                </h2>
              </div>
              <div className="rounded-xl bg-ivory p-3 text-charcoal">
                <Brain aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge>Grade 3</Badge>
              <Badge>Self-Awareness</Badge>
              <Badge>20 minutes</Badge>
            </div>
            <div className="mt-8 space-y-4">
              <div className="rounded-xl bg-ivory p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-darkgray">
                  Learning goal
                </p>
                <p className="mt-2 text-sm leading-6 text-charcoal">
                  Students identify emotions and describe how feelings can show up
                  in everyday situations.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-softgray p-4">
                  <p className="text-sm font-semibold text-charcoal">Reflect</p>
                  <p className="mt-1 text-sm leading-5 text-darkgray">
                    Notice the feeling before reacting.
                  </p>
                </div>
                <div className="rounded-xl border border-softgray p-4">
                  <p className="text-sm font-semibold text-charcoal">Practice</p>
                  <p className="mt-1 text-sm leading-5 text-darkgray">
                    Share a strategy that helps.
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 border-t border-softgray pt-5 text-sm text-darkgray">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-charcoal" />
              Thoughtfully shaped for the age group
            </div>
          </Card>
        </Container>
      </section>

      <section className="bg-white py-20 sm:py-24" aria-labelledby="challenge-heading">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              The challenge
            </p>
            <h2
              id="challenge-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl"
            >
              Good intentions need a plan.
            </h2>
            <p className="mt-4 leading-7 text-darkgray">
              Schools want students to thrive, but making EI learning consistent
              across a school day takes time, structure, and shared visibility.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {challenges.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-6">
                <div className="mb-5 inline-flex rounded-xl bg-ivory p-3 text-charcoal">
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <h3 className="text-lg font-semibold leading-6 text-charcoal">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-darkgray">{description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-24" aria-labelledby="competencies-heading">
        <Container>
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              What students practice
            </p>
            <h2
              id="competencies-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl"
            >
              Five skills for a more connected classroom.
            </h2>
            <p className="mt-4 leading-7 text-darkgray">
              A balanced EI curriculum helps students understand themselves,
              connect with others, and make considered choices.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {competencies.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="p-5">
                <Icon
                  aria-hidden="true"
                  className="mb-5 h-6 w-6 text-charcoal"
                  strokeWidth={1.8}
                />
                <h3 className="text-base font-semibold leading-6 text-charcoal">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-darkgray">{description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-24 bg-white py-20 sm:py-24"
        aria-labelledby="steps-heading"
      >
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              A clear path forward
            </p>
            <h2
              id="steps-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl"
            >
              From school setup to classroom practice.
            </h2>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ number, title, description }) => (
              <li key={number}>
                <Card className="h-full p-6">
                  <span className="text-sm font-semibold tracking-[0.12em] text-darkgray">
                    {number}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold leading-6 text-charcoal">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-darkgray">{description}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section
        id="features"
        className="scroll-mt-24 py-20 sm:py-24"
        aria-labelledby="features-heading"
      >
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
              Designed for the whole school
            </p>
            <h2
              id="features-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl"
            >
              Support for leaders and teachers.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            {audiences.map(({ icon: Icon, title, description, points }) => (
              <Card key={title} className="p-7 sm:p-8">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-ivory p-3 text-charcoal">
                    <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <h3 className="text-xl font-semibold text-charcoal">{title}</h3>
                </div>
                <p className="mt-5 max-w-xl leading-7 text-darkgray">{description}</p>
                <ul className="mt-6 grid gap-3">
                  {points.map((point) => (
                    <li key={point} className="flex gap-3 text-sm text-charcoal">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-charcoal"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10" aria-labelledby="cta-heading">
        <Container className="max-w-7xl rounded-3xl bg-charcoal px-7 py-12 text-center sm:px-12 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-white/65">
            Start building a shared practice
          </p>
          <h2
            id="cta-heading"
            className="mx-auto mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl"
          >
            Make emotional intelligence part of every school day.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-white/75">
            Give teachers practical support and give your school a clear view of
            learning across every grade.
          </p>
          <Link
            className={buttonStyles({
              variant: 'secondary',
              size: 'lg',
              className: 'mt-8',
            })}
            to="/signup"
          >
            Get Started <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </Container>
      </section>
    </>
  )
}
