import { Link } from 'react-router-dom'
import { BadgeFigure } from '@/components/BadgeFigure'
import { BoxFigure } from '@/components/BoxFigure'
import { SiteHeader } from '@/components/SiteHeader'
import { StraightenFigure } from '@/components/StraightenFigure'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const steps = [
  { title: 'Choose a picture', detail: 'Use a JPG or PNG, or paste a link to a picture online. It opens in your browser and is never uploaded.' },
  { title: 'Mark the object', detail: 'Outline a cutout point by point, or drag four corners around the front of a box.' },
  { title: 'Fill the sides', detail: 'Pick a side, then choose a picture or a colour for it. The 3D view turns to show you.' },
  { title: 'Download the GLB', detail: 'Set the size in metres, then save one object, or all of them in a ZIP.' },
]

const fills = [
  { name: 'Picture', use: 'Any area of any picture you have opened. You can turn, move, scale, stretch or rotate it.' },
  { name: 'Copy', use: 'The same as the opposite side, with text still readable. For boxes only.' },
  { name: 'Mirrored', use: 'The opposite side, flipped. This is how the back of a cutout starts.' },
  { name: 'Outline colours', use: 'The colours along your outline, carried around the edge. For cutouts only.' },
  { name: 'Average colour', use: 'One plain colour, worked out from the front.' },
  { name: 'Pick a colour', use: 'Any plain colour you like.' },
]

const questions = [
  {
    question: 'Why does the text on the back read backwards?',
    answer:
      'One picture cannot show what is behind an object, so a cutout starts with a mirrored copy of the front. Choose Back, then a colour or another picture.',
  },
  {
    question: 'Why did rounded edges come out smaller than I asked for?',
    answer: 'Large rounding would fold the narrow parts of an outline over themselves, so Popmesh reduces it until it fits.',
  },
  {
    question: 'Can it make a round object, like a ball or a mug?',
    answer: 'Not properly. Every side is flat, so round objects turn into thick cutouts. Flat and boxy things work best.',
  },
  {
    question: 'How do I follow a curved edge?',
    answer:
      'Right-click a line and choose Convert to curve, then drag the handles or the curve itself. Right-click a point to make it smooth, or anywhere else to smooth the whole outline.',
  },
  {
    question: 'Can a cutout have a hole in it?',
    answer: 'Not yet. The outline is one closed line, so anything inside it becomes solid.',
  },
  {
    question: 'Why will a picture link not open?',
    answer:
      'The link must lead straight to a picture, and the site hosting it must let other sites use it. Many do not. If yours does not, save the picture and choose the file instead.',
  },
  {
    question: 'Is my work saved?',
    answer: 'Only while the page is open. Reloading or closing it clears your project, so download your models first.',
  },
]

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <SiteHeader />
      <main>
        <section className="py-10 sm:py-14">
          <h1 className="max-w-3xl text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            How Popmesh turns a picture into a 3D model
          </h1>
          <p className="mt-5 max-w-prose text-lg text-muted-foreground">
            You mark an object, Popmesh gives it depth, and your picture becomes its surface. There is no AI guessing the
            shape, so you decide what every side looks like.
          </p>
          <ol className="mt-10 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ title, detail }, i) => (
              <li key={title}>
                <span className="text-3xl font-semibold text-primary tabular-nums">{i + 1}</span>
                <h2 className="mt-2 font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="shapes" className="border-t py-12">
          <h2 id="shapes" className="text-3xl font-semibold tracking-tight">
            Start with the right shape
          </h2>
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="flex flex-col">
              <BadgeFigure />
              <h3 className="mt-5 text-lg font-semibold">Cutout</h3>
              <p className="mt-1 text-muted-foreground">
                Follows your outline exactly, with a front, a back and an edge running all the way round. Use it for signs,
                badges, leaves and paper characters.
              </p>
            </div>
            <div className="flex flex-col">
              <div className="grid flex-1 place-items-center rounded-lg border bg-card p-6">
                <BoxFigure />
              </div>
              <h3 className="mt-5 text-lg font-semibold">Box</h3>
              <p className="mt-1 text-muted-foreground">
                Has six sides, and each can have its own picture. Use it for packaging, books, crates, cabinets and simple
                buildings.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="fills" className="border-t py-12">
          <h2 id="fills" className="text-3xl font-semibold tracking-tight">
            What can go on a side
          </h2>
          <dl className="mt-6 divide-y">
            {fills.map(({ name, use }) => (
              <div key={name} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
                <dt className="font-medium">{name}</dt>
                <dd className="text-muted-foreground">{use}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 max-w-prose text-sm text-muted-foreground">
            The front of a cutout is always the area you outlined. Changing the width, height or depth resizes every side it
            touches, so no gaps appear.
          </p>
        </section>

        <section
          aria-labelledby="photos"
          className="grid items-center gap-8 rounded-lg bg-primary-deep p-6 text-primary-foreground sm:p-10 lg:grid-cols-2"
        >
          <div>
            <h2 id="photos" className="text-3xl font-semibold tracking-tight">
              Take photos that work well
            </h2>
            <ul className="mt-5 list-disc space-y-2.5 pl-5">
              <li>Photograph each side of a box, as straight on as you can.</li>
              <li>If a side is at an angle, put corners 1 to 4 on its real corners and Popmesh straightens it.</li>
              <li>Use soft, even light. Shadows and reflections become part of the model.</li>
              <li>Fill the frame with the object, so the texture stays sharp.</li>
              <li>Keep your outline just inside the object to leave the background out.</li>
            </ul>
          </div>
          <StraightenFigure />
        </section>

        <section aria-labelledby="questions" className="grid gap-6 py-14 lg:grid-cols-[1fr_2fr]">
          <h2 id="questions" className="text-3xl font-semibold tracking-tight">
            Common questions
          </h2>
          <div className="divide-y border-y">
            {questions.map(({ question, answer }, i) => (
              <details key={question} open={i === 0}>
                <summary className="cursor-pointer rounded-md py-4 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  {question}
                </summary>
                <p className="max-w-prose pb-4 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-8">
        <p className="text-lg font-semibold">Ready to make one?</p>
        <Link to="/" className={cn(buttonVariants(), 'h-11 px-5 text-base hover:bg-primary-hover')}>
          Start with a picture
        </Link>
      </footer>
    </div>
  )
}
