import { loadPicture } from '@core/picture'
import { mixed, string, ValidationError } from 'yup'

export type Picture = {
  id: string
  /** Where this browser reads the picture from. */
  url: string
  name: string
  fileName: string
  /** Where the picture can be found online, if it can. */
  link?: string
  width: number
  height: number
}

const MAX_MEGABYTES = 25
const MAX_MEGAPIXELS = 50

const pictureFile = mixed<File>()
  .required('Choose a picture first.')
  .test('type', 'Choose a JPG or PNG picture.', (file) => ['image/jpeg', 'image/png'].includes(file.type))
  .test('size', `Choose a picture under ${MAX_MEGABYTES} MB.`, (file) => file.size <= MAX_MEGABYTES * 1024 * 1024)

export const pictureLink = string()
  .trim()
  .required('Paste a link first.')
  .url('Enter a full link, starting with https://')
  .matches(/^https:/, 'Use a link that starts with https://')
  .max(2000, 'This link is too long.')

function describePicture(
  url: string,
  fileName: string,
  { naturalWidth: width, naturalHeight: height }: HTMLImageElement,
) {
  if (Math.min(width, height) < 16) throw new ValidationError('This picture is too small to outline.')
  if (width * height > MAX_MEGAPIXELS * 1e6) {
    throw new ValidationError(`Choose a picture under ${MAX_MEGAPIXELS} megapixels.`)
  }
  const name = fileName.replace(/\.[^.]+$/, '').slice(0, 60)
  return { id: crypto.randomUUID(), url, name, fileName, width, height }
}

export async function openPicture(file: File | undefined): Promise<Picture> {
  const checked = await pictureFile.validate(file)
  const url = URL.createObjectURL(checked)
  try {
    const image = await loadPicture(url).catch(() => {
      throw new ValidationError('This picture could not be read. It may be damaged; try another file.')
    })
    return describePicture(url, checked.name, image)
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

export async function loadLink(link: string) {
  return loadPicture(link).catch(() => {
    throw new ValidationError(
      'This link could not be opened. It must lead straight to a picture, on a site that lets other sites use it.',
    )
  })
}

export async function openPictureLink(input: string): Promise<Picture> {
  const link = await pictureLink.validate(input)
  const image = await loadLink(link)
  const lastPart = new URL(link).pathname.split('/').pop() ?? ''
  let fileName = lastPart
  try {
    fileName = decodeURIComponent(lastPart)
  } catch {
    // Keep the raw text when a site uses a stray % in its file names.
  }
  return { ...describePicture(link, fileName || 'picture', image), link }
}
