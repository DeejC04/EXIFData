# MetaDelivery

A site for adding camera, lens and film info to your film scans: [metadelivery.vercel.app](https://metadelivery.vercel.app)

When you get scans back, the files usually don't say what you actually shot with. Sometimes the camera is just the lab's scanner. I wanted a quick way to fix that for a whole roll at once, so I made this.

## How to use it

1. Drop in your JPEGs, or click "Choose photos".
2. Select the photos you want to change. You can select them one by one, all at once, or by lens.
3. Fill in the camera, lens and film, then hit "Apply".
4. Export. One photo downloads as a JPEG and more than one downloads as a zip.

If your photos already have some of this info, it shows up when you add them. If you clear a field and apply it, it gets removed from the exported copy.

Everything runs in your browser, so your photos never get uploaded anywhere. Your original files aren't changed either, since you're exporting copies. Only the metadata is edited, so the image itself doesn't get recompressed.

## Where the info goes

EXIF has no field for film stock, so I put it in the image description.

| Field | EXIF tag |
| --- | --- |
| Camera make | `Make` |
| Camera model | `Model` |
| Lens | `LensModel` |
| Film | `ImageDescription` |

## Limits for now

- It only works with JPEGs.
- The fields only take plain letters, numbers and symbols, so no accents or emoji.
- Nothing is saved, so if you refresh the page you start over.

## Running it locally

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). `npm test` runs the tests.

It's built with Next.js, React, TypeScript and Tailwind. [piexifjs](https://github.com/hMatoba/piexifjs) reads and writes the metadata, and [client-zip](https://github.com/Touffy/client-zip) makes the zip.

## Feedback

I'm open to any feedback. You can open an issue here or use the [feedback form](https://docs.google.com/forms/d/e/1FAIpQLSdJKMge4D-9wiPX-yKdhsBuymqxJwGCQilQ0baF5mt1iVjaCQ/viewform).

Eventually I'd like film labs to be able to use this too, so they can send people their photos with the metadata already in them.
