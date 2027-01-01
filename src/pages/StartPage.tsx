import IconImage from '~icons/lucide/image-up'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeFigure } from '@/components/BadgeFigure'
import { PicturePicker } from '@/components/PicturePicker'
import { SiteHeader } from '@/components/SiteHeader'
import { Button } from '@/components/ui/button'
import type { Picture } from '@/lib/picture'
import { editorActions, useAppDispatch, useEditor } from '@/store'

export function StartPage() {
  const openPictures = useEditor((state) => state.editor.pictures)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  function startProject(picture: Picture) {
    dispatch(editorActions.projectStarted(picture))
    openPictures.forEach(({ url }) => URL.revokeObjectURL(url))
    navigate('/editor')
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4 sm:px-8">
      <SiteHeader />
      <main className="grid flex-1 content-center items-center gap-10 py-8 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            Cut an object out of a picture and make it 3D.
          </h1>
          <p className="mt-5 max-w-prose text-lg text-muted-foreground">
            Make a thick cutout or a six-sided box, choose what goes on each side, and download a textured GLB for your game.
          </p>
          <PicturePicker onOpened={startProject} className="mt-8 rounded-lg border border-dashed border-input bg-card p-6">
            {({ browse, isOpening }) => (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <Button className="h-11 px-5 text-base hover:bg-primary-hover" onClick={browse} disabled={isOpening}>
                  <IconImage aria-hidden />
                  {isOpening ? 'Opening picture…' : 'Choose a picture'}
                </Button>
                <p className="text-sm text-muted-foreground">or drop a JPG or PNG here, up to 25 MB</p>
              </div>
            )}
          </PicturePicker>
          <p className="mt-4 text-sm text-muted-foreground">Your pictures stay in this browser. Nothing is uploaded.</p>
          {openPictures.length > 0 && (
            <p className="mt-4 text-sm">
              <Link to="/editor" className="font-medium text-primary underline underline-offset-4">
                Go back to your project
              </Link>{' '}
              <span className="text-muted-foreground">or choose a picture to replace it with a new one.</span>
            </p>
          )}
        </div>
        <BadgeFigure />
      </main>
      <footer className="grid gap-6 border-t py-8 text-sm sm:grid-cols-2 lg:gap-16">
        <p>
          <strong className="font-semibold">Works well for</strong>{' '}
          <span className="text-muted-foreground">signs, badges and leaves as cutouts; packaging, books, crates and cabinets as boxes.</span>
        </p>
        <p>
          <strong className="font-semibold">Not a full 3D scan.</strong>{' '}
          <span className="text-muted-foreground">Every side is flat, so round or complex objects will look simplified.</span>
        </p>
      </footer>
    </div>
  )
}
