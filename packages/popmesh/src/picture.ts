function isOtherSite(src: string) {
  return (
    new URL(src, document.baseURI).origin !== location.origin &&
    /^https?:/.test(new URL(src, document.baseURI).protocol)
  )
}

/** Loads a picture from a path or link. Links to other sites work only if those sites allow it. */
export async function loadPicture(src: string) {
  const image = new Image()
  if (isOtherSite(src)) image.crossOrigin = 'anonymous'
  image.src = src
  try {
    await image.decode()
  } catch {
    throw new Error(
      `The picture at ${src} could not be loaded. Check the link, and that the site hosting it lets other sites use its pictures (CORS).`,
    )
  }
  return image
}
